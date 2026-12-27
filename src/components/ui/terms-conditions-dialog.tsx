'use client';

import React, { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, FileCheck2 } from 'lucide-react';

export function TermsConditionsDialog() {
  const [open, setOpen] = useState(false);
  const [hasReadToBottom, setHasReadToBottom] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);

  const handleScroll = () => {
    const content = contentRef.current;
    if (!content) return;
    const denominator = Math.max(1, content.scrollHeight - content.clientHeight);
    if (content.scrollTop / denominator >= 0.96 && !hasReadToBottom) {
      setHasReadToBottom(true);
    }
  };

  const handleAgree = () => {
    setAccepted(true);
    try {
      localStorage.setItem('ds_terms_accepted_at', new Date().toISOString());
    } catch {
      // ignore
    }
    setOpen(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setHasReadToBottom(false);
          setOpen(true);
        }}
        className="btn-outline !px-5 !py-2.5 text-sm inline-flex items-center gap-2"
      >
        <FileCheck2 className="h-4 w-4 text-blue-600" />
        {accepted ? 'Terms Accepted — Review Again' : 'Review & Accept Terms'}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[10001] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
            onClick={() => setOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="Terms and Conditions"
              className="flex flex-col w-full max-w-lg max-h-[min(640px,84vh)] rounded-2xl border border-[var(--border)] bg-white shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-4">
                <h2 className="text-base font-bold text-stone-900">DreamSync Terms &amp; Conditions</h2>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close terms dialog"
                  className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div
                ref={contentRef}
                onScroll={handleScroll}
                className="overflow-y-auto px-6 py-5 space-y-4 text-sm text-stone-600 leading-relaxed"
              >
                <div className="space-y-1">
                  <p className="font-bold text-stone-900">1. Acceptance of Terms</p>
                  <p>
                    By accessing DreamSync, you agree to comply with these Terms of Service and our DPDP Act 2023/2025 compliant Privacy Policy.
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="font-bold text-stone-900">2. Account Security &amp; Responsibilities</p>
                  <p>
                    You are responsible for safeguarding your login credentials and notifying us of any unauthorized access to your account.
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="font-bold text-stone-900">3. Zero-GPS &amp; Privacy Standards</p>
                  <p>
                    DreamSync never tracks precise device GPS location. Optional analytics and AI features operate transparently, and private wellbeing conversations are excluded from response caching.
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="font-bold text-stone-900">4. AI Output Disclaimer</p>
                  <p>
                    AI-generated roadmaps, resume suggestions, and career matches are provided for guidance only. DreamSync does not guarantee hiring outcomes or employment offers.
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="font-bold text-stone-900">5. Acceptable Use</p>
                  <ul className="list-disc pl-5 space-y-1">
                    <li>Do not upload malicious, harmful, or illegal content.</li>
                    <li>Respect other community members and platform rate limits.</li>
                    <li>Do not attempt to bypass authentication or admin access controls.</li>
                  </ul>
                </div>
                <div className="space-y-1">
                  <p className="font-bold text-stone-900">6. Data Export &amp; Account Erasure</p>
                  <p>
                    You may request data access, correction, or account deletion anytime from Account Settings or by emailing dreamsyncbangalore@gmail.com.
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="font-bold text-stone-900">7. Modifications &amp; Governing Law</p>
                  <p>
                    We may update these terms as DreamSync evolves. These terms are governed by the applicable laws of India.
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-[var(--border)] px-6 py-4 bg-stone-50/70">
                <span className="text-xs text-stone-500">
                  {hasReadToBottom ? 'Thank you for reviewing all terms.' : 'Scroll to the bottom to enable Accept.'}
                </span>
                <div className="flex gap-2 w-full sm:w-auto justify-end">
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="btn-outline !px-4 !py-2 text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={!hasReadToBottom}
                    onClick={handleAgree}
                    className="btn-primary !px-5 !py-2 text-xs disabled:opacity-40"
                  >
                    I agree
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

export default TermsConditionsDialog;
