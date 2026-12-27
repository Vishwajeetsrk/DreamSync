'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Cookie, X } from 'lucide-react';

const CONSENT_KEY = 'ds_cookie_consent';

type ConsentValue = 'accepted' | 'essential_only';

export default function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(CONSENT_KEY) as ConsentValue | null;
      if (!saved) {
        setVisible(true);
      } else {
        applyConsent(saved);
      }
    } catch {
      // ignore storage failure
    }
  }, []);

  const applyConsent = (value: ConsentValue) => {
    if (typeof window !== 'undefined') {
      (window as unknown as { __dsAnalyticsConsent?: boolean }).__dsAnalyticsConsent = value === 'accepted';
      window.dispatchEvent(new CustomEvent('ds:consent-change', { detail: value }));
    }
  };

  const handleChoice = (value: ConsentValue) => {
    try {
      localStorage.setItem(CONSENT_KEY, value);
    } catch {
      // ignore
    }
    applyConsent(value);
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <aside
      role="dialog"
      aria-label="Cookie and privacy preferences"
      className="fixed bottom-4 left-4 right-4 md:left-6 md:right-auto md:max-w-md z-[9990] rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-5 shadow-xl space-y-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 font-bold text-sm">
          <Cookie className="h-4 w-4 text-blue-600 shrink-0" />
          Privacy &amp; Cookie Preferences
        </div>
        <button
          onClick={() => handleChoice('essential_only')}
          aria-label="Dismiss and use essential cookies only"
          className="text-stone-400 hover:text-stone-600 p-1"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <p className="text-xs text-stone-500 leading-relaxed">
        We use essential cookies to keep your session secure. Optional analytics cookies are disabled until you consent. Read our{' '}
        <Link href="/privacy" className="text-blue-600 underline underline-offset-2 font-medium">Privacy Policy</Link>.
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => handleChoice('accepted')}
          className="flex-1 min-h-[40px] rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 transition"
        >
          Accept Analytics
        </button>
        <button
          onClick={() => handleChoice('essential_only')}
          className="flex-1 min-h-[40px] rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-bold text-stone-700 hover:bg-stone-50 transition"
        >
          Essential Only
        </button>
      </div>
    </aside>
  );
}
