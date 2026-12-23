import { Capacitor } from '@capacitor/core';
import type { ChatMessage } from '../types';

export type ChatConnectionState = 'connecting' | 'connected' | 'reconnecting';

export interface ServerChatMessage {
  id: string;
  clientMsgId: string;
  senderUid: string;
  senderName: string;
  text: string;
  createdAt: number;
}

interface OutboundEvent {
  type: string;
  [key: string]: unknown;
}

interface RoomCallbacks {
  onHistory: (payload: {
    roomId: string;
    messages: ChatMessage[];
    blockedBy: string;
    onlineUids: string[];
  }) => void;
  onMessage: (roomId: string, msg: ChatMessage) => void;
  onPresence: (roomId: string, onlineUids: string[]) => void;
  onTyping: (roomId: string, uid: string, isTyping: boolean) => void;
  onBlockState: (roomId: string, blockedBy: string) => void;
  onError?: (roomId: string, message: string) => void;
}

function formatClock(ts: number): string {
  return new Date(ts).toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function getOrCreateGuestId(): string {
  const key = 'campusstay_chat_guest_id';
  try {
    const existing = localStorage.getItem(key);
    if (existing && /^guest-[a-f0-9]{24}$/.test(existing)) return existing;
    const bytes = new Uint8Array(12);
    crypto.getRandomValues(bytes);
    const id = `guest-${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`;
    localStorage.setItem(key, id);
    return id;
  } catch {
    const bytes = new Uint8Array(12);
    crypto.getRandomValues(bytes);
    return `guest-${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`;
  }
}

class ChatSocketClient {
  private ws: WebSocket | null = null;
  private state: ChatConnectionState = 'connecting';
  private reconnectAttempts = 0;
  private reconnectTimer: number | null = null;
  private pendingQueue: OutboundEvent[] = [];
  private currentUid = '';
  private currentName = 'Student';
  private tokenGetter: (() => Promise<string | null>) | null = null;
  private authenticated = false;
  private activeRoom: { roomId: string; peerUid?: string } | null = null;
  private roomCallbacks: RoomCallbacks | null = null;
  private stateListeners = new Set<(state: ChatConnectionState) => void>();
  private disposed = false;

  public getUid(): string {
    return this.currentUid;
  }

  public getState(): ChatConnectionState {
    return this.state;
  }

  public onStateChange(listener: (state: ChatConnectionState) => void): () => void {
    this.stateListeners.add(listener);
    listener(this.state);
    return () => {
      this.stateListeners.delete(listener);
    };
  }

  public setRoomCallbacks(callbacks: RoomCallbacks): void {
    this.roomCallbacks = callbacks;
  }

  public connect(displayName: string, tokenGetter: () => Promise<string | null>): void {
    this.disposed = false;
    this.currentName = displayName || 'Student';
    this.tokenGetter = tokenGetter;

    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      if (this.ws.readyState === WebSocket.OPEN) {
        void this.sendAuth();
      }
      return;
    }

    this.openSocket();
  }

  public refreshAuth(displayName: string, tokenGetter: () => Promise<string | null>): void {
    this.currentName = displayName || 'Student';
    this.tokenGetter = tokenGetter;
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      void this.sendAuth();
    } else if (!this.disposed) {
      this.openSocket();
    }
  }

  public joinRoom(roomId: string, peerUid?: string): void {
    if (this.activeRoom && this.activeRoom.roomId !== roomId) {
      this.sendRaw({ type: 'room:leave', roomId: this.activeRoom.roomId });
    }
    this.activeRoom = { roomId, peerUid };
    if (this.authenticated && this.ws?.readyState === WebSocket.OPEN) {
      this.sendRaw({ type: 'room:join', roomId, peerUid });
    }
  }

  public leaveRoom(roomId: string): void {
    if (this.activeRoom?.roomId === roomId) {
      this.activeRoom = null;
    }
    this.sendRaw({ type: 'room:leave', roomId });
  }

  public sendMessage(roomId: string, text: string, clientMsgId: string): void {
    const payload: OutboundEvent = {
      type: 'message:send',
      roomId,
      text,
      clientMsgId,
    };
    if (this.authenticated && this.ws?.readyState === WebSocket.OPEN) {
      this.sendRaw(payload);
    } else {
      this.pendingQueue.push(payload);
      if (!this.ws || this.ws.readyState === WebSocket.CLOSED) {
        this.openSocket();
      }
    }
  }

  public sendTyping(roomId: string, isTyping: boolean): void {
    if (!this.authenticated || this.ws?.readyState !== WebSocket.OPEN) return;
    this.sendRaw({ type: 'typing', roomId, isTyping });
  }

  public setBlocked(roomId: string, blocked: boolean): void {
    const payload: OutboundEvent = { type: 'room:block', roomId, blocked };
    if (this.authenticated && this.ws?.readyState === WebSocket.OPEN) {
      this.sendRaw(payload);
    } else {
      this.pendingQueue.push(payload);
    }
  }

  public dispose(): void {
    this.disposed = true;
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  private setState(next: ChatConnectionState): void {
    if (this.state === next) return;
    this.state = next;
    for (const listener of this.stateListeners) {
      listener(next);
    }
  }

  private openSocket(): void {
    if (this.disposed || typeof window === 'undefined') return;
    if (Capacitor.isNativePlatform()) {
      // No local WebSocket server is bundled inside the standalone mobile APK
      return;
    }
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${protocol}//${window.location.host}/ws/chat`;

    this.setState(this.reconnectAttempts > 0 ? 'reconnecting' : 'connecting');

    try {
      const ws = new WebSocket(url);
      this.ws = ws;

      ws.addEventListener('open', () => {
        this.reconnectAttempts = 0;
        this.authenticated = false;
        void this.sendAuth();
      });

      ws.addEventListener('message', (event) => {
        this.handleIncoming(String(event.data));
      });

      ws.addEventListener('close', () => {
        this.authenticated = false;
        this.ws = null;
        if (!this.disposed) {
          this.scheduleReconnect();
        }
      });

      ws.addEventListener('error', () => {
        // Error is followed by close; reconnect handles recovery cleanly
      });
    } catch {
      this.scheduleReconnect();
    }
  }

  private async sendAuth(): Promise<void> {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    const token = this.tokenGetter ? await this.tokenGetter().catch(() => null) : null;
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;

    this.sendRaw({
      type: 'auth',
      token: token ?? undefined,
      guestId: token ? undefined : getOrCreateGuestId(),
      displayName: this.currentName,
    });
  }

  private sendRaw(payload: OutboundEvent): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer !== null) return;
    this.setState('reconnecting');
    const delay = Math.min(1000 * Math.pow(1.6, this.reconnectAttempts), 10000);
    this.reconnectAttempts += 1;
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      this.openSocket();
    }, delay);
  }

  private mapMessage(raw: ServerChatMessage): ChatMessage {
    return {
      id: raw.clientMsgId || raw.id,
      sender: raw.senderUid === this.currentUid ? 'me' : 'other',
      text: raw.text,
      time: formatClock(raw.createdAt),
      read: true,
    };
  }

  private handleIncoming(rawText: string): void {
    let data: Record<string, unknown>;
    try {
      data = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
      return;
    }

    const type = String(data.type ?? '');

    if (type === 'auth:ok') {
      this.currentUid = String(data.uid ?? '');
      this.authenticated = true;
      this.setState('connected');

      if (this.activeRoom) {
        this.sendRaw({
          type: 'room:join',
          roomId: this.activeRoom.roomId,
          peerUid: this.activeRoom.peerUid,
        });
      }

      // Flush queued messages after auth + room rejoin
      const queued = [...this.pendingQueue];
      this.pendingQueue = [];
      for (const item of queued) {
        this.sendRaw(item);
      }
      return;
    }

    if (type === 'room:history' && this.roomCallbacks) {
      const roomId = String(data.roomId ?? '');
      const rawMessages = Array.isArray(data.messages)
        ? (data.messages as ServerChatMessage[])
        : [];
      const onlineUids = Array.isArray(data.onlineUids)
        ? (data.onlineUids as string[])
        : [];
      this.roomCallbacks.onHistory({
        roomId,
        messages: rawMessages.map((m) => this.mapMessage(m)),
        blockedBy: String(data.blockedBy ?? ''),
        onlineUids,
      });
      return;
    }

    if ((type === 'message:new' || type === 'message:ack') && this.roomCallbacks) {
      const roomId = String(data.roomId ?? '');
      const rawMsg = data.message as ServerChatMessage | undefined;
      if (rawMsg && typeof rawMsg.text === 'string') {
        this.roomCallbacks.onMessage(roomId, this.mapMessage(rawMsg));
      }
      return;
    }

    if (type === 'presence:update' && this.roomCallbacks) {
      const roomId = String(data.roomId ?? '');
      const onlineUids = Array.isArray(data.onlineUids)
        ? (data.onlineUids as string[])
        : [];
      this.roomCallbacks.onPresence(roomId, onlineUids);
      return;
    }

    if (type === 'typing:update' && this.roomCallbacks) {
      const roomId = String(data.roomId ?? '');
      const uid = String(data.uid ?? '');
      this.roomCallbacks.onTyping(roomId, uid, Boolean(data.isTyping));
      return;
    }

    if (type === 'room:state' && this.roomCallbacks) {
      const roomId = String(data.roomId ?? '');
      this.roomCallbacks.onBlockState(roomId, String(data.blockedBy ?? ''));
      return;
    }

    if (type === 'room:error' && this.roomCallbacks?.onError) {
      this.roomCallbacks.onError(
        String(data.roomId ?? ''),
        String(data.message ?? 'Chat connection error.')
      );
    }
  }
}

export const chatSocket = new ChatSocketClient();
