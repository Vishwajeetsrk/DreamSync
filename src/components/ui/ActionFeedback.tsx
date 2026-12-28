'use client';

import React from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import {
  AlertTriangle,
  CheckCircle2,
  Inbox,
  Loader2,
  RefreshCw,
  XCircle,
} from 'lucide-react';

export type ActionStatus =
  | 'idle'
  | 'loading'
  | 'processing'
  | 'success'
  | 'error'
  | 'warning'
  | 'disabled'
  | 'empty'
  | 'cancelled';

interface ActionButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
  success?: boolean;
  error?: boolean;
  loadingText?: string;
  successText?: string;
  variant?: 'primary' | 'secondary' | 'outline' | 'danger';
}

export function ActionButton({
  loading,
  success,
  error,
  loadingText,
  successText,
  variant = 'primary',
  className = '',
  children,
  disabled,
  ...rest
}: ActionButtonProps) {
  const base =
    variant === 'primary'
      ? 'btn-primary'
      : variant === 'secondary'
        ? 'btn-secondary'
        : variant === 'danger'
          ? 'bg-rose-600 text-white px-6 py-2.5 font-semibold rounded-full shadow-sm hover:bg-rose-700 active:scale-[0.97] transition-all inline-flex items-center justify-center gap-2 disabled:opacity-50'
          : 'btn-outline';

  return (
    <button
      {...rest}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`${base} ${className}`}
    >
      {loading ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>{loadingText || 'Processing...'}</span>
        </>
      ) : success ? (
        <>
          <CheckCircle2 className="h-4 w-4" />
          <span>{successText || 'Done'}</span>
        </>
      ) : error ? (
        <>
          <XCircle className="h-4 w-4" />
          <span>{children}</span>
        </>
      ) : (
        children
      )}
    </button>
  );
}

export function InlineStatus({
  status,
  message,
}: {
  status: ActionStatus;
  message: string;
}) {
  if (status === 'idle') return null;
  const styles: Record<string, string> = {
    loading: 'bg-blue-50 border-blue-200 text-blue-700',
    processing: 'bg-blue-50 border-blue-200 text-blue-700',
    success: 'bg-emerald-50 border-emerald-200 text-emerald-700',
    error: 'bg-rose-50 border-rose-200 text-rose-700',
    warning: 'bg-amber-50 border-amber-200 text-amber-800',
    empty: 'bg-stone-50 border-stone-200 text-stone-600',
    cancelled: 'bg-stone-50 border-stone-200 text-stone-600',
    disabled: 'bg-stone-50 border-stone-200 text-stone-500',
  };
  return (
    <div
      role={status === 'error' ? 'alert' : 'status'}
      className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold ${styles[status] || styles.empty}`}
    >
      {(status === 'loading' || status === 'processing') && <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />}
      {status === 'success' && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
      {status === 'error' && <XCircle className="h-3.5 w-3.5 shrink-0" />}
      {status === 'warning' && <AlertTriangle className="h-3.5 w-3.5 shrink-0" />}
      <span>{message}</span>
    </div>
  );
}

export function SkeletonCard({ className = 'h-32' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`w-full rounded-3xl bg-stone-100 animate-pulse border border-stone-200/60 ${className}`}
    />
  );
}

export function EmptyState({
  title,
  description,
  ctaLabel,
  ctaHref,
  onCta,
}: {
  title: string;
  description: string;
  ctaLabel?: string;
  ctaHref?: string;
  onCta?: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-3xl border border-dashed border-stone-300 bg-white p-8 sm:p-10 text-center space-y-3"
    >
      <div className="mx-auto h-12 w-12 rounded-2xl bg-stone-100 text-stone-500 flex items-center justify-center">
        <Inbox className="h-6 w-6" />
      </div>
      <h3 className="text-base font-extrabold text-stone-900">{title}</h3>
      <p className="text-xs sm:text-sm text-stone-500 max-w-sm mx-auto">{description}</p>
      {ctaLabel && ctaHref && (
        <Link href={ctaHref} className="btn-primary !px-5 !py-2.5 text-xs mt-2">
          {ctaLabel}
        </Link>
      )}
      {ctaLabel && !ctaHref && onCta && (
        <button type="button" onClick={onCta} className="btn-primary !px-5 !py-2.5 text-xs mt-2">
          {ctaLabel}
        </button>
      )}
    </motion.div>
  );
}

export function ErrorState({
  title = 'Something went wrong',
  description = 'Please try again in a moment.',
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-3xl border border-rose-200 bg-rose-50/70 p-6 sm:p-8 text-center space-y-3"
    >
      <div className="mx-auto h-11 w-11 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center">
        <XCircle className="h-5 w-5" />
      </div>
      <h3 className="text-base font-extrabold text-rose-900">{title}</h3>
      <p className="text-xs sm:text-sm text-rose-700/80 max-w-md mx-auto">{description}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 text-white px-5 py-2 text-xs font-bold hover:bg-rose-700"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Retry
        </button>
      )}
    </div>
  );
}

export function SaveIndicator({
  state,
}: {
  state: 'idle' | 'saving' | 'saved' | 'unsaved' | 'offline';
}) {
  if (state === 'idle') return null;
  const map = {
    saving: { text: 'Saving...', cls: 'text-blue-600' },
    saved: { text: '✓ Saved', cls: 'text-emerald-600' },
    unsaved: { text: 'Unsaved changes', cls: 'text-amber-600' },
    offline: { text: 'Offline — saved locally', cls: 'text-amber-700' },
  };
  const info = map[state];
  return <span className={`text-[11px] font-bold ${info.cls}`}>{info.text}</span>;
}
