'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Compass, FileText, Globe, Linkedin, Map, ScanSearch, Sparkles, BookOpen, HeartPulse } from 'lucide-react';
import type { FeatureStatus } from '@/lib/site-config';

const STATUS_STYLES: Record<FeatureStatus, { label: string; cls: string }> = {
  LIVE: { label: 'Live', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30' },
  BETA: { label: 'Beta', cls: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30' },
  EXPERIMENTAL: { label: 'Experimental', cls: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-500/30' },
  COMING_SOON: { label: 'Coming Soon', cls: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30' },
  PLANNED: { label: 'Planned', cls: 'bg-stone-100 text-stone-600 border-stone-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700' },
  MAINTENANCE: { label: 'Maintenance', cls: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30' },
  DISABLED: { label: 'Disabled', cls: 'bg-stone-100 text-stone-500 border-stone-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700' },
};

export function FeatureStatusBadge({ status = 'LIVE' }: { status?: FeatureStatus }) {
  const s = STATUS_STYLES[status] || STATUS_STYLES.LIVE;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${s.cls}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {s.label}
    </span>
  );
}

const JOURNEY_STEPS = [
  { href: '/ikigai', label: 'Ikigai Finder', desc: 'Discover your best-fit career', icon: Compass },
  { href: '/roadmap', label: 'Career Roadmap', desc: 'Build a 90-day step-by-step plan', icon: Map },
  { href: '/resume-builder', label: 'Resume Builder', desc: 'Create an ATS-friendly resume', icon: FileText },
  { href: '/ats-check', label: 'ATS Score Check', desc: 'Score & sharpen for real roles', icon: ScanSearch },
  { href: '/linkedin', label: 'LinkedIn Guide', desc: 'Align headline & About section', icon: Linkedin },
  { href: '/portfolio', label: 'Web Portfolio', desc: 'Showcase projects in one link', icon: Globe },
  { href: '/career-agent', label: 'AI Career Agent', desc: 'Get live guidance & job links', icon: Sparkles },
  { href: '/documents', label: 'Free Resources', desc: 'Govt docs & free courses', icon: BookOpen },
  { href: '/mental-health', label: 'Serenity AI', desc: 'Private wellbeing support', icon: HeartPulse },
];

export default function NextBestAction({
  currentHref,
  title,
  description,
  ctaLabel,
  ctaHref,
}: {
  currentHref: string;
  title: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
}) {
  const currentIdx = JOURNEY_STEPS.findIndex((s) => s.href === currentHref);
  const related = JOURNEY_STEPS.filter((s) => s.href !== currentHref).slice(
    currentIdx >= 0 ? currentIdx % 3 : 0,
    (currentIdx >= 0 ? currentIdx % 3 : 0) + 3
  );

  return (
    <section className="no-print mt-12 rounded-3xl border border-stone-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-widest text-blue-600">
            Your Next Best Action
          </p>
          <h3 className="text-lg sm:text-xl font-extrabold text-stone-900">{title}</h3>
          <p className="text-xs sm:text-sm text-stone-500 max-w-xl">{description}</p>
        </div>
        <Link href={ctaHref} className="btn-primary !px-5 !py-2.5 text-xs sm:text-sm shrink-0">
          {ctaLabel} <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-stone-100">
        {related.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="group flex items-center gap-3 rounded-2xl border border-stone-200 bg-stone-50 p-3.5 hover:border-blue-300 transition"
            >
              <span className="h-9 w-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <Icon className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-stone-900 group-hover:text-blue-600 truncate">
                  {item.label}
                </p>
                <p className="text-[11px] text-stone-500 truncate">{item.desc}</p>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
