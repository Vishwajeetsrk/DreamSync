import Link from 'next/link';
import { ShieldCheck, FileText, RefreshCcw, ArrowRight, Scale, MessageSquareWarning, Image as ImageIcon } from 'lucide-react';
import type { Metadata } from 'next';
import TermsConditionsDialog from '@/components/ui/terms-conditions-dialog';

export const metadata: Metadata = {
  title: 'Legal Center | DreamSync',
  description: 'Privacy Policy (DPDP Act 2023/2025 compliant), Terms of Service, Refund Policy, and your data rights at DreamSync.',
};

const legalDocs = [
  {
    title: 'Privacy Policy (DPDP Act 2023 / 2025)',
    desc: 'How we process personal data, zero-GPS localization disclosure, AI/mic/camera transparency, and your rights to access, export, or erase data.',
    href: '/privacy',
    icon: ShieldCheck,
  },
  {
    title: 'Terms of Service',
    desc: 'Acceptable use, account responsibilities, AI output disclaimers, and platform policies.',
    href: '/terms',
    icon: FileText,
  },
  {
    title: 'Refund & Cancellation Policy',
    desc: 'Transparent policy for optional donations, paid services, self-serve cancellation, and support timelines.',
    href: '/refund-policy',
    icon: RefreshCcw,
  },
];

export default function LegalCenterPage() {
  return (
    <div className="min-h-screen py-16 px-4 sm:px-6 max-w-4xl mx-auto space-y-10">
      <header className="space-y-4">
        <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 border border-blue-100 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-blue-600">
          <Scale className="h-4 w-4" /> Legal &amp; Privacy Hub
        </div>
        <h1 className="text-4xl font-extrabold tracking-tight">Legal Center</h1>
        <p className="text-stone-500 text-base">
          DreamSync follows India&apos;s Digital Personal Data Protection (DPDP) Act 2023 and 2025 Rules. Manage your privacy rights and review our policies below.
        </p>
        <p className="text-xs font-semibold text-stone-400">Last updated: December 2026</p>
      </header>

      <div className="grid gap-4">
        {legalDocs.map((doc) => {
          const Icon = doc.icon;
          return (
            <Link
              key={doc.href}
              href={doc.href}
              className="group rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-6 flex items-start gap-4 hover:border-blue-200 hover:shadow-sm transition"
            >
              <div className="rounded-xl bg-blue-50 p-3 text-blue-600 shrink-0">
                <Icon className="h-5 w-5" />
              </div>
              <div className="flex-1 space-y-1">
                <h2 className="font-bold text-lg group-hover:text-blue-600 transition">{doc.title}</h2>
                <p className="text-sm text-stone-500">{doc.desc}</p>
              </div>
              <ArrowRight className="h-5 w-5 text-stone-300 group-hover:text-blue-600 group-hover:translate-x-1 transition shrink-0 mt-1" />
            </Link>
          );
        })}
      </div>

      <section className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-bold text-lg">Interactive Terms Acknowledgement</h2>
            <p className="text-sm text-stone-500">Review our full DPDP Act 2023/2025 compliant terms in a scroll-to-accept dialog.</p>
          </div>
          <TermsConditionsDialog />
        </div>
      </section>

      <section className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-amber-50 p-2.5 text-amber-600 shrink-0">
            <MessageSquareWarning className="h-5 w-5" />
          </div>
          <div className="space-y-2">
            <h2 className="font-bold text-lg">Community Chat Guidelines &amp; 24-Hour Retention</h2>
            <p className="text-sm text-stone-600">
              DreamSync Community Chat is a respectful, temporary space for career learning and peer encouragement. All messages are <strong>automatically deleted after 24 hours</strong> to minimize stored personal data and reduce storage usage.
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-sm text-stone-600">
              <li><strong>No Personal Information (PII):</strong> Do not post mobile/phone numbers, email addresses, home addresses, Aadhaar, PAN, IFSC, UPI IDs, bank/card numbers, OTPs, passwords, or API keys.</li>
              <li><strong>No Bad Words or Harassment:</strong> Profanity, slurs, bullying, threats, or abusive language in any language are strictly blocked.</li>
              <li><strong>No Legal or Confidential Material:</strong> Do not share legal notices, court case details, FIR copies, affidavits, NDAs, private contracts, or confidential employer documents. DreamSync is not a law firm and does not provide legal advice.</li>
              <li><strong>Active Moderation:</strong> Automated server-side filters block prohibited content before posting. Administrators may pin, delete, clear, or hide Community Chat at any time to protect members.</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-6 space-y-3">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600 shrink-0">
            <ImageIcon className="h-5 w-5" />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-bold text-lg">Uploads, Media Compression &amp; Safety</h2>
            <p className="text-sm text-stone-600">
              Images uploaded for profiles, portfolios, or team pages are automatically compressed directly in your browser (WebP/JPEG) to preserve visual quality while reducing bandwidth and storage. PDF resumes are validated for file type and size before processing.
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-6 space-y-3">
        <h2 className="font-bold text-lg">Data Export &amp; Account Deletion</h2>
        <p className="text-sm text-stone-600">
          You may request a copy of your account data or permanently delete your account at any time from your{' '}
          <Link href="/profile" className="text-blue-600 font-semibold underline underline-offset-4">Account Settings</Link>{' '}
          or by emailing our Grievance Officer at{' '}
          <a href="mailto:dreamsyncbangalore@gmail.com" className="text-blue-600 font-semibold underline underline-offset-4">
            dreamsyncbangalore@gmail.com
          </a>.
        </p>
      </section>
    </div>
  );
}
