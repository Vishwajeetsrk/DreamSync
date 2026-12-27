'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, ArrowLeft, MousePointer2, Sparkles, X, Compass } from 'lucide-react';
import Link from 'next/link';

const TOUR_KEY = 'ds_onboarding_tour_done_v1';

interface TourStep {
  title: string;
  description: string;
  ctaLabel: string;
  ctaHref?: string;
}

const STEPS: TourStep[] = [
  {
    title: 'Welcome to DreamSync',
    description: 'Your AI-powered career sanctuary. Take a quick 30-second tour to discover your tools, resume builder, and AI guidance.',
    ctaLabel: 'Start Tour',
  },
  {
    title: '1. Find Your Career Path',
    description: 'Use Best Career Finder (Ikigai) and AI Roadmap to get a clear step-by-step plan tailored to your interests and skills.',
    ctaLabel: 'Explore Ikigai',
    ctaHref: '/ikigai',
  },
  {
    title: '2. Build & Score Your Resume',
    description: 'Create an ATS-friendly resume in minutes, then run the Resume Score Check to see exactly what to improve.',
    ctaLabel: 'Open Resume Builder',
    ctaHref: '/resume-builder',
  },
  {
    title: '3. Ask the AI Career Guide',
    description: 'Tap the blue chat icon in the bottom-right corner anytime for instant advice, job links, and learning resources.',
    ctaLabel: 'Open Career Agent',
    ctaHref: '/career-agent',
  },
  {
    title: '4. Stay Safe & In Control',
    description: 'Manage your profile, language, privacy preferences, and account settings anytime from your account menu.',
    ctaLabel: 'Finish Tour',
  },
];

export default function OnboardingTour() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    try {
      const done = localStorage.getItem(TOUR_KEY);
      if (!done) {
        const timer = setTimeout(() => setOpen(true), 600);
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
  const isLast = step === STEPS.length - 1;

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
        Take Tour
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[10000] flex items-center justify-center bg-stone-950/50 backdrop-blur-sm p-4"
            onClick={dismiss}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 16 }}
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="DreamSync onboarding guide"
              className="relative w-full max-w-md rounded-3xl border border-stone-200 bg-white p-6 sm:p-8 shadow-2xl space-y-6"
            >
              {/* Animated guide cursor badge */}
              <div className="flex items-center justify-between">
                <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 border border-blue-100 px-3 py-1.5 text-xs font-bold text-blue-600">
                  <Sparkles className="h-3.5 w-3.5" />
                  Step {step + 1} of {STEPS.length}
                </div>
                <button
                  type="button"
                  onClick={dismiss}
                  aria-label="Close onboarding tour"
                  className="rounded-full p-2 text-stone-400 hover:bg-stone-100 hover:text-stone-700 transition"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="relative space-y-3 pr-6">
                <h2 className="text-2xl font-extrabold text-stone-900 tracking-tight">{current.title}</h2>
                <p className="text-sm sm:text-base text-stone-600 leading-relaxed">{current.description}</p>
                <span className="pointer-events-none inline-flex items-center gap-1 rounded-full bg-stone-900 px-2.5 py-1 text-[11px] font-bold text-white shadow-md animate-cursor-guide">
                  <MousePointer2 className="h-3.5 w-3.5 text-blue-300" />
                  Click Next
                </span>
              </div>

              {/* Progress dots */}
              <div className="flex items-center gap-2">
                {STEPS.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Go to step ${idx + 1}`}
                    onClick={() => setStep(idx)}
                    className={`h-2 rounded-full transition-all duration-300 ${
                      idx === step ? 'w-8 bg-blue-600' : 'w-2 bg-stone-200 hover:bg-stone-300'
                    }`}
                  />
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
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
                  {current.ctaHref && (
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
                    {isLast ? 'Done' : 'Next'}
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
