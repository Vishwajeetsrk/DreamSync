'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  ArrowLeft,
  BookOpen,
  Brain,
  Briefcase,
  CheckCircle2,
  Compass,
  FileText,
  HeartHandshake,
  Link2,
  Map,
  MousePointer2,
  Sparkles,
  X,
} from 'lucide-react';
import Link from 'next/link';

const TOUR_KEY = 'ds_onboarding_tour_done_v2';

interface TourStep {
  title: string;
  subtitle: string;
  description: string;
  highlights: string[];
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
  ctaLabel?: string;
  ctaHref?: string;
}

const STEPS: TourStep[] = [
  {
    title: 'Welcome to DreamSync',
    subtitle: 'Your AI Career Sanctuary',
    description:
      'Everything you need to discover your career path, build an ATS-ready resume, land opportunities, and stay mentally balanced — all in one calm workspace.',
    highlights: ['Free core tools', 'No GPS tracking', 'DPDP Act privacy-first'],
    icon: Sparkles,
    accent: 'bg-blue-50 text-blue-600 border-blue-100',
  },
  {
    title: 'Best Career Finder (Ikigai)',
    subtitle: 'Discover your direction',
    description:
      'Combine what you love, what you are good at, what the market needs, and your income goals to find realistic career paths tailored for India.',
    highlights: ['4-quadrant AI match', 'Skill gap summary', 'Free learning links'],
    icon: Brain,
    accent: 'bg-rose-50 text-rose-600 border-rose-100',
    ctaLabel: 'Open Ikigai',
    ctaHref: '/ikigai',
  },
  {
    title: 'AI Career Roadmap',
    subtitle: 'Your 90-day step-by-step plan',
    description:
      'Enter any target role and experience level to generate a phased roadmap covering foundations, core skills, real projects, and interview readiness.',
    highlights: ['4 clear phases', 'Mini-project ideas', 'Curated free resources'],
    icon: Map,
    accent: 'bg-amber-50 text-amber-600 border-amber-100',
    ctaLabel: 'Build Roadmap',
    ctaHref: '/roadmap',
  },
  {
    title: 'Resume Builder & ATS Check',
    subtitle: 'Pass automated screening',
    description:
      'Draft or import your existing PDF/DOCX resume, polish bullet points with AI, and run an instant ATS score check for target job roles.',
    highlights: ['PDF & DOCX import', 'STAR bullet rewrites', 'Company fit tips'],
    icon: FileText,
    accent: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    ctaLabel: 'Build Resume',
    ctaHref: '/resume-builder',
  },
  {
    title: 'LinkedIn & Auto Portfolio',
    subtitle: 'Stand out to recruiters',
    description:
      'Upgrade your LinkedIn headline, About section, and outreach messages — then generate a clean, responsive portfolio website in one click.',
    highlights: ['Multiple visual themes', 'Safe HTML export', 'Recruiter outreach templates'],
    icon: Link2,
    accent: 'bg-indigo-50 text-indigo-600 border-indigo-100',
    ctaLabel: 'Optimize LinkedIn',
    ctaHref: '/linkedin',
  },
  {
    title: 'AI Career Agent & Job Guide',
    subtitle: 'Always-on career mentor',
    description:
      'Ask questions about roles, skills, or live job listings using real-time search grounding. Tap the blue chat button anywhere in the app.',
    highlights: ['Live job search', 'Fast multi-AI failover', 'Actionable next steps'],
    icon: Briefcase,
    accent: 'bg-violet-50 text-violet-600 border-violet-100',
    ctaLabel: 'Ask Career Agent',
    ctaHref: '/career-agent',
  },
  {
    title: 'Govt Docs & Free Resources',
    subtitle: 'Essential guides in one place',
    description:
      'Access curated free courses, skill roadmaps, and essential government documentation guides built specifically for Indian students.',
    highlights: ['Step-by-step checklists', 'Zero paywalls', 'Verified links'],
    icon: BookOpen,
    accent: 'bg-sky-50 text-sky-600 border-sky-100',
    ctaLabel: 'Browse Resources',
    ctaHref: '/documents',
  },
  {
    title: 'Mental Health AI (Serenity)',
    subtitle: 'Private & empathetic support',
    description:
      'Talk through stress, anxiety, or burnout in a warm, judgment-free space. Serenity conversations are never cached in shared AI storage.',
    highlights: ['Private & uncached', 'English, Hindi & regional', 'Helpline aware (iCall)'],
    icon: HeartHandshake,
    accent: 'bg-pink-50 text-pink-600 border-pink-100',
    ctaLabel: 'Talk to Serenity',
    ctaHref: '/mental-health',
  },
];

