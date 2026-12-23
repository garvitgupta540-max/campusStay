import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCheck,
  Lock,
  MoreVertical,
  Send,
} from 'lucide-react';
import type { Conversation } from '../types';
import type { ChatConnectionState } from '../services/chatSocketClient';
import { Avatar } from '../components/Media';

interface MessagesScreenProps {
  conversations: Conversation[];
  activeConversationId: string;
  peerOnline?: boolean;
  peerTyping?: boolean;
  connectionState?: ChatConnectionState;
  onSelectConversation: (id: string) => void;
  onSendMessage: (conversationId: string, text: string) => void;
  onTyping?: (conversationId: string, isTyping: boolean) => void;
  onToggleBlock: (conversationId: string) => void;
  onReportUser: (conversationId: string) => void;
  onOpenListing: (listingId: string) => void;
}

export function MessagesScreen({
  conversations,
  activeConversationId,
  peerOnline = false,
  peerTyping = false,
  connectionState = 'connected',
  onSelectConversation,
  onSendMessage,
  onTyping,
  onToggleBlock,
  onReportUser,
  onOpenListing,
}: MessagesScreenProps) {
  const [draft, setDraft] = useState('');
  const [safetyMenuOpen, setSafetyMenuOpen] = useState(false);
  const [mobileShowList, setMobileShowList] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const typingTimerRef = useRef<number | null>(null);

  const active =
    conversations.find((c) => c.id === activeConversationId) ?? conversations[0];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [active?.id, active?.messages.length, peerTyping]);

  useEffect(() => {
    return () => {
      if (typingTimerRef.current !== null) {
        window.clearTimeout(typingTimerRef.current);
      }
    };
  }, []);

  if (!active) return null;

  const emitTyping = (value: string) => {
    if (!onTyping || active.blocked) return;
    onTyping(active.id, value.trim().length > 0);
    if (typingTimerRef.current !== null) {
      window.clearTimeout(typingTimerRef.current);
    }
    if (value.trim().length > 0) {
      typingTimerRef.current = window.setTimeout(() => {
        onTyping(active.id, false);
        typingTimerRef.current = null;
      }, 2000);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || active.blocked) return;
    onSendMessage(active.id, text);
    if (onTyping) onTyping(active.id, false);
    if (typingTimerRef.current !== null) {
      window.clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    setDraft('');
  };

  const handleReport = () => {
    onReportUser(active.id);
    setSafetyMenuOpen(false);
    setFeedback(`${active.participantName} has been reported for moderation review.`);
  };

  const handleBlock = () => {
    onToggleBlock(active.id);
    setSafetyMenuOpen(false);
    setFeedback(
      active.blocked
        ? `Unblocked ${active.participantName}.`
        : `Blocked ${active.participantName}. You will not receive messages from this user.`
    );
  };

  return (
    <div className="min-h-screen bg-background pb-[calc(64px+env(safe-area-inset-bottom))] lg:pb-0 lg:h-[calc(100vh-64px)] flex flex-col">
      <div className="flex-1 w-full max-w-7xl mx-auto lg:px-6 lg:py-6 grid grid-cols-1 lg:grid-cols-12 lg:gap-6 min-h-0">
        {/* Conversation List (Desktop Sidebar + Mobile Toggleable List) */}
        <aside
          className={`${
            mobileShowList ? 'flex' : 'hidden lg:flex'
          } lg:col-span-4 bg-surface lg:border border-outline-variant/85 lg:rounded-3xl lg:shadow-[var(--shadow-card-subtle)] flex-col overflow-hidden`}
        >
          <div className="px-4 py-3.5 border-b border-outline-variant flex items-center justify-between">
            <h1 className="font-title text-base font-semibold text-on-surface">
              Messages
            </h1>
            <span className="font-mono text-xs text-on-surface-variant tabular-nums">
              {conversations.length} chats
            </span>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-outline-variant/60">
            {conversations.map((conv) => {
              const selected = conv.id === active.id;
              const lastMsg = conv.messages[conv.messages.length - 1];
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => {
                    onSelectConversation(conv.id);
                    setMobileShowList(false);
                    setSafetyMenuOpen(false);
                    setFeedback(null);
                  }}
                  className={`w-full text-left px-4 py-3.5 flex items-center gap-3 transition-colors ${
                    selected
                      ? 'bg-primary-container/55'
                      : 'hover:bg-surface-container-low'
                  }`}
                >
                  <Avatar
                    name={conv.participantName}
                    initials={conv.participantInitials}
                    src={conv.participantAvatar}
                    tone={conv.participantTone}
                    size="md"
                  />
                  <div className="flex flex-col min-w-0 flex-1 gap-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-label text-sm font-semibold text-on-surface truncate">
                        {conv.participantName}
                      </span>
                      <span className="font-mono text-[11px] text-on-surface-variant shrink-0 tabular-nums">
                        {lastMsg?.time ?? ''}
                      </span>
                    </div>
                    <p className="text-xs text-on-surface-variant truncate">
                      {conv.blocked ? 'Conversation blocked' : lastMsg?.text ?? conv.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Active Thread */}
        <section
          className={`${
            mobileShowList ? 'hidden lg:flex' : 'flex'
          } lg:col-span-8 bg-background lg:bg-surface lg:border border-outline-variant lg:rounded-2xl flex-col min-h-[calc(100vh-128px)] lg:min-h-0 lg:overflow-hidden`}
        >
          {/* Thread Header */}
          <header className="gpu-layer sticky top-0 lg:static z-20 bg-surface border-b border-outline-variant px-4 py-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobileShowList(true)}
                aria-label="Show all conversations"
                className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-full hover:bg-surface-container-low text-on-surface shrink-0"
              >
                <ArrowLeft className="w-5 h-5" aria-hidden="true" />
              </button>
              <Avatar
                name={active.participantName}
                initials={active.participantInitials}
                src={active.participantAvatar}
                tone={active.participantTone}
                size="sm"
              />
              <div className="flex flex-col min-w-0">
                <span className="font-title text-sm font-semibold text-on-surface truncate inline-flex items-center gap-1.5">
                  <span className="truncate">{active.participantName}</span>
                  <Lock className="w-3 h-3 text-success shrink-0" aria-label="Private room" />
                </span>
                <span className="font-body text-xs text-on-surface-variant truncate">
                  {connectionState === 'reconnecting'
                    ? 'Reconnecting to private chat server...'
                    : peerTyping
                    ? 'Typing...'
                    : peerOnline
                    ? 'Online · Private instant chat'
                    : active.subtitle}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSafetyMenuOpen((prev) => !prev)}
              aria-label="Safety options"
              aria-expanded={safetyMenuOpen}
              className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface border border-outline-variant text-on-surface hover:bg-surface-container-low shrink-0"
            >
              <MoreVertical className="w-4 h-4" aria-hidden="true" />
            </button>
          </header>

          {/* Block / Report Menu */}
          {safetyMenuOpen && (
            <div className="bg-surface border-b border-outline-variant px-4 py-2.5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={handleReport}
                className="px-3 py-1.5 rounded-lg bg-warning-container text-on-warning-container font-label text-xs font-semibold"
              >
                Report User
              </button>
              <button
                type="button"
                onClick={handleBlock}
                className="px-3 py-1.5 rounded-lg bg-error-container text-on-error-container font-label text-xs font-semibold"
              >
                {active.blocked ? 'Unblock User' : 'Block User'}
              </button>
            </div>
          )}

          {/* Property Context Banner */}
          {active.listingBanner && active.listingId && (
            <div className="bg-primary-container px-4 py-2.5 flex items-center justify-between gap-2 border-b border-outline-variant">
              <span className="font-label text-xs font-semibold text-on-primary-container truncate">
                {active.listingBanner}
              </span>
              <button
                type="button"
                onClick={() => onOpenListing(active.listingId!)}
                className="font-label text-xs font-semibold text-primary hover:underline shrink-0"
              >
                View Flat
              </button>
            </div>
          )}

          {feedback && (
            <div className="bg-surface-container-low px-4 py-2 border-b border-outline-variant text-xs text-on-surface-variant flex items-center justify-between">
              <span>{feedback}</span>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                className="text-primary font-label font-semibold ml-3 shrink-0"
              >
                OK
              </button>
            </div>
          )}

          {/* Chat Bubbles */}
          <div className="flex-1 overflow-y-auto px-4 py-5 flex flex-col gap-3.5">
            {active.messages.map((msg) =>
              msg.sender === 'other' ? (
                <div
                  key={msg.id}
                  className="self-start max-w-[82%] bg-surface border border-outline-variant rounded-2xl rounded-tl-sm px-3.5 py-2.5 flex flex-col gap-1 shadow-[var(--shadow-card-subtle)]"
                >
                  <p className="font-body text-sm text-on-surface leading-relaxed">
                    {msg.text}
                  </p>
                  <span className="font-mono text-[11px] text-on-surface-variant tabular-nums">
                    {msg.time}
                  </span>
                </div>
              ) : (
                <div
                  key={msg.id}
                  className="self-end max-w-[82%] bg-primary text-on-primary rounded-2xl rounded-tr-sm px-3.5 py-2.5 flex flex-col gap-1"
                >
                  <p className="font-body text-sm leading-relaxed">{msg.text}</p>
                  <div className="flex items-center justify-end gap-1">
                    <span className="font-mono text-[11px] text-on-primary/90 tabular-nums">
                      {msg.time}
                    </span>
                    <CheckCheck className="w-3.5 h-3.5 text-on-primary/90" aria-label="Read" />
                  </div>
                </div>
              )
            )}
            {peerTyping && (
              <div className="self-start bg-surface border border-outline-variant rounded-2xl rounded-tl-sm px-3.5 py-2 text-xs text-on-surface-variant">
                {active.participantName.split(' ')[0]} is typing...
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Composer */}
          <form
            onSubmit={handleSubmit}
            className="gpu-layer sticky bottom-[62px] lg:static bg-surface border-t border-outline-variant px-4 py-2.5 flex items-center gap-2"
          >
            <input
              type="text"
              value={draft}
              disabled={active.blocked}
              onChange={(e) => {
                setDraft(e.target.value);
                emitTyping(e.target.value);
              }}
              placeholder={
                active.blocked ? 'Unblock user to send messages' : 'Write a message...'
              }
              className="flex-1 rounded-full border border-outline-variant bg-surface-container-low px-4 py-2.5 text-sm text-on-surface placeholder:text-muted focus:border-primary focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={!draft.trim() || active.blocked}
              aria-label="Send message"
              className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0 hover:opacity-95 disabled:opacity-40 transition-opacity"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
