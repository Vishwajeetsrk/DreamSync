'use client';

import { useEffect, useState, useCallback } from 'react';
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

const TOUR_KEY = 'ds_onboarding_tour_done_v3';

interface TourStep {
  id: string;
  target?: string; // CSS selector on the page (e.g. [data-tour="ikigai"])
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
    id: 'welcome',
    title: 'Welcome to DreamSync',
    subtitle: 'Your AI Career Sanctuary',
    description:
      'Follow the glowing spotlight cursor to explore every career tool right on your dashboard — free, private, and built for you.',
    highlights: ['Free core tools', 'No GPS tracking', 'DPDP Act privacy-first'],
    icon: Sparkles,
    accent: 'bg-blue-50 text-blue-600 border-blue-100',
  },
  {
    id: 'ikigai',
    target: '[data-tour="ikigai"]',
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
    id: 'roadmap',
    target: '[data-tour="roadmap"]',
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
    id: 'resume-builder',
    target: '[data-tour="resume-builder"]',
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
    id: 'linkedin',
    target: '[data-tour="linkedin"]',
    title: 'LinkedIn & Auto Portfolio',
    subtitle: 'Stand out to recruiters',
    description:
      'Upgrade your LinkedIn headline, About section, and outreach messages — then generate a clean, responsive portfolio website in one click.',
    highlights: ['Multiple visual themes', 'Safe HTML export', 'Outreach templates'],
    icon: Link2,
    accent: 'bg-indigo-50 text-indigo-600 border-indigo-100',
    ctaLabel: 'Optimize LinkedIn',
    ctaHref: '/linkedin',
  },
  {
    id: 'career-agent',
    target: '[data-tour="career-agent"]',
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
    id: 'documents',
    target: '[data-tour="documents"]',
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
    id: 'mental-health',
    target: '[data-tour="mental-health"]',
    title: 'Mental Health AI (Serenity)',
    subtitle: 'Private & empathetic support',
    description:
      'Talk through stress, anxiety, or burnout in a warm, judgment-free space. Serenity conversations are never cached in shared AI storage.',
    highlights: ['Private & uncached', 'English, Hindi & regional', 'Helpline aware'],
    icon: HeartHandshake,
    accent: 'bg-pink-50 text-pink-600 border-pink-100',
    ctaLabel: 'Talk to Serenity',
    ctaHref: '/mental-health',
  },
];

