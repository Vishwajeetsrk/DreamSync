import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Privacy Policy | DreamSync',
  description: 'DPDP Act 2023/2025 compliant privacy policy detailing data collection, AI processing, zero-GPS localization, and user rights.',
};

export default function Privacy() {
  return (
    <div className="min-h-screen py-16 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto space-y-10 bg-[var(--card-bg)] border border-[var(--border)] p-8 md:p-14 rounded-3xl shadow-sm">
        <header className="border-b border-[var(--border)] pb-8 space-y-2">
          <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight">Privacy Policy</h1>
          <p className="text-xs font-bold text-stone-400 uppercase tracking-widest">
            Last updated: December 2026 &middot; DPDP Act 2023 / 2025 Rules
          </p>
        </header>

        <div className="space-y-8 text-stone-600 leading-relaxed text-base">
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-[var(--foreground)]">1. Information We Collect</h2>
            <p>
              We collect only data necessary to deliver DreamSync services: account identity details (name, email, avatar from Firebase Auth or OAuth providers), career inputs you enter in tools, and resume PDF/DOCX files uploaded solely for parsing or ATS analysis. Uploaded resumes are processed in memory and are not permanently retained unless you explicitly save them.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-[var(--foreground)]">2. Zero-GPS Localization Disclosure</h2>
            <p>
              DreamSync does <strong>not</strong> request or track GPS/precise device geolocation. Default language is English (<code>en</code>) and changes only when you explicitly select a language or have a saved preference.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-[var(--foreground)]">3. AI Processing, Microphone &amp; Camera Transparency</h2>
            <p>
              Career prompts may be processed by configured AI providers (Groq, Google Gemini, OpenRouter) under our multi-provider gateway. Private mental-wellbeing conversations (<code>/api/mental-health</code>) are explicitly excluded from response caching. Optional microphone or camera features are requested only on user action and never recorded silently.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-[var(--foreground)]">4. Your Rights Under DPDP Act 2023 / 2025</h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>Right to access a summary of personal data processed about you.</li>
              <li>Right to correct inaccurate or incomplete profile data.</li>
              <li>Right to withdraw consent (including cookie/analytics consent at any time).</li>
              <li>Right to request erasure / account deletion via <Link href="/profile" className="text-blue-600 font-semibold underline">Account Settings</Link>.</li>
              <li>Right to grievance redressal via our Grievance Officer below.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-[var(--foreground)]">5. Grievance Officer &amp; Contact</h2>
            <p>
              For privacy inquiries, data exports, or deletion requests, contact{' '}
              <a href="mailto:dreamsyncbangalore@gmail.com" className="text-blue-600 font-semibold underline underline-offset-4">
                dreamsyncbangalore@gmail.com
              </a>. See also our <Link href="/legal" className="text-blue-600 font-semibold underline underline-offset-4">Legal Center</Link>.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
