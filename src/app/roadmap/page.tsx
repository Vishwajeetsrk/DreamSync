'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Map, Briefcase, ExternalLink, Book, Video, 
  GraduationCap, Box, CheckCircle, ArrowRight, ShieldCheck,
  Star, Download, Wrench, Zap, Globe, TrendingUp, Search, Loader2, FileText,
  Compass, Lightbulb, Target, AlertCircle
} from 'lucide-react';
import { validateCareerInput } from '@/lib/aiGuard';
import { Document, Packer, Paragraph, HeadingLevel } from 'docx';
import { saveAs } from 'file-saver';
import {
  OpenaiIcon,
  Python,
  NextjsIcon,
  TypescriptIcon,
  Figma,
  DockerIcon,
  Langchain,
} from '@dev.icons/react';
import NextBestAction from '@/components/NextBestAction';

const PHASE_EMOJIS = ['🚀', '⚡', '🏗️', '🎯', '🏆', '✨'];

const QUICK_TRACKS = [
  { label: 'Generative AI Engineer', icon: <OpenaiIcon size={16} /> },
  { label: 'Agentic AI Developer', icon: <Langchain size={16} /> },
  { label: 'Full-Stack Web (Next.js)', icon: <NextjsIcon size={16} /> },
  { label: 'Frontend Developer', icon: <TypescriptIcon size={16} /> },
  { label: 'Product Design (UI/UX)', icon: <Figma size={16} /> },
  { label: 'Data Analyst (Python)', icon: <Python size={16} /> },
  { label: 'Cloud & DevSecOps', icon: <DockerIcon size={16} /> },
];

