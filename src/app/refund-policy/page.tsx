import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Refund & Cancellation Policy | DreamSync',
  description: 'Clear refund, cancellation, and donation policy for DreamSync.',
};

export default function RefundPolicyPage() {
  return (
    <div className="min-h-screen py-16 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto space-y-10 bg-[var(--card-bg)] border border-[var(--border)] p-8 md:p-14 rounded-3xl shadow-sm">
        <header className="border-b border-[var(--border)] pb-8 space-y-2">
          <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight">Refund &amp; Cancellation Policy</h1>
          <p className="text-xs font-bold text-stone-400 uppercase tracking-widest">Last updated: December 2026</p>
        </header>

        <div className="space-y-8 text-stone-600 leading-relaxed text-base">
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-[var(--foreground)]">1. Core Platform Access</h2>
            <p>
              Core career guidance tools on DreamSync are provided free of charge. No payment is required to create an account, build a resume, check ATS readiness, or generate roadmaps.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-[var(--foreground)]">2. Voluntary Support &amp; Donations</h2>
            <p>
              Contributions made to support DreamSync are generally non-refundable once processed. If a duplicate or accidental charge occurs, contact us within 7 calendar days with your transaction reference for review and refund processing.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-[var(--foreground)]">3. Future Paid Subscriptions</h2>
            <p>
              If you subscribe to any optional paid plan introduced in the future, you may cancel anytime from Account Settings. Cancellation stops renewal while preserving access until the end of the current paid billing period.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-[var(--foreground)]">4. Support &amp; Disputes</h2>
            <p>
              Email{' '}
              <a href="mailto:dreamsyncbangalore@gmail.com" className="text-blue-600 font-semibold underline underline-offset-4">
                dreamsyncbangalore@gmail.com
              </a>{' '}
              or visit our <Link href="/contact" className="text-blue-600 font-semibold underline underline-offset-4">Contact page</Link>.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
