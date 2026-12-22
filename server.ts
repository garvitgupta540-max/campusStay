import express from 'express';
import http from 'http';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocket, WebSocketServer } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const MAX_ROOM_MESSAGES = 200;
const MAX_MESSAGE_LENGTH = 1500;
const RATE_LIMIT_WINDOW_MS = 5000;
const RATE_LIMIT_MAX_MESSAGES = 20;
const SAFE_ID_RE = /^[a-zA-Z0-9_:-]{1,128}$/;

// Read public Firebase projectId for server-side ID token audience verification
let FIREBASE_PROJECT_ID = '';
try {
  const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
  if (fs.existsSync(cfgPath)) {
    const raw = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as { projectId?: string };
    FIREBASE_PROJECT_ID = typeof raw.projectId === 'string' ? raw.projectId : '';
  }
} catch {
  FIREBASE_PROJECT_ID = '';
}

// Persistent local store for private chat rooms (strictly confined inside workspace)
const DATA_DIR = path.resolve(__dirname, '.chat-data');
const DATA_FILE = path.resolve(DATA_DIR, 'rooms.json');

interface StoredMessage {
  id: string;
  clientMsgId: string;
  senderUid: string;
  senderName: string;
  text: string;
  createdAt: number;
}

interface StoredRoom {
  id: string;
  members: string[];
  requiresAuth: boolean;
  blockedBy: string;
  messages: StoredMessage[];
  updatedAt: number;
}

const rooms = new Map<string, StoredRoom>();

function loadRoomsFromDisk(): void {
  try {
    if (!DATA_FILE.startsWith(DATA_DIR + path.sep) || !fs.existsSync(DATA_FILE)) {
      return;
    }
    const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')) as Record<string, StoredRoom>;
    if (!parsed || typeof parsed !== 'object') return;
    for (const [id, room] of Object.entries(parsed)) {
      if (
        SAFE_ID_RE.test(id) &&
        room &&
        Array.isArray(room.members) &&
        Array.isArray(room.messages)
      ) {
        rooms.set(id, {
          id,
          members: room.members.filter((m) => typeof m === 'string' && SAFE_ID_RE.test(m)).slice(0, 2),
          requiresAuth: Boolean(room.requiresAuth),
          blockedBy: typeof room.blockedBy === 'string' ? room.blockedBy : '',
          messages: room.messages.slice(-MAX_ROOM_MESSAGES),
          updatedAt: typeof room.updatedAt === 'number' ? room.updatedAt : Date.now(),
        });
      }
    }
  } catch {
    // Start cleanly with empty rooms if snapshot cannot be read
  }
}

let persistTimer: NodeJS.Timeout | null = null;
function schedulePersist(): void {
  if (persistTimer) return;
  persistTimer = setTimeout(() => {
    persistTimer = null;
    try {
      if (!DATA_FILE.startsWith(DATA_DIR + path.sep)) return;
      fs.mkdirSync(DATA_DIR, { recursive: true });
      const tmpPath = path.resolve(DATA_DIR, 'rooms.tmp.json');
      if (!tmpPath.startsWith(DATA_DIR + path.sep)) return;
      const obj: Record<string, StoredRoom> = {};
      for (const [id, room] of rooms.entries()) {
        obj[id] = room;
      }
      fs.writeFileSync(tmpPath, JSON.stringify(obj), 'utf8');
      fs.renameSync(tmpPath, DATA_FILE);
    } catch {
      // Non-fatal persistence error; rooms remain live in memory
    }
  }, 400);
}

loadRoomsFromDisk();

// ---- Firebase ID Token RS256 verification via Google public JWKs ----
interface CachedJwk {
  kid: string;
  key: crypto.KeyObject;
}

let cachedJwks: CachedJwk[] = [];
let jwksExpiresAt = 0;

async function fetchGoogleJwks(): Promise<CachedJwk[]> {
  if (cachedJwks.length > 0 && Date.now() < jwksExpiresAt) {
    return cachedJwks;
  }
  const res = await fetch(
    'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
  );
  if (!res.ok) {
    throw new Error('Failed to fetch signing keys');
  }
  const cacheControl = res.headers.get('cache-control') ?? '';
  const maxAgeMatch = /max-age=(\d+)/.exec(cacheControl);
  const ttlSec = maxAgeMatch ? Math.min(Number(maxAgeMatch[1]), 3600) : 1800;

  const body = (await res.json()) as { keys?: Array<crypto.JsonWebKey & { kid?: string }> };
  const keys = Array.isArray(body.keys) ? body.keys : [];
  cachedJwks = keys
    .filter((jwk) => typeof jwk.kid === 'string')
    .map((jwk) => ({
      kid: jwk.kid!,
      key: crypto.createPublicKey({ key: jwk, format: 'jwk' }),
    }));
  jwksExpiresAt = Date.now() + ttlSec * 1000;
  return cachedJwks;
}