export default function Roadmap() {
  const [steps, setSteps] = useState<any[]>([]);
  const [completedSteps, setCompletedSteps] = useState<Record<number, boolean>>({});
  const [totalTimeline, setTotalTimeline] = useState<string>('');
  const [globalPrerequisites, setGlobalPrerequisites] = useState<any>(null);
  const [marketInsights, setMarketInsights] = useState<any>(null);
  const [realJobRoles, setRealJobRoles] = useState<any[]>([]);
  const [criticalIntelligence, setCriticalIntelligence] = useState<any>(null);
  const [targetRole, setTargetRole] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState({ role: 'Frontend Developer', experience: 'Beginner', goal: '' });
  const [safetyError, setSafetyError] = useState<{ message: string, alternatives: string[] } | null>(null);
  const [studyGif, setStudyGif] = useState<string>('');
  const [funMode, setFunMode] = useState(true);

  const loadStudyGif = async (term: string) => {
    try {
      const res = await fetch(`/api/community/gifs?q=${encodeURIComponent(term)}`);
      if (!res.ok) return;
      const data = await res.json();
      const first = Array.isArray(data?.gifs) ? data.gifs[0]?.url : '';
      if (first) setStudyGif(first);
    } catch {
      // GIFs are optional decoration — ignore errors
    }
  };

  const toggleStepDone = (idx: number) => {
    setCompletedSteps((prev) => {
      const next = { ...prev, [idx]: !prev[idx] };
      try {
        localStorage.setItem(`ds_roadmap_done_${(targetRole || query.role).toLowerCase()}`, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const completedCount = steps.filter((_, idx) => completedSteps[idx]).length;
  const progressPct = steps.length > 0 ? Math.round((completedCount / steps.length) * 100) : 0;

  const generateRoadmap = async () => {
    if (!query.role) return;
    
    const safety = validateCareerInput(query.role);
    if (!safety.allowed) {
      setSafetyError({ 
        message: safety.message, 
        alternatives: ["Software Developer", "Data Scientist", "UI/UX Designer", "Sales Professional", "Accountant"] 
      });
      return;
    }

    setLoading(true);
    setSafetyError(null);

    try {
      const res = await fetch('/api/roadmap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(query),
      });
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.error || "Failed to generate roadmap");
      
      setSteps(data.timeline || []);
      setTotalTimeline(data.totalTimeline || '');
      setGlobalPrerequisites(data.globalPrerequisites || null);
      setMarketInsights(data.marketInsights || null);
      setRealJobRoles(data.realJobRoles || []);
      setCriticalIntelligence(data.criticalIntelligence || null);
      setTargetRole(data.targetRole || '');
      try {
        const saved = localStorage.getItem(`ds_roadmap_done_${(data.targetRole || query.role).toLowerCase()}`);
        setCompletedSteps(saved ? JSON.parse(saved) : {});
      } catch {
        setCompletedSteps({});
      }
      loadStudyGif('celebration coding level up');
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPDF = () => window.print();

  const handleDownloadDocx = async () => {
    if (steps.length === 0) return;

    const children: Paragraph[] = [
      new Paragraph({ text: 'DREAMSYNC CAREER ROADMAP (2026–2027)', heading: HeadingLevel.TITLE }),
      new Paragraph({ text: `Target Role: ${targetRole || query.role}`, heading: HeadingLevel.HEADING_1 }),
      new Paragraph({ text: `Experience Level: ${query.experience} | Estimated Duration: ${totalTimeline || '4–6 Months'}` }),
    ];

    if (globalPrerequisites) {
      children.push(new Paragraph({ text: 'Prerequisites', heading: HeadingLevel.HEADING_2 }));
      children.push(new Paragraph({ text: `Education: ${globalPrerequisites.education || 'Flexible'}` }));
      if (globalPrerequisites.technicalSkills?.length) {
        children.push(new Paragraph({ text: `Crucial Skills: ${globalPrerequisites.technicalSkills.join(', ')}` }));
      }
      if (globalPrerequisites.requiredKnowledge?.length) {
        children.push(new Paragraph({ text: `Must-Have Knowledge: ${globalPrerequisites.requiredKnowledge.join(', ')}` }));
      }
    }

    for (const [idx, step] of steps.entries()) {
      children.push(new Paragraph({ text: `${idx + 1}. ${step.title} (${step.time})`, heading: HeadingLevel.HEADING_2 }));
      children.push(new Paragraph({ text: step.desc || '' }));
      if (step.skillsToLearn?.length) {
        children.push(new Paragraph({ text: `Skills to Learn: ${step.skillsToLearn.join(', ')}` }));
      }
      if (step.build) {
        children.push(new Paragraph({ text: `Recommended Project: ${step.build}` }));
      }
      if (step.studyMaterials?.length) {
        children.push(new Paragraph({ text: 'Courses & Reading:', heading: HeadingLevel.HEADING_3 }));
        step.studyMaterials.forEach((m: any) =>
          children.push(new Paragraph({ text: `• ${m.label} — ${m.url}${m.summary ? ` (${m.summary})` : ''}` }))
        );
      }
      if (step.videoLectures?.length) {
        children.push(new Paragraph({ text: 'Video Guides:', heading: HeadingLevel.HEADING_3 }));
        step.videoLectures.forEach((v: any) =>
          children.push(new Paragraph({ text: `• ${v.label} — ${v.url}${v.summary ? ` (${v.summary})` : ''}` }))
        );
      }
      if (step.preparationTools?.length) {
        children.push(new Paragraph({ text: `Tools: ${step.preparationTools.map((t: any) => t.label).join(', ')}` }));
      }
      if (step.aiTools?.length) {
        children.push(new Paragraph({ text: `AI Study Aids: ${step.aiTools.map((t: any) => t.label).join(', ')}` }));
      }
    }

    if (marketInsights) {
      children.push(new Paragraph({ text: 'Market Outlook (2026–2027)', heading: HeadingLevel.HEADING_2 }));
      children.push(new Paragraph({ text: `India Salary: ${marketInsights.salaryIndia || 'N/A'} | Global Ceiling: ${marketInsights.salaryGlobal || 'N/A'} | Demand: ${marketInsights.demandLevel || 'High'}` }));
    }
    if (realJobRoles.length > 0) {
      children.push(new Paragraph({ text: 'Career Variations', heading: HeadingLevel.HEADING_3 }));
      realJobRoles.forEach((j) =>
        children.push(new Paragraph({ text: `• ${j.title} @ ${j.companies} — Skills: ${j.skills}` }))
      );
    }
    if (criticalIntelligence) {
      children.push(new Paragraph({ text: 'Success Advice', heading: HeadingLevel.HEADING_2 }));
      children.push(new Paragraph({ text: `What Matters Most: ${criticalIntelligence.whatMatters || ''}` }));
      children.push(new Paragraph({ text: `Mistakes to Avoid: ${criticalIntelligence.mistakesToAvoid || ''}` }));
      children.push(new Paragraph({ text: `How to Get Hired: ${criticalIntelligence.hiringTips || ''}` }));
    }

    const doc = new Document({
      sections: [{ properties: {}, children }],
    });

    const blob = await Packer.toBlob(doc);
    saveAs(blob, `DreamSync_Roadmap_${(targetRole || query.role).replace(/\s+/g, '_')}.docx`);
  };

  const handleDownloadMarkdown = () => {
    if (steps.length === 0) return;
    const lines: string[] = [
      `# ${targetRole || query.role} — Career Roadmap (2026–2027)`,
      `> Built with DreamSync · Timeline: **${totalTimeline || '4–6 Months'}** · Level: **${query.experience}**`,
      '',
    ];
    if (globalPrerequisites) {
      lines.push('## Prerequisites');
      lines.push(`- **Education:** ${globalPrerequisites.education || 'Flexible'}`);
      if (globalPrerequisites.technicalSkills?.length) lines.push(`- **Crucial Skills:** ${globalPrerequisites.technicalSkills.join(', ')}`);
      if (globalPrerequisites.requiredKnowledge?.length) lines.push(`- **Must-Have Knowledge:** ${globalPrerequisites.requiredKnowledge.join(', ')}`);
      lines.push('');
    }
    steps.forEach((s, i) => {
      lines.push(`## ${completedSteps[i] ? '[x]' : '[ ]'} ${s.title} (${s.time})`);
      lines.push(s.desc || '');
      if (s.skillsToLearn?.length) lines.push(`\n**Skills:** ${s.skillsToLearn.join(' · ')}`);
      if (s.build) lines.push(`\n**Project:** ${s.build}`);
      if (s.studyMaterials?.length) {
        lines.push('\n### Courses & Reading');
        s.studyMaterials.forEach((m: any) => lines.push(`- [${m.label}](${m.url})${m.summary ? ` — ${m.summary}` : ''}`));
      }
      if (s.videoLectures?.length) {
        lines.push('\n### Video Guides');
        s.videoLectures.forEach((v: any) => lines.push(`- [${v.label}](${v.url})${v.summary ? ` — ${v.summary}` : ''}`));
      }
      lines.push('');
    });
    if (marketInsights) {
      lines.push('## Market Outlook');
      lines.push(`- **India Salary:** ${marketInsights.salaryIndia || 'N/A'}`);
      lines.push(`- **Global Ceiling:** ${marketInsights.salaryGlobal || 'N/A'}`);
      lines.push(`- **Demand:** ${marketInsights.demandLevel || 'High'}`);
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    saveAs(blob, `DreamSync_Roadmap_${(targetRole || query.role).replace(/\s+/g, '_')}.md`);
  };

  return (
    <div className="min-h-screen bg-stone-50/50 pb-24">
      
      <div className="pt-32 max-w-7xl mx-auto px-6 space-y-12">
        
        {/* Header Section */}
        <div className="flex flex-col lg:grid lg:grid-cols-12 gap-10 items-center no-print">
           <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-50 text-blue-600 border border-blue-100 text-xs font-bold uppercase tracking-widest">
                 <Compass className="w-4 h-4" /> AI Roadmap
              </div>
              <h1 className="text-4xl md:text-6xl font-extrabold text-stone-900 tracking-tight leading-tight">
                  Map your path to <span className="text-blue-600">Success.</span>
              </h1>
              <p className="text-lg text-stone-500 font-medium max-w-2xl">
                 Get a step-by-step guide to your dream job, including free courses, tools, and projects to build your portfolio.
              </p>
           </div>
           
           <div className="lg:col-span-5 w-full bg-white rounded-[2.5rem] p-8 md:p-10 border border-stone-100 shadow-sm space-y-8">
              <div className="space-y-4">
                 <label className="text-xs font-bold uppercase tracking-widest text-stone-400 ml-1">What goal are you aiming for?</label>
                 <input type="text" value={query.role} onChange={e => setQuery({...query, role: e.target.value})} className="input-field" placeholder="e.g. Sales, Marketing, IT..." />
                 <div className="flex flex-wrap gap-1.5 pt-1">
                   {QUICK_TRACKS.map((track) => (
                     <button
                       key={track.label}
                       type="button"
                       onClick={() => setQuery((q) => ({ ...q, role: track.label }))}
                       className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                         query.role === track.label
                           ? 'border-blue-500 bg-blue-50 text-blue-700'
                           : 'border-stone-200 bg-stone-50 text-stone-600 hover:border-blue-300'
                       }`}
                     >
                       {track.icon} {track.label}
                     </button>
                   ))}
                 </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                 <div className="space-y-4">
                    <label className="text-xs font-bold uppercase tracking-widest text-stone-400 ml-1">Experience</label>
                    <select value={query.experience} onChange={e => setQuery({...query, experience: e.target.value})} className="input-field appearance-none">
                       <option>Beginner</option>
                       <option>Intermediate</option>
                    </select>
                 </div>
                 <div className="flex items-end">
                    <button onClick={generateRoadmap} disabled={loading} className="btn-primary w-full !py-4 shadow-xl flex items-center justify-center gap-2">
                       {loading ? <Loader2 className="animate-spin w-4 h-4" /> : <Zap className="w-4 h-4" />}
                       {loading ? 'Building...' : 'Create Guide'}
                    </button>
                 </div>
              </div>
           </div>
        </div>

        <AnimatePresence mode="wait">
          {steps.length === 0 && !loading && !safetyError && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-32 border-2 border-dashed border-stone-200 rounded-[3rem] space-y-6">
               <div className="w-20 h-20 bg-stone-50 rounded-full flex items-center justify-center mx-auto">
                  <Search className="w-10 h-10 text-stone-300" />
               </div>
               <p className="text-xl font-bold text-stone-400">Tell us your career goal to generate a personalized guide.</p>
            </motion.div>
          )}

          {safetyError && (
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-rose-50 border border-rose-100 rounded-[2.5rem] p-12 max-w-3xl mx-auto shadow-sm space-y-8">
              <div className="flex items-center gap-6 pb-6 border-b border-rose-200/50">
                <div className="p-4 bg-white rounded-2xl shadow-sm"><AlertCircle className="w-10 h-10 text-rose-500" /></div>
                <div>
                   <h2 className="text-2xl font-extrabold text-stone-900 leading-tight">Hmm, that role seems a bit unusual.</h2>
                   <p className="text-rose-600 font-bold uppercase text-[10px] tracking-widest mt-1">Safety Refusal Protocol</p>
                </div>
              </div>
              <p className="text-lg font-medium text-stone-600 leading-relaxed">{safetyError.message}</p>
              
              <div className="space-y-4">
                <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Try one of these professional paths:</p>
                <div className="flex flex-wrap gap-3">
                  {safetyError.alternatives.map(alt => (
                    <button key={alt} onClick={() => { setQuery({...query, role: alt}); setSafetyError(null); }} className="px-5 py-2.5 bg-white border border-stone-200 rounded-xl font-bold text-stone-700 hover:border-blue-300 hover:bg-blue-50 transition-all text-sm">
                      {alt}
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {loading && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center py-40 space-y-8">
               <div className="relative">
                  <div className="w-24 h-24 border-[8px] border-stone-100 border-t-blue-600 rounded-full animate-spin"></div>
                  <div className="absolute inset-0 flex items-center justify-center">
                     <Map className="w-8 h-8 text-blue-600 animate-pulse" />
                  </div>
               </div>
               <div className="text-center space-y-2">
                  <p className="text-2xl font-extrabold text-stone-900">Designing your path...</p>
                  <p className="text-stone-500 font-medium">Looking up courses, projects, and salary trends.</p>
               </div>
            </motion.div>
          )}

          {steps.length > 0 && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-12">
              {/* Print-only Official DreamSync Header */}
              <div className="hidden print:flex items-center justify-between border-b border-stone-200 pb-4">
                <img src="/logo/DreamSync-logo-original.png" alt="DreamSync" className="h-9 w-auto object-contain" />
                <div className="text-right text-xs text-stone-600">
                  <p className="font-bold text-stone-900">{targetRole || query.role}</p>
                  <p>{totalTimeline} · {query.experience} · 2026–2027 Guide</p>
                </div>
              </div>

              {/* Fun Learning Vibes & GIF Card */}
              {funMode && (studyGif || progressPct === 100) && (
                <div className="no-print flex flex-col sm:flex-row items-center justify-between gap-4 rounded-3xl border border-blue-200 bg-blue-50/50 p-4 sm:p-5">
                  <div className="flex items-center gap-4">
                    {studyGif && (
                      <img
                        src={studyGif}
                        alt="Motivational study GIF"
                        className="h-16 w-24 rounded-2xl object-cover border border-white shadow-sm shrink-0"
                      />
                    )}
                    <div className="space-y-0.5">
                      <p className="text-sm font-extrabold text-stone-900">
                        {progressPct === 100
                          ? '🎉 Legend! You finished every phase!'
                          : `🚀 ${targetRole || query.role} Mission Unlocked!`}
                      </p>
                      <p className="text-xs text-stone-600">
                        {progressPct === 100
                          ? 'Time to turn those shipped projects into an ATS-winning resume and land interviews.'
                          : 'Learn one small chunk a day, build real projects, and tick off phases as you level up! 😎'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFunMode(false)}
                    className="text-[11px] font-bold text-stone-500 hover:text-stone-800 shrink-0"
                  >
                    Hide GIF
                  </button>
                </div>
              )}
              
              {/* Journey Overview */}
              <div className="space-y-5 bg-white p-8 md:p-10 rounded-[2.5rem] border border-stone-100 shadow-sm">
                <div className="flex flex-col md:flex-row justify-between items-center gap-8">
                  <div className="flex items-center gap-6">
                     <div className="p-4 bg-blue-50 text-blue-600 rounded-2xl shadow-sm">
                        <TrendingUp className="w-8 h-8" />
                     </div>
                     <div className="space-y-1">
                        <span className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Total Journey Time</span>
                        <h2 className="text-4xl font-extrabold text-stone-900">{totalTimeline || 'Flexible Pace'}</h2>
                     </div>
                  </div>
                   <div className="flex flex-wrap gap-3 no-print">
                      <button onClick={handleDownloadPDF} className="btn-secondary !py-3 !px-5 text-xs sm:text-sm flex items-center gap-2">
                         <Download className="w-4 h-4" /> Save as PDF
                      </button>
                      <button onClick={handleDownloadDocx} className="btn-secondary !py-3 !px-5 text-xs sm:text-sm flex items-center gap-2">
                         <FileText className="w-4 h-4" /> Save as Word
                      </button>
                      <button onClick={handleDownloadMarkdown} className="btn-outline !py-3 !px-5 text-xs sm:text-sm flex items-center gap-2">
                         <Download className="w-4 h-4" /> Markdown (.md)
                      </button>
                   </div>
                </div>
                <div className="pt-2 space-y-2 no-print">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-stone-500">Your Interactive Progress ({completedCount} of {steps.length} phases done)</span>
                    <span className="text-blue-600">{progressPct}%</span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-stone-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-blue-600 transition-all duration-300"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Core Prerequisites */}
              {globalPrerequisites && (
                <div className="bg-white rounded-[2.5rem] p-10 md:p-12 border border-stone-100 shadow-sm space-y-10">
                  <div className="flex items-center gap-4">
                     <div className="p-3 bg-emerald-50 rounded-2xl"><GraduationCap className="w-8 h-8 text-emerald-600" /></div>
                     <h2 className="text-2xl font-extrabold text-stone-900 tracking-tight">Before you start</h2>
                  </div>
                  <div className="grid md:grid-cols-3 gap-12">
                    <div className="space-y-3">
                       <p className="text-[10px] font-bold text-stone-300 uppercase tracking-widest">Education Baseline</p>
                       <p className="text-lg font-bold text-stone-800 leading-snug">{globalPrerequisites.education}</p>
                    </div>
                    <div className="space-y-3">
                       <p className="text-[10px] font-bold text-stone-300 uppercase tracking-widest">Crucial Skills</p>
                       <div className="flex flex-wrap gap-2">
                         {globalPrerequisites.technicalSkills?.map((s: string) => (
                           <span key={s} className="px-3 py-1 bg-stone-50 border border-stone-100 rounded-lg text-[10px] font-bold text-stone-600 uppercase tracking-tighter">{s}</span>
                         ))}
                       </div>
                    </div>
                    <div className="space-y-3">
                       <p className="text-[10px] font-bold text-stone-300 uppercase tracking-widest">Must-Have Knowledge</p>
                       <div className="space-y-1.5">
                         {globalPrerequisites.requiredKnowledge?.map((k: string) => (
                           <div key={k} className="flex items-center gap-2 text-xs font-bold text-stone-600 italic">
                             <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> {k}
                           </div>
                         ))}
                       </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Learning Timeline */}
              <div className="relative border-l-4 border-stone-100 ml-4 md:ml-12 pl-10 md:pl-20 space-y-20 py-10">
                {steps.map((step, i) => (
                  <motion.div key={i} initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }} className="relative bg-white rounded-[2.5rem] p-8 md:p-12 border border-stone-100 shadow-sm">
                    {/* Step bubble */}
                    <div className="absolute top-1/2 -translate-y-1/2 -left-[3.15rem] md:-left-[5.7rem] w-8 h-8 md:w-12 md:h-12 border-4 border-white bg-blue-600 rounded-full flex items-center justify-center text-white font-extrabold shadow-lg z-10">
                       {i + 1}
                    </div>

                    <div className="grid lg:grid-cols-12 gap-12 items-start">
                      <div className="lg:col-span-8 space-y-8">
                         <div className="space-y-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="inline-block px-4 py-1.5 bg-blue-50 text-blue-600 rounded-xl text-[10px] font-bold uppercase tracking-widest">
                                 Estimated Time: {step.time}
                              </div>
                              <button
                                type="button"
                                onClick={() => toggleStepDone(i)}
                                className={`no-print inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold transition ${
                                  completedSteps[i]
                                    ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                                    : 'border-stone-200 bg-stone-50 text-stone-600 hover:border-emerald-300'
                                }`}
                              >
                                <CheckCircle className="w-3.5 h-3.5" />
                                {completedSteps[i] ? 'Completed' : 'Mark Complete'}
                              </button>
                            </div>
                            <h3 className="text-3xl font-extrabold text-stone-900 tracking-tight">
                              <span className="mr-2" aria-hidden="true">{PHASE_EMOJIS[i % PHASE_EMOJIS.length]}</span>
                              {step.title}
                            </h3>
                            <p className="text-lg font-medium text-stone-500 leading-relaxed">{step.desc}</p>
                            {step.skillsToLearn?.length > 0 && (
                              <div className="flex flex-wrap gap-2 pt-1">
                                {step.skillsToLearn.map((skill: string) => (
                                  <span key={skill} className="px-3 py-1 rounded-full border border-stone-200 bg-stone-50 text-xs font-bold text-stone-700">
                                    {skill}
                                  </span>
                                ))}
                              </div>
                            )}
                         </div>

                         {step.build && (
                            <div className="p-8 bg-amber-50 rounded-[2.25rem] border border-amber-100 space-y-4 shadow-sm">
                               <div className="flex items-center gap-3">
                                  <div className="p-2 bg-white rounded-lg"><Target className="w-5 h-5 text-amber-500" /></div>
                                  <span className="text-xs font-extrabold text-amber-700 uppercase tracking-widest">Recommended Project</span>
                               </div>
                               <p className="text-stone-700 font-bold leading-relaxed">{step.build}</p>
                            </div>
                         )}

                         {(step.preparationTools?.length > 0 || step.aiTools?.length > 0) && (
                           <div className="grid sm:grid-cols-2 gap-4">
                             {step.preparationTools?.length > 0 && (
                               <div className="p-5 rounded-2xl border border-stone-200 bg-stone-50 space-y-2">
                                 <p className="text-[10px] font-bold uppercase tracking-widest text-stone-400 flex items-center gap-1.5">
                                   <Wrench className="w-3.5 h-3.5" /> Industry Tools
                                 </p>
                                 <div className="space-y-1.5">
                                   {step.preparationTools.map((tool: any, tIdx: number) => (
                                     <a key={tIdx} href={tool.url} target={tool.url.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" className="block text-xs font-bold text-blue-600 hover:underline">
                                       {tool.label}
                                     </a>
                                   ))}
                                 </div>
                               </div>
                             )}
                             {step.aiTools?.length > 0 && (
                               <div className="p-5 rounded-2xl border border-indigo-200 bg-indigo-50/40 space-y-2">
                                 <p className="text-[10px] font-bold uppercase tracking-widest text-indigo-600 flex items-center gap-1.5">
                                   <Zap className="w-3.5 h-3.5" /> AI Study Aids
                                 </p>
                                 <div className="space-y-1.5">
                                   {step.aiTools.map((tool: any, tIdx: number) => (
                                     <a key={tIdx} href={tool.url} target={tool.url.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" className="block text-xs font-bold text-indigo-700 hover:underline">
                                       {tool.label}
                                     </a>
                                   ))}
                                 </div>
                               </div>
                             )}
                           </div>
                         )}
                      </div>

                      {/* Resources */}
                      <div className="lg:col-span-4 space-y-6 lg:border-l lg:border-stone-100 lg:pl-8">
                         {step.studyMaterials?.length > 0 && (
                           <div className="space-y-3">
                              <h4 className="text-[10px] font-bold text-stone-400 uppercase tracking-widest flex items-center gap-2">
                                 <Book className="w-4 h-4 text-blue-600" /> Free Courses &amp; Docs ({step.studyMaterials.length})
                              </h4>
                              {step.studyMaterials.map((link: any, idx: number) => (
                                <a key={idx} href={link.url} target={link.url?.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" className="group block p-4 bg-stone-50 rounded-2xl border border-stone-200 hover:border-blue-300 transition-all">
                                   <div className="flex justify-between items-start mb-1 gap-2">
                                      <h5 className="text-sm font-bold text-stone-800 group-hover:text-blue-600 transition-colors leading-tight">{link.label}</h5>
                                      <ExternalLink className="w-3.5 h-3.5 text-stone-400 shrink-0 mt-0.5" />
                                   </div>
                                   {link.summary && <p className="text-[11px] text-stone-500 leading-relaxed">{link.summary}</p>}
                                </a>
                              ))}
                           </div>
                         )}

                         {step.videoLectures?.length > 0 && (
                           <div className="space-y-3">
                              <h4 className="text-[10px] font-bold text-stone-400 uppercase tracking-widest flex items-center gap-2">
                                 <Video className="w-4 h-4 text-rose-500" /> Watch &amp; Learn ({step.videoLectures.length})
                              </h4>
                              {step.videoLectures.map((link: any, idx: number) => (
                                <a key={idx} href={link.url} target="_blank" rel="noopener noreferrer" className="group block p-4 bg-stone-50 rounded-2xl border border-stone-200 hover:border-rose-300 transition-all">
                                   <div className="flex justify-between items-start gap-2">
                                      <h5 className="text-sm font-bold text-stone-800 group-hover:text-rose-500 transition-colors leading-tight">{link.label}</h5>
                                      <PlayCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                                   </div>
                                   {link.summary && <p className="text-[11px] text-stone-500 leading-relaxed mt-1">{link.summary}</p>}
                                </a>
                              ))}
                           </div>
                         )}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>

              {/* Market Intelligence */}
              <div className="bg-white rounded-[2.5rem] p-10 md:p-12 border border-stone-100 shadow-sm space-y-12">
                 <div className="flex items-center gap-4">
                    <div className="p-3 bg-blue-50 rounded-2xl"><Globe className="w-8 h-8 text-blue-600" /></div>
                    <h2 className="text-2xl font-extrabold text-stone-900 tracking-tight">Market Outlook</h2>
                 </div>
                 
                 <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
                    <div className="space-y-6">
                       <h4 className="text-xs font-bold text-stone-400 uppercase tracking-widest">Financial Future</h4>
                       <div className="space-y-4">
                          <div className="p-4 bg-stone-50 rounded-2xl border border-stone-100">
                             <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Avg India Salary</p>
                             <p className="text-2xl font-extrabold text-stone-800">{marketInsights?.salaryIndia || 'Not available — regenerate guide'}</p>
                          </div>
                          <div className="p-4 bg-stone-50 rounded-2xl border border-stone-100">
                             <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Global Ceiling</p>
                             <p className="text-2xl font-extrabold text-stone-800">{marketInsights?.salaryGlobal || 'Varies by region & portfolio'}</p>
                          </div>
                       </div>
                    </div>

                    <div className="md:col-span-2 space-y-6">
                       <h4 className="text-xs font-bold text-stone-400 uppercase tracking-widest">Career Variations</h4>
                       {realJobRoles.length > 0 ? (
                         <div className="grid sm:grid-cols-2 gap-4">
                            {realJobRoles.map((job, idx) => (
                              <div key={idx} className="p-6 border border-stone-100 rounded-2xl hover:border-blue-200 hover:bg-blue-50/20 transition-all">
                                 <h5 className="font-bold text-stone-800 mb-1">{job.title}</h5>
                                 <p className="text-[10px] font-bold text-blue-600 uppercase tracking-widest mb-2">@ {job.companies}</p>
                                 <p className="text-[10px] font-medium text-stone-400 uppercase leading-snug">{job.skills}</p>
                              </div>
                            ))}
                         </div>
                       ) : (
                         <div className="p-6 rounded-2xl border border-dashed border-stone-200 bg-stone-50 text-sm text-stone-500 font-medium">
                           No role variations returned yet for this search — try clicking <strong className="text-stone-700">Create Guide</strong> again with a slightly broader job title.
                         </div>
                       )}
                    </div>
                 </div>
              </div>

              {/* Pro Tips / Hiring Intelligence */}
              {criticalIntelligence && (
                 <div className="bg-stone-900 rounded-[3rem] p-12 md:p-16 text-white space-y-12 shadow-2xl relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-16 opacity-10"><ShieldCheck className="w-32 h-32" /></div>
                    <div className="relative z-10 space-y-12">
                       <div className="flex items-center gap-6">
                          <h3 className="text-4xl font-extrabold tracking-tight">Success Advice</h3>
                       </div>
                       <div className="grid md:grid-cols-3 gap-12">
                          <div className="space-y-4">
                             <div className="text-[10px] font-bold uppercase tracking-widest text-blue-400">What Matters Most</div>
                             <p className="text-stone-300 font-medium leading-relaxed">{criticalIntelligence.whatMatters}</p>
                          </div>
                          <div className="space-y-4">
                             <div className="text-[10px] font-bold uppercase tracking-widest text-rose-400">Mistakes to Avoid</div>
                             <p className="text-stone-300 font-medium leading-relaxed">{criticalIntelligence.mistakesToAvoid}</p>
                          </div>
                          <div className="space-y-4">
                             <div className="text-[10px] font-bold uppercase tracking-widest text-emerald-400">How to get Hired</div>
                             <p className="text-stone-300 font-medium leading-relaxed">{criticalIntelligence.hiringTips}</p>
                          </div>
                       </div>
                    </div>
                 </div>
              )}

              <NextBestAction
                currentHref="/roadmap"
                title="Strengthen your resume next"
                description="Turn your roadmap milestones and target skills into an ATS-ready resume tailored for real hiring teams."
                ctaLabel="Open Resume Builder"
                ctaHref="/resume-builder"
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <style jsx global>{`
        @media print {
          .no-print, header, footer { display: none !important; }
          body { background: white !important; color: black !important; }
          .bg-white { box-shadow: none !important; border: 1px solid #e5e7eb !important; break-inside: avoid; }
          .rounded-[2.5rem], .rounded-[3rem] { border-radius: 0.75rem !important; }
          a { text-decoration: underline; color: #1d4ed8 !important; }
          * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        }
      `}</style>
    </div>
  );
}

function PlayCircle({ className }: { className?: string }) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="10 8 16 12 10 16 10 8"/></svg>
  );
}