interface TargetRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export default function OnboardingTour() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [rect, setRect] = useState<TargetRect | null>(null);

  const measureTarget = useCallback((selector?: string) => {
    if (!selector || typeof window === 'undefined') {
      setRect(null);
      return;
    }
    const el = document.querySelector(selector) as HTMLElement | null;
    if (!el) {
      setRect(null);
      return;
    }
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const update = () => {
      const r = el.getBoundingClientRect();
      setRect({
        top: r.top - 8,
        left: r.left - 8,
        width: r.width + 16,
        height: r.height + 16,
      });
    };
    update();
    window.setTimeout(update, 350);
  }, []);

  useEffect(() => {
    try {
      const done = localStorage.getItem(TOUR_KEY);
      if (!done) {
        const timer = setTimeout(() => setOpen(true), 600);
        return () => clearTimeout(timer);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!open) {
      setRect(null);
      return;
    }
    measureTarget(STEPS[step].target);

    const onResizeOrScroll = () => {
      const sel = STEPS[step].target;
      if (!sel) return;
      const el = document.querySelector(sel) as HTMLElement | null;
      if (el) {
        const r = el.getBoundingClientRect();
        setRect({ top: r.top - 8, left: r.left - 8, width: r.width + 16, height: r.height + 16 });
      }
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dismiss();
      if (e.key === 'ArrowRight' && step < STEPS.length - 1) setStep((s) => s + 1);
      if (e.key === 'ArrowLeft' && step > 0) setStep((s) => s - 1);
    };

    window.addEventListener('resize', onResizeOrScroll);
    window.addEventListener('scroll', onResizeOrScroll, { passive: true });
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('resize', onResizeOrScroll);
      window.removeEventListener('scroll', onResizeOrScroll);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, step, measureTarget]);

  const dismiss = () => {
    setOpen(false);
    setRect(null);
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
          <div className="fixed inset-0 z-[10000] pointer-events-none">
            {/* Soft dimmed backdrop (click outside to dismiss) */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={dismiss}
              className="fixed inset-0 bg-stone-950/50 backdrop-blur-[2px] pointer-events-auto"
            />

            {/* Live Spotlight Ring & Animated Floating Cursor around the target feature card */}
            {rect && (
              <motion.div
                initial={false}
                animate={{
                  top: rect.top,
                  left: rect.left,
                  width: rect.width,
                  height: rect.height,
                }}
                transition={{ type: 'spring', stiffness: 260, damping: 28 }}
                className="fixed rounded-[3.2rem] border-[3px] border-blue-500 shadow-[0_0_0_9999px_rgba(12,10,9,0.45),0_0_30px_rgba(37,99,235,0.65)] pointer-events-none"
              >
                <motion.div
                  animate={{ x: [0, 8, 0], y: [0, -8, 0] }}
                  transition={{ repeat: Infinity, duration: 1.4, ease: 'easeInOut' }}
                  className="absolute -top-5 -right-3 flex items-center gap-1 rounded-full bg-blue-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-xl"
                >
                  <MousePointer2 className="h-4 w-4 fill-white text-white" />
                  <span>Here!</span>
                </motion.div>
              </motion.div>
            )}

            {/* Floating responsive guide card (anchored at bottom on mobile/spotlight, centered on welcome) */}
            <div className={`fixed inset-x-0 p-4 flex justify-center pointer-events-none ${rect ? 'bottom-3 sm:bottom-6' : 'inset-0 items-center'}`}>
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 16 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 16 }}
                transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                role="dialog"
                aria-modal="true"
                aria-label="DreamSync interactive onboarding guide"
                className="pointer-events-auto relative w-full max-w-lg rounded-3xl border border-stone-200 bg-white p-5 sm:p-7 shadow-2xl space-y-4 overflow-hidden"
              >
                <div className="absolute top-0 left-0 right-0 h-1.5 bg-stone-100">
                  <motion.div
                    className="h-full bg-blue-600"
                    initial={false}
                    animate={{ width: `${progressPct}%` }}
                    transition={{ duration: 0.3 }}
                  />
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="inline-flex items-center gap-2 rounded-full bg-stone-100 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-stone-600">
                    Step {step + 1} of {STEPS.length} &middot; {progressPct}%
                  </span>
                  <button
                    type="button"
                    onClick={dismiss}
                    aria-label="Close onboarding guide"
                    className="rounded-full p-2 text-stone-400 hover:bg-stone-100 hover:text-stone-700 transition"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className={`shrink-0 rounded-2xl border p-3 ${current.accent}`}>
                    <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-[11px] font-bold uppercase tracking-widest text-blue-600">{current.subtitle}</p>
                    <h2 className="text-lg sm:text-xl font-extrabold text-stone-900 tracking-tight">{current.title}</h2>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">{current.description}</p>

                <ul className="hidden sm:grid grid-cols-3 gap-2">
                  {current.highlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-center gap-1.5 rounded-xl border border-stone-100 bg-stone-50 px-2.5 py-1.5 text-[11px] font-semibold text-stone-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-100">
                  <div className="flex items-center gap-2">
                    {step > 0 ? (
                      <button
                        type="button"
                        onClick={() => setStep((s) => s - 1)}
                        className="btn-outline !px-3.5 !py-2 text-xs min-h-[40px]"
                      >
                        <ArrowLeft className="h-4 w-4" /> Back
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={dismiss}
                        className="px-3 py-2 text-xs font-bold text-stone-400 hover:text-stone-700 transition min-h-[40px]"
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
                        className="btn-outline !px-3.5 !py-2 text-xs min-h-[40px]"
                      >
                        {current.ctaLabel}
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => (isLast ? dismiss() : setStep((s) => s + 1))}
                      className="btn-primary !px-5 !py-2 text-xs min-h-[40px]"
                    >
                      {isLast ? 'Finish' : 'Next Step'}
                      {!isLast && <ArrowRight className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