function decodeBase64Url(input: string): Buffer {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
  return Buffer.from(padded, 'base64');
}

async function verifyFirebaseIdToken(
  token: string
): Promise<{ uid: string; name: string } | null> {
  if (!FIREBASE_PROJECT_ID || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  try {
    const header = JSON.parse(decodeBase64Url(parts[0]).toString('utf8')) as {
      alg?: string;
      kid?: string;
    };
    if (header.alg !== 'RS256' || typeof header.kid !== 'string') return null;

    const payload = JSON.parse(decodeBase64Url(parts[1]).toString('utf8')) as {
      iss?: string;
      aud?: string;
      exp?: number;
      iat?: number;
      sub?: string;
      name?: string;
      email?: string;
    };

    const nowSec = Math.floor(Date.now() / 1000);
    if (payload.aud !== FIREBASE_PROJECT_ID) return null;
    if (payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`) return null;
    if (typeof payload.exp !== 'number' || payload.exp <= nowSec) return null;
    if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) return null;
    if (typeof payload.sub !== 'string' || !SAFE_ID_RE.test(payload.sub)) return null;

    const jwks = await fetchGoogleJwks();
    const matchedKey = jwks.find((k) => k.kid === header.kid);
    if (!matchedKey) return null;

    const signingInput = Buffer.from(`${parts[0]}.${parts[1]}`, 'utf8');
    const signature = decodeBase64Url(parts[2]);
    const valid = crypto.verify('RSA-SHA256', signingInput, matchedKey.key, signature);
    if (!valid) return null;

    const displayName =
      typeof payload.name === 'string' && payload.name.trim()
        ? payload.name.trim().slice(0, 80)
        : typeof payload.email === 'string'
        ? payload.email.split('@')[0].slice(0, 80)
        : 'Student';

    return { uid: payload.sub, name: displayName };
  } catch {
    return null;
  }
}

// ---- WebSocket Private Chat State ----
interface ConnectedClient {
  socket: WebSocket;
  uid: string;
  name: string;
  verified: boolean;
  joinedRooms: Set<string>;
  sendTimestamps: number[];
  isAlive: boolean;
}

const clients = new Set<ConnectedClient>();
const roomSockets = new Map<string, Set<ConnectedClient>>();

function safeSend(ws: WebSocket, payload: Record<string, unknown>): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function getRoomOnlineUids(roomId: string): string[] {
  const members = roomSockets.get(roomId);
  if (!members) return [];
  const uids = new Set<string>();
  for (const client of members) {
    if (client.uid) uids.add(client.uid);
  }
  return Array.from(uids);
}

function broadcastToRoom(
  roomId: string,
  payload: Record<string, unknown>,
  exclude?: ConnectedClient
): void {
  const members = roomSockets.get(roomId);
  if (!members) return;
  for (const client of members) {
    if (client !== exclude) {
      safeSend(client.socket, payload);
    }
  }
}

function leaveAllRooms(client: ConnectedClient): void {
  for (const roomId of client.joinedRooms) {
    const members = roomSockets.get(roomId);
    if (!members) continue;
    members.delete(client);
    if (members.size === 0) {
      roomSockets.delete(roomId);
    } else {
      broadcastToRoom(roomId, {
        type: 'presence:update',
        roomId,
        onlineUids: getRoomOnlineUids(roomId),
      });
    }
  }
  client.joinedRooms.clear();
}

function isSafeString(value: unknown, maxLen: number): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.trim().length <= maxLen;
}

function canJoinRoom(client: ConnectedClient, room: StoredRoom): boolean {
  if (room.requiresAuth && !client.verified) return false;
  return room.members.includes(client.uid);
}

function isRateLimited(client: ConnectedClient): boolean {
  const now = Date.now();
  client.sendTimestamps = client.sendTimestamps.filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
  if (client.sendTimestamps.length >= RATE_LIMIT_MAX_MESSAGES) return true;
  client.sendTimestamps.push(now);
  return false;
}

async function handleWsMessage(client: ConnectedClient, rawData: string): Promise<void> {
  let msg: Record<string, unknown>;
  try {
    const parsed = JSON.parse(rawData) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return;
    msg = parsed as Record<string, unknown>;
  } catch {
    safeSend(client.socket, { type: 'error', message: 'Invalid JSON payload' });
    return;
  }

  const eventType = typeof msg.type === 'string' ? msg.type : '';

  if (eventType === 'ping') {
    safeSend(client.socket, { type: 'pong', ts: Date.now() });
    return;
  }

  if (eventType === 'auth') {
    const token = typeof msg.token === 'string' ? msg.token : '';
    const requestedName =
      typeof msg.displayName === 'string' && msg.displayName.trim()
        ? msg.displayName.trim().slice(0, 80)
        : 'Student';

    if (token) {
      const verifiedUser = await verifyFirebaseIdToken(token);
      if (!verifiedUser) {
        safeSend(client.socket, {
          type: 'auth:error',
          message: 'Could not verify sign-in session.',
        });
        return;
      }
      leaveAllRooms(client);
      client.uid = verifiedUser.uid;
      client.name = requestedName || verifiedUser.name;
      client.verified = true;
      safeSend(client.socket, {
        type: 'auth:ok',
        uid: client.uid,
        name: client.name,
        verified: true,
      });
      return;
    }

    // Isolated ephemeral guest identity (cannot access any authenticated user's private room)
    leaveAllRooms(client);
    const guestToken = crypto.randomBytes(12).toString('hex');
    const providedGuestId =
      typeof msg.guestId === 'string' && /^guest-[a-f0-9]{16,32}$/.test(msg.guestId)
        ? msg.guestId
        : `guest-${guestToken}`;
    client.uid = providedGuestId;
    client.name = requestedName;
    client.verified = false;
    safeSend(client.socket, {
      type: 'auth:ok',
      uid: client.uid,
      name: client.name,
      verified: false,
    });
    return;
  }

  if (!client.uid) {
    safeSend(client.socket, { type: 'error', message: 'Authenticate before using chat.' });
    return;
  }

  if (eventType === 'room:join') {
    const roomId = typeof msg.roomId === 'string' ? msg.roomId.trim() : '';
    if (!SAFE_ID_RE.test(roomId)) {
      safeSend(client.socket, { type: 'error', message: 'Invalid room ID.' });
      return;
    }

    let room = rooms.get(roomId);
    if (!room) {
      const rawPeer = typeof msg.peerUid === 'string' ? msg.peerUid.trim() : '';
      const peerUid = SAFE_ID_RE.test(rawPeer) ? rawPeer : `peer-${roomId}`.slice(0, 64);
      const members = peerUid === client.uid ? [client.uid] : [client.uid, peerUid];
      room = {
        id: roomId,
        members,
        requiresAuth: client.verified,
        blockedBy: '',
        messages: [],
        updatedAt: Date.now(),
      };
      rooms.set(roomId, room);
      schedulePersist();
    }

    if (!canJoinRoom(client, room)) {
      safeSend(client.socket, {
        type: 'room:error',
        roomId,
        message: 'You do not have access to this private conversation.',
      });
      return;
    }

    client.joinedRooms.add(roomId);
    let set = roomSockets.get(roomId);
    if (!set) {
      set = new Set();
      roomSockets.set(roomId, set);
    }
    set.add(client);

    safeSend(client.socket, {
      type: 'room:history',
      roomId,
      blockedBy: room.blockedBy,
      onlineUids: getRoomOnlineUids(roomId),
      messages: room.messages.slice(-100),
    });

    broadcastToRoom(
      roomId,
      {
        type: 'presence:update',
        roomId,
        onlineUids: getRoomOnlineUids(roomId),
      },
      client
    );
    return;
  }

  if (eventType === 'room:leave') {
    const roomId = typeof msg.roomId === 'string' ? msg.roomId.trim() : '';
    if (!roomId || !client.joinedRooms.has(roomId)) return;
    client.joinedRooms.delete(roomId);
    const set = roomSockets.get(roomId);
    if (set) {
      set.delete(client);
      if (set.size === 0) {
        roomSockets.delete(roomId);
      } else {
        broadcastToRoom(roomId, {
          type: 'presence:update',
          roomId,
          onlineUids: getRoomOnlineUids(roomId),
        });
      }
    }
    return;
  }

  if (eventType === 'typing') {
    const roomId = typeof msg.roomId === 'string' ? msg.roomId.trim() : '';
    if (!roomId || !client.joinedRooms.has(roomId)) return;
    const room = rooms.get(roomId);
    if (!room || !canJoinRoom(client, room) || room.blockedBy) return;
    broadcastToRoom(
      roomId,
      {
        type: 'typing:update',
        roomId,
        uid: client.uid,
        isTyping: Boolean(msg.isTyping),
      },
      client
    );
    return;
  }

  if (eventType === 'room:block') {
    const roomId = typeof msg.roomId === 'string' ? msg.roomId.trim() : '';
    const block = Boolean(msg.blocked);
    const room = rooms.get(roomId);
    if (!room || !canJoinRoom(client, room)) return;

    if (block) {
      room.blockedBy = client.uid;
    } else if (room.blockedBy === client.uid) {
      room.blockedBy = '';
    }
    room.updatedAt = Date.now();
    schedulePersist();

    broadcastToRoom(roomId, {
      type: 'room:state',
      roomId,
      blockedBy: room.blockedBy,
    });
    return;
  }

  if (eventType === 'message:send') {
    const roomId = typeof msg.roomId === 'string' ? msg.roomId.trim() : '';
    const text = typeof msg.text === 'string' ? msg.text.trim() : '';
    const rawClientMsgId = typeof msg.clientMsgId === 'string' ? msg.clientMsgId.trim() : '';
    const clientMsgId = SAFE_ID_RE.test(rawClientMsgId)
      ? rawClientMsgId
      : `m-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;

    if (!SAFE_ID_RE.test(roomId) || !isSafeString(text, MAX_MESSAGE_LENGTH)) {
      safeSend(client.socket, { type: 'error', message: 'Invalid message payload.' });
      return;
    }

    if (isRateLimited(client)) {
      safeSend(client.socket, {
        type: 'error',
        message: 'Sending messages too quickly. Please pause a moment.',
      });
      return;
    }

    const room = rooms.get(roomId);
    if (!room || !canJoinRoom(client, room) || !client.joinedRooms.has(roomId)) {
      safeSend(client.socket, {
        type: 'room:error',
        roomId,
        message: 'Join this private chat room before sending messages.',
      });
      return;
    }

    if (room.blockedBy) {
      safeSend(client.socket, {
        type: 'room:error',
        roomId,
        message: 'Conversation is blocked.',
      });
      return;
    }

    // Idempotent duplicate check (handles reconnect retries cleanly)
    const duplicate = room.messages.find((m) => m.clientMsgId === clientMsgId);
    if (duplicate) {
      safeSend(client.socket, {
        type: 'message:ack',
        roomId,
        clientMsgId,
        message: duplicate,
      });
      return;
    }

    const stored: StoredMessage = {
      id: `srv-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`,
      clientMsgId,
      senderUid: client.uid,
      senderName: client.name,
      text,
      createdAt: Date.now(),
    };

    room.messages.push(stored);
    if (room.messages.length > MAX_ROOM_MESSAGES) {
      room.messages = room.messages.slice(-MAX_ROOM_MESSAGES);
    }
    room.updatedAt = stored.createdAt;
    schedulePersist();

    // Instant broadcast strictly to authorized members of this private room
    broadcastToRoom(roomId, {
      type: 'message:new',
      roomId,
      message: stored,
    });
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', true);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  // Public health endpoint (no sensitive internals)
  app.get('/api/chat/health', (_req, res) => {
    res.json({ ok: true, transport: 'websocket', path: '/ws/chat' });
  });

  // Mount Vite middleware in development or static dist in production
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get(/.*/, (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  } else {
    process.env.DISABLE_HMR = 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: false,
        hmr: false,
        watch: null,
      },
      appType: 'spa',
    });
    // Vite 8 injects /@vite/client in middleware mode even when hmr/ws are false,
    // which attempts to open a dead WebSocket to port 24678 behind the proxy.
    // Keep all real style/module exports intact while skipping only the HMR socket connect.
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result?.code) {
          next();
          return;
        }
        const patched = result.code
          .replace('await wsTransport.connect(handlers);', 'return;')
          .replace('await wsTransport.disconnect();', 'return;')
          .replace('wsTransport.send(data);', 'return;');
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.send(patched);
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({
    server,
    path: '/ws/chat',
    maxPayload: 8192,
  });

  wss.on('connection', (socket) => {
    const client: ConnectedClient = {
      socket,
      uid: '',
      name: 'Student',
      verified: false,
      joinedRooms: new Set(),
      sendTimestamps: [],
      isAlive: true,
    };
    clients.add(client);

    socket.on('pong', () => {
      client.isAlive = true;
    });

    socket.on('message', (data) => {
      const text = typeof data === 'string' ? data : data.toString('utf8');
      void handleWsMessage(client, text);
    });

    socket.on('close', () => {
      leaveAllRooms(client);
      clients.delete(client);
    });

    socket.on('error', () => {
      leaveAllRooms(client);
      clients.delete(client);
    });
  });

  // Heartbeat to prune dropped sockets quickly
  const heartbeat = setInterval(() => {
    for (const client of clients) {
      if (!client.isAlive) {
        leaveAllRooms(client);
        clients.delete(client);
        client.socket.terminate();
        continue;
      }
      client.isAlive = false;
      client.socket.ping();
    }
  }, 30000);

  wss.on('close', () => clearInterval(heartbeat));

  server.listen(PORT, HOST, () => {
    console.log(`CampusStay private chat server ready on http://${HOST}:${PORT}`);
  });
}

void startServer();