export default function OnboardingTour() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    try {
      const done = localStorage.getItem(TOUR_KEY);
      if (!done) {
        const timer = setTimeout(() => setOpen(true), 500);
        return () => clearTimeout(timer);
      }
    } catch {
      // ignore storage failure
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dismiss();
      if (e.key === 'ArrowRight' && step < STEPS.length - 1) setStep((s) => s + 1);
      if (e.key === 'ArrowLeft' && step > 0) setStep((s) => s - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, step]);

  const dismiss = () => {
    setOpen(false);
    try {
      localStorage.setItem(TOUR_KEY, '1');
    } catch {
      // ignore
    }
  };

  const current = STEPS[step];
  const Icon = current.icon;
  const isLast = step === STEPS.length - 1;
  const progressPct = Math.round(((step + 1) / STEPS.length) * 100);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setStep(0);
          setOpen(true);
        }}
        className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white px-4 py-2 text-xs font-bold text-stone-700 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 active:scale-[0.97] transition shadow-sm min-h-[40px]"
      >
        <Compass className="h-4 w-4" />
        Interactive Guide
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[10000] flex items-center justify-center bg-stone-950/55 backdrop-blur-sm p-4"
            onClick={dismiss}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 18 }}
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="DreamSync interactive onboarding guide"
              className="relative w-full max-w-lg rounded-3xl border border-stone-200 bg-white p-6 sm:p-8 shadow-2xl space-y-5 overflow-hidden"
            >
              {/* Smooth top progress bar */}
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-stone-100">
                <motion.div
                  className="h-full bg-blue-600"
                  initial={false}
                  animate={{ width: `${progressPct}%` }}
                  transition={{ duration: 0.3 }}
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <div className="inline-flex items-center gap-2 rounded-full bg-stone-100 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-stone-600">
                  Step {step + 1} of {STEPS.length} &middot; {progressPct}%
                </div>
                <button
                  type="button"
                  onClick={dismiss}
                  aria-label="Close onboarding guide"
                  className="rounded-full p-2 text-stone-400 hover:bg-stone-100 hover:text-stone-700 transition"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={step}
                  initial={{ opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -14 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-4"
                >
                  <div className="flex items-start gap-4">
                    <div className={`shrink-0 rounded-2xl border p-3.5 ${current.accent}`}>
                      <Icon className="h-6 w-6" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs font-bold uppercase tracking-widest text-blue-600">{current.subtitle}</p>
                      <h2 className="text-xl sm:text-2xl font-extrabold text-stone-900 tracking-tight">{current.title}</h2>
                    </div>
                  </div>

                  <p className="text-sm sm:text-base text-stone-600 leading-relaxed">{current.description}</p>

                  <ul className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {current.highlights.map((item) => (
                      <li
                        key={item}
                        className="flex items-center gap-1.5 rounded-xl border border-stone-100 bg-stone-50 px-3 py-2 text-xs font-semibold text-stone-700"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </motion.div>
              </AnimatePresence>

              {/* Progress dots */}
              <div className="flex items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-1.5">
                  {STEPS.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      aria-label={`Go to step ${idx + 1}`}
                      onClick={() => setStep(idx)}
                      className={`h-2 rounded-full transition-all duration-300 ${
                        idx === step ? 'w-7 bg-blue-600' : 'w-2 bg-stone-200 hover:bg-stone-300'
                      }`}
                    />
                  ))}
                </div>
                <span className="pointer-events-none inline-flex items-center gap-1 rounded-full bg-stone-900 px-2.5 py-1 text-[10px] font-bold text-white shadow-sm animate-cursor-guide">
                  <MousePointer2 className="h-3 w-3 text-blue-300" />
                  {isLast ? 'Finish' : 'Next'}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-stone-100">
                <div className="flex items-center gap-2">
                  {step > 0 ? (
                    <button
                      type="button"
                      onClick={() => setStep((s) => s - 1)}
                      className="btn-outline !px-4 !py-2.5 text-xs min-h-[44px]"
                    >
                      <ArrowLeft className="h-4 w-4" /> Back
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={dismiss}
                      className="px-3 py-2 text-xs font-bold text-stone-400 hover:text-stone-700 transition min-h-[44px]"
                    >
                      Skip tour
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {current.ctaHref && current.ctaLabel && (
                    <Link
                      href={current.ctaHref}
                      onClick={dismiss}
                      className="btn-outline !px-4 !py-2.5 text-xs min-h-[44px]"
                    >
                      {current.ctaLabel}
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => (isLast ? dismiss() : setStep((s) => s + 1))}
                    className="btn-primary !px-5 !py-2.5 text-xs min-h-[44px]"
                  >
                    {isLast ? 'Get Started' : 'Next Step'}
                    {!isLast && <ArrowRight className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
