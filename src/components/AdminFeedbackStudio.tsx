'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { CheckCircle2, Globe, Trash2, MessageSquare, Star, X } from 'lucide-react';
import type { FeedbackEntry } from '@/lib/feedback-store';

interface Props {
  getAuthHeaders: () => Promise<HeadersInit>;
  onNotify: (msg: string) => void;
}

export default function AdminFeedbackStudio({ getAuthHeaders, onNotify }: Props) {
  const [items, setItems] = useState<FeedbackEntry[]>([]);
  const [previewImg, setPreviewImg] = useState<string | null>(null);

  const load = useCallback(async () => {
    const headers = await getAuthHeaders();
    const res = await fetch('/api/feedback?all=1', { headers });
    if (res.ok) {
      const data = await res.json();
      setItems(data.items || []);
    }
  }, [getAuthHeaders]);

  useEffect(() => {
    load();
  }, [load]);

  const setStatus = async (id: string, status: FeedbackEntry['status']) => {
    const headers = await getAuthHeaders();
    const res = await fetch('/api/feedback', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      onNotify(status === 'published' ? 'Approved & published live!' : `Marked ${status}.`);
      load();
    }
  };

  const remove = async (id: string) => {
    const headers = await getAuthHeaders();
    const res = await fetch(`/api/feedback?id=${encodeURIComponent(id)}`, { method: 'DELETE', headers });
    if (res.ok) {
      onNotify('Entry deleted.');
      load();
    }
  };

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-xl font-extrabold flex items-center gap-2">
          <MessageSquare className="h-5 w-5 text-blue-600" /> Feedback, Bug Reports &amp; Credit Requests
        </h2>
        <p className="text-xs text-stone-500">Approve feedback to publish it live under Community Voices on the dashboard.</p>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-10 text-center text-sm text-stone-500">
          No user feedback, bug reports, or credit requests yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((item) => (
            <div key={item.id} className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase mr-2 ${
                    item.category === 'bug'
                      ? 'bg-rose-50 text-rose-700'
                      : item.category === 'credit_request'
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-blue-50 text-blue-700'
                  }`}>
                    {item.category.replace('_', ' ')}
                  </span>
                  <span className="text-[10px] font-bold uppercase text-stone-400">{item.status}</span>
                  <h3 className="font-bold text-base mt-1">{item.title}</h3>
                  <p className="text-xs text-stone-500">{item.userName} · {item.userEmail || item.userId}</p>
                </div>
                <button onClick={() => remove(item.id)} aria-label="Delete entry" className="text-stone-400 hover:text-rose-600 p-1">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <p className="text-sm text-stone-600 leading-relaxed">{item.message}</p>
              {typeof item.rating === 'number' && item.rating >= 1 && (
                <div className="flex items-center gap-0.5" aria-label={`${item.rating} stars`}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      className={`h-3.5 w-3.5 ${n <= (item.rating || 0) ? 'fill-amber-400 text-amber-400' : 'text-stone-200'}`}
                    />
                  ))}
                  <span className="ml-1 text-[11px] font-bold text-amber-700">{item.rating}/5</span>
                </div>
              )}
              {item.screenshotUrl && (
                <button
                  type="button"
                  onClick={() => setPreviewImg(item.screenshotUrl || null)}
                  className="block w-full rounded-xl border border-stone-200 overflow-hidden bg-stone-50 hover:border-blue-400 transition"
                >
                  <img src={item.screenshotUrl} alt="Attached screenshot" className="w-full max-h-44 object-contain" />
                </button>
              )}
              <div className="flex flex-wrap gap-2 pt-1">
                {item.status !== 'published' && (
                  <button
                    onClick={() => setStatus(item.id, 'published')}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 text-emerald-700 px-3 py-1.5 text-xs font-bold hover:bg-emerald-100"
                  >
                    <Globe className="h-3.5 w-3.5" /> Approve &amp; Publish
                  </button>
                )}
                {item.status !== 'resolved' && (
                  <button
                    onClick={() => setStatus(item.id, 'resolved')}
                    className="inline-flex items-center gap-1 rounded-lg bg-stone-100 text-stone-700 px-3 py-1.5 text-xs font-bold hover:bg-stone-200"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Mark Resolved
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {previewImg && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setPreviewImg(null)}
        >
          <button
            type="button"
            onClick={() => setPreviewImg(null)}
            aria-label="Close preview"
            className="absolute top-4 right-4 rounded-full bg-white/90 p-2 text-stone-800 hover:bg-white"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={previewImg}
            alt="Full screenshot"
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[88vh] rounded-2xl shadow-2xl object-contain bg-white"
          />
        </div>
      )}
    </section>
  );
}
