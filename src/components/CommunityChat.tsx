'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Clock,
  EyeOff,
  Loader2,
  MessageCircle,
  Pin,
  Reply,
  Send,
  ShieldCheck,
  Smile,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { auth } from '@/lib/firebase';
import type { ChatMessage } from '@/lib/community-chat-store';
import { moderateCommunityMessage } from '@/lib/community-moderation';

const REACTION_OPTIONS = [
  { emoji: '❤️', label: 'Love', activeClass: 'bg-rose-50 border-rose-200 text-rose-600' },
  { emoji: '🔥', label: 'Fire', activeClass: 'bg-orange-50 border-orange-200 text-orange-600' },
  { emoji: '👏', label: 'Clap', activeClass: 'bg-amber-50 border-amber-200 text-amber-700' },
  { emoji: '😂', label: 'Laugh', activeClass: 'bg-sky-50 border-sky-200 text-sky-600' },
  { emoji: '🚀', label: 'Rocket', activeClass: 'bg-indigo-50 border-indigo-200 text-indigo-600' },
  { emoji: '💡', label: 'Idea', activeClass: 'bg-emerald-50 border-emerald-200 text-emerald-700' },
] as const;

const QUICK_EMOJIS = [
  '😊', '🙌', '🎉', '🔥', '🚀', '💡', '❤️', '👏',
  '💪', '✨', '🎯', '📚', '💼', '🧠', '😂', '🤝',
  '🌟', '🥳', '✅', '🙏', '😎', '💻', '📝', '🏆',
];

function formatTimeLeft(expiresAt: number): string {
  const diff = Math.max(0, expiresAt - Date.now());
  const hrs = Math.floor(diff / (1000 * 60 * 60));
  const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  if (hrs >= 1) return `${hrs}h left`;
  return `${Math.max(1, mins)}m left`;
}

