import Link from 'next/link';
import { ArrowLeft, Compass, Home } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-[65vh] flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full rounded-3xl border border-[var(--border)] bg-[var(--card-bg)] p-8 sm:p-10 text-center space-y-6 shadow-sm">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
          <Compass className="h-8 w-8" />
        </div>
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-widest text-blue-600">Error 404</p>
          <h1 className="text-3xl font-extrabold text-stone-900">Page not found</h1>
          <p className="text-sm text-stone-500 leading-relaxed">
            The page you are looking for does not exist or may have been moved. Let&apos;s get you back on track.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link href="/" className="btn-primary !px-5 !py-2.5 text-sm">
            <Home className="h-4 w-4" /> Go Home
          </Link>
          <Link href="/dashboard" className="btn-outline !px-5 !py-2.5 text-sm">
            <ArrowLeft className="h-4 w-4" /> Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
