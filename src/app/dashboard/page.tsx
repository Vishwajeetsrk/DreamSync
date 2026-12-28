'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { ArrowRight, BookOpen, Brain, Briefcase, CheckCircle, FileText, HeartHandshake, Link2, Sparkles, LayoutDashboard, Zap, HelpCircle, Map, AlertCircle, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import OnboardingTour from '@/components/OnboardingTour';
import UserCreditsFeedback from '@/components/UserCreditsFeedback';
import { SkeletonCard } from '@/components/ui/ActionFeedback';
import { BlurText, FadeContent } from '@/components/ui/MotionPrimitives';

const tools = [
  { name: 'Best Career Finder', href: '/ikigai', icon: Brain, color: 'bg-rose-50 text-rose-600', border: 'border-rose-100', desc: 'Find the heart of your career. Discover what you love and what pays well with AI coaching.' },
  { name: 'AI Job Guide', href: '/career-agent', icon: Briefcase, color: 'bg-violet-50 text-violet-600', border: 'border-violet-100', desc: 'Get step-by-step career path, local salary info, and real job links from India.' },
  { name: 'Easy Resume Builder', href: '/resume-builder', icon: FileText, color: 'bg-emerald-50 text-emerald-600', border: 'border-emerald-100', desc: 'Create professional resumes that help you get noticed by big companies and hiring managers.' },
  { name: 'Resume Score Check', href: '/ats-check', icon: CheckCircle, color: 'bg-blue-50 text-blue-600', border: 'border-blue-100', desc: 'Upload your resume and get an instant score. See exactly how to fix it for jobs.' },
  { name: 'LinkedIn Helper', href: '/linkedin', icon: Link2, color: 'bg-indigo-50 text-indigo-600', border: 'border-indigo-100', desc: 'Get ready-to-use headlines and profile summaries to make your LinkedIn look professional.' },
  { name: 'Auto Portfolio', href: '/portfolio', icon: Sparkles, color: 'bg-amber-50 text-amber-600', border: 'border-amber-100', desc: 'Create your own beautiful website showing your work in just a few clicks.' },
  { name: 'AI Roadmap', href: '/roadmap', icon: Map, color: 'bg-stone-50 text-stone-600', border: 'border-stone-100', desc: 'Get a personalized 90-day plan to reach your dream job, step by step.' },
  { name: 'Govt Docs & Free Resources', href: '/documents', icon: BookOpen, color: 'bg-blue-50 text-blue-600', border: 'border-blue-100', desc: 'Access free learning guides, videos, and important government forms for your career.' },
  { name: 'Mental Health AI', href: '/mental-health', icon: HeartHandshake, color: 'bg-rose-50 text-rose-600', border: 'border-rose-100', desc: 'Talk to Serenity—your friendly AI for stress, confidence, and feeling good.' },
];