function formatClock(ts: number): string {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function CommunityChat() {
  const { user, userData } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [reactPickerFor, setReactPickerFor] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const userId = user?.uid || (user as { id?: string } | null)?.id || '';

  const getAuthHeaders = useCallback(async (): Promise<Record<string, string>> => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    try {
      const token = await auth.currentUser?.getIdToken?.();
      if (token) headers.Authorization = `Bearer ${token}`;
    } catch {
      // Session cookie may still authenticate
    }
    return headers;
  }, []);

  const loadMessages = useCallback(async () => {
    try {
      const headers = user ? await getAuthHeaders() : undefined;
      const res = await fetch('/api/community/chat', {
        cache: 'no-store',
        headers,
      });
      if (!res.ok) return;
      const data = await res.json();
      setEnabled(data.enabled !== false);
      setIsAdmin(Boolean(data.isAdmin) || userData?.role === 'admin' || userData?.role === 'super_admin');
      if (Array.isArray(data.messages)) {
        setMessages(data.messages);
      }
    } catch {
      // Keep last known state
    } finally {
      setLoading(false);
    }
  }, [getAuthHeaders, user, userData?.role]);

  useEffect(() => {
    loadMessages();
    const onConfigUpdate = (e: Event) => {
      const cfg = (e as CustomEvent).detail;
      if (typeof cfg?.navVisibility?.showCommunityChat === 'boolean') {
        setEnabled(cfg.navVisibility.showCommunityChat);
      }
    };
    window.addEventListener('ds-site-config-updated', onConfigUpdate);
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') loadMessages();
    }, 12000);
    return () => {
      window.removeEventListener('ds-site-config-updated', onConfigUpdate);
      clearInterval(interval);
    };
  }, [loadMessages]);

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || !user || sending) return;

    const moderation = moderateCommunityMessage(trimmed);
    if (!moderation.allowed) {
      setError(moderation.reason || 'Message blocked by community safety rules.');
      return;
    }

    setSending(true);
    setError(null);
    try {
      const avatarUrl = user?.photoURL || userData?.avatar_url || null;
      const safeAvatar =
        typeof avatarUrl === 'string' && (avatarUrl.startsWith('https://') || avatarUrl.startsWith('http://') || avatarUrl.startsWith('/'))
          ? avatarUrl
          : null;
      const res = await fetch('/api/community/chat', {
        method: 'POST',
        headers: await getAuthHeaders(),
        body: JSON.stringify({
          text: trimmed,
          replyToId: replyTo?.id || null,
          userAvatar: safeAvatar,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Could not send message.');
        return;
      }
      setMessages((prev) => [...prev, data.message]);
      setText('');
      setReplyTo(null);
      setShowEmojiPicker(false);
      requestAnimationFrame(() => {
        scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
      });
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const handleReact = async (messageId: string, emoji: string) => {
    if (!user) {
      setError('Sign in to react to messages.');
      return;
    }
    setReactPickerFor(null);
    try {
      const res = await fetch('/api/community/chat', {
        method: 'PATCH',
        headers: await getAuthHeaders(),
        body: JSON.stringify({ action: 'react', messageId, emoji }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.message) {
        setMessages((prev) => prev.map((m) => (m.id === messageId ? data.message : m)));
      }
    } catch {
      // Ignore transient error
    }
  };

  const handlePin = async (messageId: string, pinned: boolean) => {
    try {
      const res = await fetch('/api/community/chat', {
        method: 'PATCH',
        headers: await getAuthHeaders(),
        body: JSON.stringify({ action: 'pin', messageId, pinned }),
      });
      if (res.ok) loadMessages();
    } catch {
      // Ignore
    }
  };

  const handleDelete = async (messageId: string) => {
    try {
      const res = await fetch(`/api/community/chat?id=${encodeURIComponent(messageId)}`, {
        method: 'DELETE',
        headers: await getAuthHeaders(),
      });
      if (res.ok) {
        setMessages((prev) => prev.filter((m) => m.id !== messageId));
      }
    } catch {
      // Ignore
    }
  };

  const handleClearAll = async () => {
    if (!confirmClear) {
      setConfirmClear(true);
      setTimeout(() => setConfirmClear(false), 4000);
      return;
    }
    setConfirmClear(false);
    try {
      const res = await fetch('/api/community/chat?clearAll=true', {
        method: 'DELETE',
        headers: await getAuthHeaders(),
      });
      if (res.ok) setMessages([]);
    } catch {
      // Ignore
    }
  };

  if (enabled === false && !isAdmin) return null;

  return (
    <section className="rounded-3xl border border-[var(--border)] bg-white shadow-sm overflow-hidden">
      {/* Header */}
      <div className="px-5 sm:px-6 py-4 border-b border-stone-100 bg-gradient-to-r from-blue-50/70 via-white to-indigo-50/60 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
            <MessageCircle className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-extrabold text-stone-900">Community Chat</h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                <Clock className="h-3 w-3" /> Auto-deletes in 24h
              </span>
              {enabled === false && isAdmin && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[10px] font-bold text-amber-700">
                  <EyeOff className="h-3 w-3" /> Hidden from users
                </span>
              )}
            </div>
            <p className="text-xs text-stone-500">
              Ask questions, share wins, and react — messages clear automatically after 24 hours to keep storage light.
            </p>
          </div>
        </div>

        {isAdmin && (
          <div className="flex items-center gap-2">
            <Link
              href="/admin"
              className="rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-[11px] font-bold text-stone-600 hover:bg-stone-50 transition"
            >
              Hide/Unhide in Admin
            </Link>
            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleClearAll}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-bold transition ${
                  confirmClear
                    ? 'bg-rose-600 text-white animate-pulse'
                    : 'border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100'
                }`}
              >
                <Trash2 className="h-3.5 w-3.5" />
                {confirmClear ? 'Confirm Clear' : 'Clear All'}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Messages Feed */}
      <div
        ref={scrollRef}
        className="max-h-[420px] min-h-[240px] overflow-y-auto px-4 sm:px-6 py-5 space-y-4 bg-stone-50/40"
      >
        {loading ? (
          <div className="flex items-center justify-center py-14 text-stone-400 gap-2 text-sm">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading recent messages...
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center py-12 space-y-2">
            <div className="h-12 w-12 mx-auto rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <MessageCircle className="h-6 w-6" />
            </div>
            <p className="text-sm font-bold text-stone-700">No messages in the last 24 hours</p>
            <p className="text-xs text-stone-400">Start the conversation — say hello to the community!</p>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {messages.map((m) => {
              const isMine = Boolean(userId && m.userId === userId);
              const canDelete = isMine || isAdmin;
              const reactionEntries = Object.entries(m.reactions || {}).filter(
                ([, users]) => Array.isArray(users) && users.length > 0
              );

              return (
                <motion.div
                  key={m.id}
                  layout
                  initial={{ opacity: 0, y: 12, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                  className={`group flex gap-3 ${m.pinned ? 'rounded-2xl bg-amber-50/70 border border-amber-200/80 p-3' : ''}`}
                >
                  {/* Avatar */}
                  <div className="shrink-0 mt-0.5">
                    {m.userAvatar ? (
                      <img
                        src={m.userAvatar}
                        alt={m.userName}
                        className="h-9 w-9 rounded-full object-cover border border-stone-200"
                      />
                    ) : (
                      <div className="h-9 w-9 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white text-xs font-extrabold flex items-center justify-center uppercase">
                        {(m.userName || 'D').slice(0, 1)}
                      </div>
                    )}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="text-xs font-extrabold text-stone-900">{m.userName}</span>
                      {m.isAdmin && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-blue-100 text-blue-700 px-1.5 py-0.5 text-[9px] font-extrabold uppercase">
                          <ShieldCheck className="h-2.5 w-2.5" /> Admin
                        </span>
                      )}
                      {m.pinned && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 text-amber-800 px-1.5 py-0.5 text-[9px] font-extrabold uppercase">
                          <Pin className="h-2.5 w-2.5" /> Pinned
                        </span>
                      )}
                      <span className="text-[10px] text-stone-400">{formatClock(m.createdAt)}</span>
                      <span className="text-[10px] text-emerald-600/80 font-medium">
                        · {formatTimeLeft(m.expiresAt)}
                      </span>
                    </div>

                    {m.replyPreview && (
                      <div className="rounded-xl border-l-2 border-blue-400 bg-white/80 px-2.5 py-1 text-[11px] text-stone-500 truncate">
                        <span className="font-bold text-stone-700">{m.replyAuthor}: </span>
                        {m.replyPreview}
                      </div>
                    )}

                    <div
                      className={`inline-block max-w-full rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words shadow-xs border ${
                        isMine
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-stone-800 border-stone-200/80'
                      }`}
                    >
                      {m.text}
                    </div>

                    {/* Reactions + Actions Row */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      <AnimatePresence>
                        {reactionEntries.map(([emoji, users]) => {
                          const meta = REACTION_OPTIONS.find((r) => r.emoji === emoji);
                          const reactedByMe = Boolean(userId && users.includes(userId));
                          return (
                            <motion.button
                              key={emoji}
                              type="button"
                              whileHover={{ scale: 1.12 }}
                              whileTap={{ scale: 0.88 }}
                              initial={{ scale: 0.5, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              exit={{ scale: 0.5, opacity: 0 }}
                              onClick={() => handleReact(m.id, emoji)}
                              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-bold transition ${
                                reactedByMe
                                  ? meta?.activeClass || 'bg-blue-50 border-blue-200 text-blue-700'
                                  : 'bg-white border-stone-200 text-stone-600 hover:bg-stone-50'
                              }`}
                            >
                              <span className="text-sm leading-none">{emoji}</span>
                              <span>{users.length}</span>
                            </motion.button>
                          );
                        })}
                      </AnimatePresence>

                      {/* Add Reaction */}
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setReactPickerFor(reactPickerFor === m.id ? null : m.id)}
                          aria-label="Add reaction"
                          className="inline-flex items-center justify-center h-6 w-6 rounded-full border border-stone-200 bg-white text-stone-400 hover:text-blue-600 hover:border-blue-200 transition"
                        >
                          <Smile className="h-3.5 w-3.5" />
                        </button>
                        <AnimatePresence>
                          {reactPickerFor === m.id && (
                            <motion.div
                              initial={{ opacity: 0, scale: 0.85, y: 4 }}
                              animate={{ opacity: 1, scale: 1, y: 0 }}
                              exit={{ opacity: 0, scale: 0.85, y: 4 }}
                              transition={{ duration: 0.14 }}
                              className="absolute left-0 bottom-8 z-20 flex items-center gap-1 rounded-full border border-stone-200 bg-white px-2 py-1 shadow-lg"
                            >
                              {REACTION_OPTIONS.map((r) => (
                                <motion.button
                                  key={r.emoji}
                                  type="button"
                                  whileHover={{ scale: 1.35, y: -2 }}
                                  whileTap={{ scale: 0.9 }}
                                  title={r.label}
                                  onClick={() => handleReact(m.id, r.emoji)}
                                  className="text-base px-1 py-0.5 rounded-full hover:bg-stone-100 transition"
                                >
                                  {r.emoji}
                                </motion.button>
                              ))}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>

                      {user && (
                        <button
                          type="button"
                          onClick={() => setReplyTo(m)}
                          aria-label="Reply"
                          className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold text-stone-400 hover:text-blue-600 hover:bg-blue-50 transition"
                        >
                          <Reply className="h-3 w-3" /> Reply
                        </button>
                      )}

                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => handlePin(m.id, !m.pinned)}
                          aria-label={m.pinned ? 'Unpin message' : 'Pin message'}
                          className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold text-amber-600 hover:bg-amber-50 transition"
                        >
                          <Pin className="h-3 w-3" /> {m.pinned ? 'Unpin' : 'Pin'}
                        </button>
                      )}

                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => handleDelete(m.id)}
                          aria-label="Delete message"
                          className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold text-rose-500 hover:bg-rose-50 transition"
                        >
                          <Trash2 className="h-3 w-3" /> Delete
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}
      </div>

      {/* Composer */}
      <div className="border-t border-stone-100 bg-white px-4 sm:px-6 py-4 space-y-2.5">
        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 flex items-center justify-between gap-2">
            <span>{error}</span>
            <button type="button" onClick={() => setError(null)} aria-label="Dismiss error">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {replyTo && (
          <div className="flex items-center justify-between gap-2 rounded-xl bg-blue-50 border border-blue-100 px-3 py-1.5 text-xs text-blue-700">
            <span className="truncate">
              Replying to <strong>{replyTo.userName}</strong>: {replyTo.text}
            </span>
            <button type="button" onClick={() => setReplyTo(null)} aria-label="Cancel reply">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {user ? (
          <form onSubmit={handleSend} className="relative flex items-end gap-2">
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowEmojiPicker((v) => !v)}
                aria-label="Insert emoji"
                className="h-11 w-11 rounded-2xl border border-stone-200 bg-stone-50 text-stone-500 hover:text-blue-600 hover:border-blue-200 flex items-center justify-center transition"
              >
                <Smile className="h-5 w-5" />
              </button>
              <AnimatePresence>
                {showEmojiPicker && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9, y: 6 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9, y: 6 }}
                    className="absolute left-0 bottom-14 z-30 w-64 rounded-2xl border border-stone-200 bg-white p-2.5 shadow-xl grid grid-cols-6 gap-1"
                  >
                    {QUICK_EMOJIS.map((em) => (
                      <motion.button
                        key={em}
                        type="button"
                        whileHover={{ scale: 1.25 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => {
                          setText((t) => (t + em).slice(0, 500));
                          setShowEmojiPicker(false);
                        }}
                        className="h-9 w-9 rounded-xl hover:bg-stone-100 text-lg flex items-center justify-center"
                      >
                        {em}
                      </motion.button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <textarea
              value={text}
              onChange={(e) => setText(e.target.value.slice(0, 500))}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              rows={1}
              placeholder="Write a message to the community... (auto-deletes in 24h)"
              className="flex-1 min-h-[44px] max-h-28 resize-none rounded-2xl border border-stone-200 bg-stone-50/70 px-4 py-2.5 text-sm text-stone-800 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
            />

            <motion.button
              type="submit"
              disabled={sending || !text.trim()}
              whileTap={{ scale: 0.95 }}
              className="h-11 px-4 sm:px-5 rounded-2xl bg-blue-600 text-white font-bold text-xs inline-flex items-center gap-1.5 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition shrink-0"
            >
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              <span className="hidden sm:inline">Send</span>
            </motion.button>
          </form>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-stone-50 border border-stone-200 px-4 py-3 text-xs text-stone-600">
            <span>Sign in to join the conversation, reply, and add emoji reactions.</span>
            <Link href="/login" className="btn-primary !px-4 !py-2 text-xs">
              Sign In
            </Link>
          </div>
        )}
        <p className="text-[11px] text-stone-400">
          Community guidelines: Be respectful. Do not share mobile numbers, emails, Aadhaar/PAN/UPI, passwords, bad words, or legal/confidential documents. Messages auto-delete after 24 hours.
        </p>
      </div>
    </section>
  );
}
