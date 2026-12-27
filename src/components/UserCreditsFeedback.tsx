'use client';

import { useEffect, useState } from 'react';
import { Bug, Coins, MessageSquarePlus, Send, Sparkles, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

interface CreditInfo {
  balance: number;
  monthlyQuota: number;
  usedThisMonth: number;
  alertLevel: string;
}

interface PublicFeedback {
  id: string;
  userName: string;
  userAvatar?: string | null;
  title: string;
  message: string;
  createdAt: string;
}

export default function UserCreditsFeedback() {
  const { user } = useAuth();
  const [credits, setCredits] = useState<CreditInfo | null>(null);
  const [reviews, setReviews] = useState<PublicFeedback[]>([]);
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<'feedback' | 'bug' | 'credit_request'>('feedback');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    fetch('/api/feedback')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d?.items)) setReviews(d.items.slice(0, 6));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!user) return;
    let active = true;
    (async () => {
      try {
        const headers: HeadersInit =
          typeof user.getIdToken === 'function' ? { Authorization: `Bearer ${await user.getIdToken()}` } : {};
        const res = await fetch('/api/usage', { headers });
        if (res.ok && active) {
          const data = await res.json();
          if (data.credits) setCredits(data.credits);
        }
      } catch {
        // non-fatal
      }
    })();
    return () => {
      active = false;
    };
  }, [user]);

  const submitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSending(true);
    setStatusMsg(null);
    try {
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
        ...(typeof user.getIdToken === 'function' ? { Authorization: `Bearer ${await user.getIdToken()}` } : {}),
      };
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          category,
          title,
          message,
          userAvatar: user.photoURL || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatusMsg(data.error || 'Could not submit. Please try again.');
        return;
      }
      setTitle('');
      setMessage('');
      setStatusMsg('Sent to DreamSync Admin! Thank you.');
      setTimeout(() => {
        setOpen(false);
        setStatusMsg(null);
      }, 1600);
    } finally {
      setSending(false);
    }
  };

  const pct = credits ? Math.min(100, Math.round((credits.balance / Math.max(1, credits.monthlyQuota)) * 100)) : 100;

  return (
    <div className="space-y-8">
      {/* Live AI Credit Balance + Request/Feedback Actions */}
      <div className="rounded-3xl border border-[var(--border)] bg-white p-5 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5 shadow-sm">
        <div className="space-y-2 flex-1">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-600">
            <Coins className="h-4 w-4" /> Your AI Credits
          </div>
          <div className="flex items-baseline gap-2">
            <p className="text-2xl sm:text-3xl font-extrabold text-stone-900">
              {credits ? `${credits.balance} left` : '—'}
            </p>
            {credits && (
              <span className="text-xs font-semibold text-stone-400">
                of {credits.monthlyQuota} monthly ({credits.usedThisMonth} used)
              </span>
            )}
          </div>
          {credits && (
            <div className="h-2 w-full max-w-xs rounded-full bg-stone-100 overflow-hidden">
              <div
                style={{ width: `${pct}%` }}
                className={`h-full rounded-full transition-all ${pct < 20 ? 'bg-rose-500' : 'bg-blue-600'}`}
              />
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => { setCategory('credit_request'); setTitle('Request more AI credits'); setOpen(true); }}
            className="btn-primary !px-4 !py-2.5 text-xs"
          >
            <Sparkles className="h-4 w-4" /> Request More Credits
          </button>
          <button
            type="button"
            onClick={() => { setCategory('feedback'); setTitle(''); setOpen(true); }}
            className="btn-outline !px-4 !py-2.5 text-xs"
          >
            <MessageSquarePlus className="h-4 w-4" /> Feedback
          </button>
          <button
            type="button"
            onClick={() => { setCategory('bug'); setTitle(''); setOpen(true); }}
            className="btn-outline !px-4 !py-2.5 text-xs"
          >
            <Bug className="h-4 w-4" /> Report Bug
          </button>
        </div>
      </div>

      {/* Real Admin-Approved Feedback (shown only when real reviews exist) */}
      {reviews.length > 0 && (
        <section className="space-y-4">
          <h3 className="text-xs font-extrabold uppercase tracking-[0.25em] text-stone-400">Community Voices</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {reviews.map((r) => (
              <div key={r.id} className="rounded-2xl border border-[var(--border)] bg-white p-5 space-y-3">
                <div className="flex items-center gap-3">
                  {r.userAvatar ? (
                    <img
                      src={r.userAvatar}
                      alt={r.userName}
                      className="h-9 w-9 rounded-full object-cover border border-stone-200 shrink-0"
                    />
                  ) : (
                    <div className="h-9 w-9 rounded-full bg-blue-50 text-blue-700 font-extrabold text-xs flex items-center justify-center shrink-0">
                      {(r.userName || 'D').charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-stone-900 truncate">{r.userName}</p>
                    <p className="text-[11px] font-semibold text-stone-400 truncate">{r.title}</p>
                  </div>
                </div>
                <p className="text-xs text-stone-600 leading-relaxed">&ldquo;{r.message}&rdquo;</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Modal Form */}
      {open && (
        <div
          className="fixed inset-0 z-[10002] flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
          onClick={() => setOpen(false)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={submitFeedback}
            className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-white p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-stone-900">
                {category === 'credit_request' ? 'Request More AI Credits' : category === 'bug' ? 'Report a Bug' : 'Share Feedback'}
              </h3>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="p-1.5 text-stone-400 hover:text-stone-700">
                <X className="h-5 w-5" />
              </button>
            </div>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as typeof category)}
              className="input-field !py-2 text-xs font-semibold"
            >
              <option value="feedback">Feedback / Review</option>
              <option value="bug">Bug Report</option>
              <option value="credit_request">Request More AI Credits</option>
            </select>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Short subject..."
              className="input-field !py-2.5 text-sm"
            />
            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={
                category === 'credit_request'
                  ? 'Tell admin why you need extra credits...'
                  : category === 'bug'
                    ? 'What happened and which page?'
                    : 'Share how DreamSync helped you or what we can improve...'
              }
              className="input-field text-sm"
            />
            {statusMsg && <p className="text-xs font-bold text-blue-600">{statusMsg}</p>}
            <button type="submit" disabled={sending} className="btn-primary w-full !py-3 text-sm">
              <Send className="h-4 w-4" /> {sending ? 'Sending...' : 'Send to Admin'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