export default function Dashboard() {
  const { user, userData, loading } = useAuth();
  const router = useRouter();
  const [aiUsedCount, setAiUsedCount] = useState<number>(0);

  useEffect(() => {
    if (!user) return;
    let active = true;
    (async () => {
      try {
        const headers: HeadersInit =
          typeof user.getIdToken === 'function' ? { Authorization: `Bearer ${await user.getIdToken()}` } : {};
        const res = await fetch('/api/usage', { headers });
        if (res.ok && active) {
          const data = await res.json();
          const used = Number(data?.credits?.usedThisMonth || 0);
          setAiUsedCount(used);
        }
      } catch {
        // non-fatal
      }
    })();
    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-stone-50/50 pt-28 pb-24 px-4 sm:px-6 md:px-12 max-w-7xl mx-auto space-y-8">
        <div className="space-y-3 max-w-md">
          <div className="h-6 w-32 rounded-full bg-stone-200/70 animate-pulse" />
          <div className="h-12 w-72 rounded-2xl bg-stone-200/70 animate-pulse" />
          <div className="h-4 w-64 rounded-lg bg-stone-200/60 animate-pulse" />
        </div>
        <SkeletonCard className="h-28" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <SkeletonCard key={n} className="h-48" />
          ))}
        </div>
      </div>
    );
  }

  const userName = userData?.name?.split(' ')[0] || user.email?.split('@')[0] || "Dreamer";

  // Real, honest Profile & Career Readiness Score (0–100)
  const scoreBreakdown = (() => {
    const items: Array<{ label: string; earned: number; max: number; href: string }> = [];
    const hasName = Boolean((userData?.name || user?.displayName || '').trim());
    const hasEmail = Boolean((userData?.email || user?.email || '').trim());
    const hasAvatar = Boolean(userData?.avatar_url || user?.photoURL);
    const bioLen = (userData?.bio || '').trim().length;
    const rawSkills = Array.isArray(userData?.skills)
      ? userData.skills
      : String(userData?.skills || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
    const hasLinkedin = Boolean((userData?.linkedin || '').trim());
    const hasGithub = Boolean((userData?.github || '').trim());
    const hasResume = Boolean((userData?.resume_url || '').trim());

    items.push({ label: 'Identity & photo', earned: (hasName ? 5 : 0) + (hasEmail ? 5 : 0) + (hasAvatar ? 5 : 0), max: 15, href: '/profile' });
    items.push({ label: 'Professional bio', earned: bioLen >= 30 ? 15 : bioLen > 0 ? 5 : 0, max: 15, href: '/profile' });
    items.push({ label: 'Key skills (3+)', earned: rawSkills.length >= 3 ? 15 : rawSkills.length > 0 ? 7 : 0, max: 15, href: '/profile' });
    items.push({ label: 'LinkedIn & GitHub', earned: (hasLinkedin ? 8 : 0) + (hasGithub ? 7 : 0), max: 15, href: '/profile' });
    items.push({ label: 'Resume PDF uploaded', earned: hasResume ? 20 : 0, max: 20, href: '/profile' });
    items.push({
      label: 'AI tools & chats',
      earned: aiUsedCount >= 5 ? 20 : aiUsedCount >= 2 ? 12 : aiUsedCount >= 1 ? 6 : 0,
      max: 20,
      href: '/ikigai',
    });

    const total = items.reduce((sum, i) => sum + i.earned, 0);
    const nextStep = items.find((i) => i.earned < i.max) || null;
    const tier =
      total >= 85 ? 'Job-Ready' : total >= 60 ? 'Strong' : total >= 35 ? 'Growing' : 'Getting Started';
    return { total, items, nextStep, tier };
  })();

  const profileScore = scoreBreakdown.total;

  return (
    <div className="min-h-screen bg-stone-50/50 pt-24 sm:pt-32 md:pt-40 pb-24 px-3 sm:px-6 md:px-12 selection:bg-blue-100">
      <div className="max-w-7xl mx-auto space-y-10 sm:space-y-16">
        
        {/* Main Header */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6 sm:gap-10">
          <div className="space-y-4 sm:space-y-6">
            <div className="inline-flex items-center gap-2 px-3 sm:px-4 py-1 sm:py-1.5 rounded-full bg-blue-50 text-blue-600 border border-blue-100 text-[10px] sm:text-xs font-bold uppercase tracking-widest">
               <LayoutDashboard className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> Your Sanctuary
            </div>
            <h1 className="text-3xl sm:text-5xl md:text-7xl font-extrabold text-stone-900 tracking-tight leading-tight">
              <BlurText text="Welcome back," /> <br /> <BlurText text={`${userName}!`} delay={0.12} className="text-blue-600" />
            </h1>
            <p className="text-lg text-stone-500 font-medium max-w-xl">
               Every small step you take today is a giant leap for your future self. Which tool do you need today?
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <OnboardingTour />
              {(userData?.role === 'admin' || userData?.role === 'super_admin' || user?.email?.toLowerCase() === 'vishwajeetsrk@gmail.com') && (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-2 rounded-full bg-stone-900 px-4 py-2 text-xs font-bold text-white hover:bg-stone-800 active:scale-[0.97] transition shadow-sm min-h-[40px]"
                >
                  <ShieldCheck className="h-4 w-4 text-blue-300" />
                  Admin Command Center
                </Link>
              )}
            </div>
          </div>
          
          <Link
            href={scoreBreakdown.nextStep?.href || '/profile'}
            className="group flex items-center bg-white p-2 rounded-[2rem] border border-stone-100 hover:border-blue-200 shadow-sm hover:shadow-md transition no-print max-w-full"
          >
            <div className="px-5 py-3 bg-stone-50 rounded-[1.5rem] border border-stone-100 text-center min-w-[96px]">
              <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Real Score</p>
              <p
                className={`text-2xl font-extrabold ${
                  profileScore >= 85
                    ? 'text-emerald-600'
                    : profileScore >= 60
                      ? 'text-blue-600'
                      : profileScore >= 35
                        ? 'text-amber-600'
                        : 'text-rose-600'
                }`}
              >
                {profileScore}%
              </p>
            </div>
            <div className="px-5 sm:px-7 py-2 flex flex-col justify-center space-y-1 min-w-0">
              {profileScore < 85 ? (
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-600">
                  <AlertCircle className="w-4 h-4 shrink-0" /> {scoreBreakdown.tier}
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-600">
                  <CheckCircle className="w-4 h-4 shrink-0" /> {scoreBreakdown.tier}
                </div>
              )}
              <div className="w-36 sm:w-44 h-1.5 rounded-full bg-stone-100 overflow-hidden">
                <div
                  style={{ width: `${profileScore}%` }}
                  className={`h-full rounded-full transition-all duration-500 ${
                    profileScore >= 85
                      ? 'bg-emerald-500'
                      : profileScore >= 60
                        ? 'bg-blue-600'
                        : profileScore >= 35
                          ? 'bg-amber-500'
                          : 'bg-rose-500'
                  }`}
                />
              </div>
              <p className="text-[10px] font-semibold text-stone-400 truncate">
                {scoreBreakdown.nextStep
                  ? `Next: ${scoreBreakdown.nextStep.label} →`
                  : 'Profile, resume & AI activity complete'}
              </p>
            </div>
          </Link>
        </div>

        {/* User AI Credits & Feedback / Bug / Credit Requests */}
        <FadeContent delay={0.05}>
          <UserCreditsFeedback />
        </FadeContent>

        {/* Tools Section */}
        <section className="space-y-10">
          <div className="flex items-center justify-between gap-6">
             <h2 className="text-xs font-extrabold uppercase tracking-[0.3em] text-stone-400 whitespace-nowrap">Your Toolbox</h2>
             <div className="h-px w-full bg-stone-100" />
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {tools.map((tool, i) => (
              <motion.div 
                key={i}
                data-tour={tool.href.replace(/^\//, '')}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                whileHover={{ y: -5 }}
                className="group bg-white rounded-[1.75rem] sm:rounded-[2.5rem] lg:rounded-[3rem] border border-stone-100 p-5 sm:p-8 lg:p-10 flex flex-col h-full hover:border-blue-100 hover:shadow-xl hover:shadow-blue-500/5 transition-all duration-300"
              >
                <div className="flex justify-between items-start mb-8">
                   <div className={`p-4 ${tool.color} rounded-[1.5rem] ${tool.border} border shadow-sm group-hover:scale-110 transition-transform`}>
                      <tool.icon className="w-8 h-8" />
                   </div>
                </div>
                
                <div className="flex-grow space-y-3 mb-10">
                   <h3 className="text-2xl font-extrabold text-stone-800 tracking-tight group-hover:text-blue-600 transition-colors">
                      {tool.name}
                   </h3>
                   <p className="text-sm font-medium text-stone-400 leading-relaxed">
                      {tool.desc}
                   </p>
                </div>
                
                <Link href={tool.href} className="w-full py-4 bg-stone-50 text-stone-600 font-extrabold rounded-2xl flex items-center justify-center gap-3 hover:bg-blue-600 hover:text-white transition-all shadow-sm group/btn text-sm">
                   Get Started <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                </Link>
              </motion.div>
            ))}

            {/* Support Card (Full-width sleek bar on desktop to balance the 3x3 tool grid) */}
            <div className="md:col-span-2 lg:col-span-3 bg-stone-900 rounded-[2.5rem] p-8 md:p-10 text-white flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 shadow-xl relative overflow-hidden">
               <div className="absolute -top-6 -right-6 p-10 opacity-10 pointer-events-none"><HelpCircle className="w-32 h-32" /></div>
               <div className="space-y-2 relative z-10 max-w-xl">
                  <h3 className="text-2xl font-extrabold tracking-tight text-white">Need help?</h3>
                  <p className="text-sm text-stone-300 font-medium">Explore resources or connect with peers in the DreamSync community.</p>
               </div>
               <Link href="/community" className="px-8 py-4 bg-white text-stone-900 font-extrabold rounded-2xl hover:bg-blue-50 active:scale-[0.97] transition-all text-sm relative z-10 whitespace-nowrap">
                  Visit Community
               </Link>
            </div>
          </div>
        </section>

        {/* Support Banner */}
        <div className="bg-blue-600 rounded-[3rem] p-10 md:p-12 text-white flex flex-col md:flex-row items-center justify-between gap-10 shadow-2xl relative overflow-hidden">
           <div className="absolute top-0 left-0 p-12 opacity-10"><Zap className="w-32 h-32" /></div>
           <div className="space-y-3 relative z-10">
              <h2 className="text-3xl font-extrabold tracking-tight text-white">Ask your AI Career Agent.</h2>
              <p className="text-blue-100 font-medium">Search live job boards, build a 90-day learning roadmap, or review your resume anytime.</p>
           </div>
           <Link href="/career-agent" className="px-10 py-5 bg-white text-blue-600 font-extrabold rounded-2xl shadow-xl hover:bg-blue-50 transition-all text-sm whitespace-nowrap relative z-10">
              Open Career Agent
           </Link>
        </div>
      </div>
    </div>
  );
}
