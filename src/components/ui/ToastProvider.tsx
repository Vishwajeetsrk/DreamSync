'use client';

import React, { createContext, useCallback, useContext, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Info, Loader2, X, XCircle } from 'lucide-react';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info' | 'loading';

export interface ToastItem {
  id: string;
  variant: ToastVariant;
  message: string;
  description?: string;
  persistent?: boolean;
}

interface ToastContextValue {
  notify: (message: string, variant?: ToastVariant, options?: { description?: string; durationMs?: number; persistent?: boolean }) => string;
  dismiss: (id: string) => void;
  success: (message: string, description?: string) => string;
  error: (message: string, description?: string) => string;
  warning: (message: string, description?: string) => string;
  info: (message: string, description?: string) => string;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setItems((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (
      message: string,
      variant: ToastVariant = 'info',
      options?: { description?: string; durationMs?: number; persistent?: boolean }
    ) => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setItems((prev) => [...prev.slice(-3), { id, variant, message, description: options?.description, persistent: options?.persistent }]);
      const duration = options?.durationMs ?? (variant === 'error' ? 6000 : 3800);
      if (!options?.persistent && variant !== 'loading') {
        setTimeout(() => dismiss(id), duration);
      }
      return id;
    },
    [dismiss]
  );

  const success = useCallback((m: string, d?: string) => notify(m, 'success', { description: d }), [notify]);
  const error = useCallback((m: string, d?: string) => notify(m, 'error', { description: d, persistent: false }), [notify]);
  const warning = useCallback((m: string, d?: string) => notify(m, 'warning', { description: d }), [notify]);
  const info = useCallback((m: string, d?: string) => notify(m, 'info', { description: d }), [notify]);

  const iconFor = (v: ToastVariant) => {
    if (v === 'success') return <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />;
    if (v === 'error') return <XCircle className="h-4 w-4 text-rose-600 shrink-0" />;
    if (v === 'warning') return <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />;
    if (v === 'loading') return <Loader2 className="h-4 w-4 text-blue-600 animate-spin shrink-0" />;
    return <Info className="h-4 w-4 text-blue-600 shrink-0" />;
  };

  const borderFor = (v: ToastVariant) => {
    if (v === 'success') return 'border-emerald-200 bg-white';
    if (v === 'error') return 'border-rose-200 bg-white';
    if (v === 'warning') return 'border-amber-200 bg-white';
    return 'border-blue-200 bg-white';
  };

  return (
    <ToastContext.Provider value={{ notify, dismiss, success, error, warning, info }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="fixed top-20 right-3 sm:right-5 z-[10100] flex flex-col gap-2 w-[calc(100vw-24px)] max-w-sm pointer-events-none"
      >
        <AnimatePresence>
          {items.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, x: 24, scale: 0.96 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 24, scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              role={t.variant === 'error' ? 'alert' : 'status'}
              className={`pointer-events-auto rounded-2xl border shadow-lg px-4 py-3 flex items-start gap-2.5 ${borderFor(t.variant)}`}
            >
              <div className="mt-0.5">{iconFor(t.variant)}</div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-extrabold text-stone-900 leading-snug">{t.message}</p>
                {t.description && <p className="text-[11px] text-stone-500 mt-0.5 leading-snug">{t.description}</p>}
              </div>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                aria-label="Dismiss notification"
                className="p-0.5 text-stone-400 hover:text-stone-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return ctx;
}
