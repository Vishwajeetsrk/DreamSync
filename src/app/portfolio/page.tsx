'use client';

import { useState } from 'react';
import { compressImage, formatBytes } from '@/lib/media-compress';
import { useToast } from '@/components/ui/ToastProvider';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Globe, Plus, Trash2, Download, ChevronRight, ChevronLeft, FolderArchive,
  Sparkles, Monitor, Eye, Code2, Check, ArrowRight, Palette,
  User, Briefcase, BookOpen, FolderKanban, Award,
  Upload, Loader2, Linkedin, Github, ExternalLink, Zap, Layout
} from 'lucide-react';
import { validateCareerInput } from '@/lib/aiGuard';

// ---------- TYPES ----------
interface Project { topic: string; points: string; website: string; imageUrl?: string; }
interface Course { topic: string; points: string; link: string; }
interface WorkExp { title: string; company: string; points: string; startDate: string; endDate: string; isInternship: boolean; }

// ---------- THEME CONFIG ----------
const THEMES = [
  {
    id: 'minimal-dev',
    name: 'Minimal Dev',
    desc: 'Clean & Professional',
    preview: { bg: '#FFFFFF', accent: '#3B82F6', text: '#1E293B', card: '#F8FAFC' },
    gradient: 'from-blue-50 to-white',
    border: 'border-blue-100',
  },
  {
    id: 'soft-warm',
    name: 'Soft Warm',
    desc: 'Empathetic & Caring',
    preview: { bg: '#FFFBF5', accent: '#F43F5E', text: '#451A03', card: '#FFF1F2' },
    gradient: 'from-stone-50 to-rose-50',
    border: 'border-rose-100',
  },
  {
    id: 'glass-light',
    name: 'Glass Light',
    desc: 'Modern & Futuristic',
    preview: { bg: '#F1F5F9', accent: '#8B5CF6', text: '#0F172A', card: '#FFFFFF80' },
    gradient: 'from-violet-50 to-slate-50',
    border: 'border-violet-100',
  },
  {
    id: 'emerald-pro',
    name: 'Emerald Pro',
    desc: 'Success & Growth',
    preview: { bg: '#F0FDF4', accent: '#10B981', text: '#064E3B', card: '#FFFFFF' },
    gradient: 'from-emerald-50 to-teal-50',
    border: 'border-emerald-100',
  },
  {
    id: 'neo-brutalism',
    name: 'Neo-Brutalism',
    desc: 'Bold & High Contrast',
    preview: { bg: '#FFFBF5', accent: '#FFE500', text: '#000000', card: '#FFFFFF' },
    gradient: 'from-yellow-100 to-amber-50',
    border: 'border-black',
  },
  {
    id: 'glass-dark',
    name: 'Glass Dark (Apple Pro)',
    desc: 'Premium Dark Mode',
    preview: { bg: '#0A0A1A', accent: '#8B5CF6', text: '#FFFFFF', card: '#FFFFFF10' },
    gradient: 'from-slate-900 to-indigo-950',
    border: 'border-slate-800',
  },
  {
    id: 'data-pro',
    name: 'Vishwa Pro (Data)',
    desc: 'Modern Tech & Charts',
    preview: { bg: '#1E1B4B', accent: '#3B82F6', text: '#E2E8F0', card: '#FFFFFF08' },
    gradient: 'from-indigo-900 to-purple-950',
    border: 'border-indigo-800',
  },
];

const previewStyles: Record<string, {
  containerBg: string;
  cardBg: string;
  cardBorder: string;
  titleColor: string;
  roleColor: string;
  textColor: string;
  badgeBg: string;
  badgeText: string;
  hrColor: string;
  shadow: string;
  fontFamily: string;
  brutalism?: boolean;
}> = {
  'minimal-dev': {
    containerBg: 'bg-white',
    cardBg: 'bg-stone-50',
    cardBorder: 'border border-stone-200',
    titleColor: 'text-stone-900',
    roleColor: 'text-blue-600',
    textColor: 'text-stone-500',
    badgeBg: 'bg-stone-100',
    badgeText: 'text-stone-600',
    hrColor: 'bg-stone-200',
    shadow: 'shadow-sm',
    fontFamily: 'font-sans',
  },
  'soft-warm': {
    containerBg: 'bg-[#FFFBF5]',
    cardBg: 'bg-[#FFF1F2]',
    cardBorder: 'border border-rose-100',
    titleColor: 'text-[#451A03]',
    roleColor: 'text-rose-600',
    textColor: 'text-stone-600',
    badgeBg: 'bg-rose-50',
    badgeText: 'text-rose-700',
    hrColor: 'bg-rose-100',
    shadow: 'shadow-md',
    fontFamily: 'font-serif',
  },
  'glass-light': {
    containerBg: 'bg-slate-50',
    cardBg: 'bg-white/40 backdrop-blur-md',
    cardBorder: 'border border-white/60',
    titleColor: 'text-slate-900',
    roleColor: 'text-violet-600',
    textColor: 'text-slate-600',
    badgeBg: 'bg-violet-50/50',
    badgeText: 'text-violet-700',
    hrColor: 'bg-slate-200/50',
    shadow: 'shadow-lg',
    fontFamily: 'font-sans',
  },
  'emerald-pro': {
    containerBg: 'bg-[#F0FDF4]',
    cardBg: 'bg-white',
    cardBorder: 'border border-emerald-100',
    titleColor: 'text-[#064E3B]',
    roleColor: 'text-emerald-600',
    textColor: 'text-[#064E3B]/75',
    badgeBg: 'bg-[#E0F2FE]',
    badgeText: 'text-[#0369A1]',
    hrColor: 'bg-emerald-100',
    shadow: 'shadow-md',
    fontFamily: 'font-sans',
  },
  'neo-brutalism': {
    containerBg: 'bg-[#FFFBF5]',
    cardBg: 'bg-white',
    cardBorder: 'border-[3px] border-black',
    titleColor: 'text-black font-extrabold',
    roleColor: 'text-black bg-[#FFE500] px-2 py-0.5 border-2 border-black inline-block',
    textColor: 'text-black font-semibold',
    badgeBg: 'bg-[#FF4081] border-2 border-black text-white',
    badgeText: 'text-white font-bold',
    hrColor: 'bg-black h-0.5',
    shadow: 'shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]',
    fontFamily: 'font-mono',
    brutalism: true,
  },
  'glass-dark': {
    containerBg: 'bg-[#0a0a1a] bg-gradient-to-b from-[#0a0a1a] to-[#1a0a2e]',
    cardBg: 'bg-white/5 backdrop-blur-lg',
    cardBorder: 'border border-white/10',
    titleColor: 'text-white font-semibold',
    roleColor: 'text-cyan-400',
    textColor: 'text-gray-300',
    badgeBg: 'bg-violet-950/40 border border-violet-500/20',
    badgeText: 'text-violet-300',
    hrColor: 'bg-white/10',
    shadow: 'shadow-2xl shadow-cyan-500/10',
    fontFamily: 'font-sans',
  },
  'data-pro': {
    containerBg: 'bg-gradient-to-tr from-indigo-950 via-slate-900 to-purple-950',
    cardBg: 'bg-slate-900/60 border border-indigo-500/20 backdrop-blur-xl',
    cardBorder: 'border border-indigo-500/30',
    titleColor: 'text-white font-bold',
    roleColor: 'text-yellow-400 font-extrabold tracking-wide',
    textColor: 'text-slate-300',
    badgeBg: 'bg-emerald-500/10 border border-emerald-500/20',
    badgeText: 'text-emerald-400',
    hrColor: 'bg-indigo-500/20',
    shadow: 'shadow-xl shadow-indigo-500/5',
    fontFamily: 'font-sans',
  },
};

const STEPS = [
  { id: 1, label: 'About You', icon: User },
  { id: 2, label: 'Style', icon: Palette },
  { id: 3, label: 'Experience', icon: FolderKanban },
  { id: 4, label: 'Generate', icon: Sparkles },
];

// ---------- COMPONENT ----------
export default function PortfolioGenerator() {
  const toast = useToast();
  const [zipBusy, setZipBusy] = useState(false);
  const [step, setStep] = useState(1);
  const [selectedTheme, setSelectedTheme] = useState('minimal-dev');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedHtml, setGeneratedHtml] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [genError, setGenError] = useState('');
  const [genProgress, setGenProgress] = useState(0);
  const [isParsing, setIsParsing] = useState(false);
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [activePreview, setActivePreview] = useState(false);

  // Basic Info
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [skills, setSkills] = useState('');
  const [education, setEducation] = useState('');
  const [languages, setLanguages] = useState('');
  const [linkedin, setLinkedin] = useState('');
  const [github, setGithub] = useState('');
  const [resumeUrl, setResumeUrl] = useState('');
  const [summary, setSummary] = useState('');
  const [achievements, setAchievements] = useState('');
  const [hobbies, setHobbies] = useState('');
  const [profileImage, setProfileImage] = useState<string | null>(null);

  // Dynamic arrays
  const [projects, setProjects] = useState<Project[]>([{ topic: '', points: '', website: '', imageUrl: '' }]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [workExp, setWorkExp] = useState<WorkExp[]>([]);

  // Helpers
  const addProject = () => setProjects(p => [...p, { topic: 'New Project', points: '', website: '', imageUrl: '' }]);
  const removeProject = (i: number) => setProjects(p => p.filter((_, idx) => idx !== i));
  const updateProject = (i: number, f: keyof Project, v: string) => setProjects(p => p.map((x, idx) => idx === i ? { ...x, [f]: v } : x));

  const addCourse = () => setCourses(c => [...c, { topic: '', points: '', link: '' }]);
  const removeCourse = (i: number) => setCourses(c => c.filter((_, idx) => idx !== i));
  const updateCourse = (i: number, f: keyof Course, v: string) => setCourses(c => c.map((x, idx) => idx === i ? { ...x, [f]: v } : x));

  const addWork = () => setWorkExp(w => [...w, { title: '', company: '', points: '', startDate: '', endDate: '', isInternship: false }]);
  const removeWork = (i: number) => setWorkExp(w => w.filter((_, idx) => idx !== i));
  const updateWork = (i: number, f: keyof WorkExp, v: string | boolean) => setWorkExp(w => w.map((x, idx) => idx === i ? { ...x, [f]: v } : x));

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const result = await compressImage(file, 'portfolio');
      setProfileImage(result.dataUrl);
      setGenError('');
      toast.success('Photo added & optimized', `${formatBytes(result.originalBytes)} → ${formatBytes(result.compressedBytes)} (${result.savedPercent}% smaller)`);
    } catch (err: any) {
      toast.error('Could not add photo', err?.message || 'Please upload a valid image (up to 30 MB).');
    }
  };

  const generatePortfolio = async () => {
    const safetyInput = `${targetRole} ${summary}`;
    const safety = validateCareerInput(safetyInput);
    if (!safety.allowed) {
      setGenError(safety.message);
      return;
    }

    setIsGenerating(true);
    setGenError('');
    try {
      const projectsStr = projects.filter(p => p.topic).map(p =>
        `${p.topic}: ${p.points}${p.website ? ` [LINK]${p.website}[/LINK]` : ''}${p.imageUrl ? ` [IMAGE]${p.imageUrl}[/IMAGE]` : ''}`).join('|§|');
      const coursesStr = courses.filter(c => c.topic).map(c =>
        `${c.topic}: ${c.points}${c.link ? ` [CERTIFICATE]${c.link}[/CERTIFICATE]` : ''}`).join('|§|');
      const expStr = workExp.filter(w => w.title).map(w =>
        `${w.isInternship ? '[Internship]' : '[Work]'} ${w.title} @ ${w.company} (${w.startDate}–${w.endDate || 'Present'}): ${w.points}`).join('|§|');

      const progressInterval = setInterval(() => {
        setGenProgress(p => p < 90 ? p + 2 : p);
      }, 500);

      const res = await fetch('/api/portfolio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          theme: selectedTheme,
          data: {
            fullName: fullName || undefined,
            email: email || undefined,
            phone: phone || undefined,
            targetRole: targetRole || undefined,
            skills: skills || undefined,
            education: education || undefined,
            languages: languages || undefined,
            linkedin: linkedin || undefined,
            github: github || undefined,
            resumeUrl: resumeUrl || undefined,
            summary: summary || undefined,
            achievements: achievements || undefined,
            hobbies: hobbies || undefined,
            projects: projectsStr || undefined,
            courses: coursesStr || undefined,
            experience: expStr || undefined,
            profileImage: profileImage || undefined,
          },
        }),
      });
      clearInterval(progressInterval);
      setGenProgress(100);
      const resData = await res.json();
      if (!res.ok) {
        const detail = resData.details
          ? (Array.isArray(resData.details)
            ? resData.details.map((d: any) => `${d.path?.join('.')}: ${d.message}`).join('; ')
            : String(resData.details))
          : '';
        throw new Error(resData.error + (detail ? ` — ${detail}` : '') || 'Generation failed');
      }
      setGeneratedHtml(resData.html);
      setStep(4);
    } catch (err: any) {
      setGenError(err.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleImportResume = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsParsing(true);
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await fetch('/api/resume-parse', { method: 'POST', body: formData });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error);
      setFullName(d.personalInfo?.fullName || '');
      setTargetRole(d.personalInfo?.role || '');
      setEmail(d.personalInfo?.email || '');
      setPhone(d.personalInfo?.phone || '');
      setLinkedin(d.personalInfo?.linkedin || '');
      setGithub(d.personalInfo?.github || '');
      setSummary(d.summary || '');
      setEducation(d.education?.[0]?.school + ' — ' + d.education?.[0]?.degree || '');
      setSkills(d.skills?.map((s:any) => s.items).join(', ') || '');
      setWorkExp(d.experience?.map((e:any) => ({
        title: e.role, company: e.company, points: e.bullets.join('\n'),
        startDate: e.date?.split('–')[0]?.trim() || '',
        endDate: e.date?.split('–')[1]?.trim() || '',
        isInternship: e.role.toLowerCase().includes('intern')
      })) || []);
      setProjects(d.projects?.map((p:any) => ({ topic: p.name, points: p.description, website: p.link || '' })) || []);
      setStep(2);
    } catch (err: any) {
      setGenError("Parsing failed: " + err.message);
    } finally { setIsParsing(false); }
  };

  const handleDownload = () => {
    const blob = new Blob([generatedHtml], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(fullName || 'portfolio').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.html`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Downloaded index HTML');
  };

  const handleDownloadZip = async () => {
    setZipBusy(true);
    try {
      const JSZip = (await import('jszip')).default;
      const zip = new JSZip();
      const folderSlug = (fullName || 'dreamsync-portfolio').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'dreamsync-portfolio';
      const root = zip.folder(folderSlug)!;

      let htmlForZip = generatedHtml;
      const assets = root.folder('assets')!;

      // Save profile image inside assets/ if it's a data URL
      if (profileImage && profileImage.startsWith('data:image/')) {
        const mimeMatch = profileImage.match(/^data:image\/([a-zA-Z0-9+]+);base64,(.+)$/);
        if (mimeMatch) {
          const ext = mimeMatch[1] === 'jpeg' ? 'jpg' : mimeMatch[1];
          assets.file(`profile.${ext}`, mimeMatch[2], { base64: true });
          htmlForZip = htmlForZip.replaceAll(profileImage, `./assets/profile.${ext}`);
        }
      }

      // Extract inline <style> blocks into style.css for clean multi-file project structure
      let extractedCss = '';
      htmlForZip = htmlForZip.replace(/<style[^>]*>([\s\S]*?)<\/style>/gi, (_m, css) => {
        extractedCss += `${css.trim()}\n\n`;
        return '';
      });

      const baseCss = `/* DreamSync Generated Responsive Styles */
html { scroll-behavior: smooth; }
* { box-sizing: border-box; }
body { margin: 0; overflow-x: hidden; }
.ds-nav { position: sticky; top: 0; z-index: 50; display: flex; align-items: center; justify-content: space-between; padding: 14px 20px; background: rgba(255,255,255,0.92); backdrop-filter: blur(10px); border-bottom: 1px solid #e5e7eb; font-family: system-ui, -apple-system, sans-serif; }
.ds-brand { font-weight: 800; color: #0f172a; text-decoration: none; font-size: 16px; }
.ds-links { display: flex; gap: 18px; align-items: center; }
.ds-links a { color: #334155; text-decoration: none; font-size: 14px; font-weight: 600; }
.ds-links a:hover { color: #2563eb; }
.ds-menu-btn { display: none; background: #f1f5f9; border: 1px solid #e2e8f0; border-radius: 8px; padding: 6px 10px; font-size: 14px; font-weight: 700; cursor: pointer; }
.ds-footer { margin-top: 48px; padding: 28px 20px; text-align: center; border-top: 1px solid #e5e7eb; background: #f8fafc; font-family: system-ui, -apple-system, sans-serif; font-size: 13px; color: #475569; }
.ds-top-btn { position: fixed; right: 18px; bottom: 18px; z-index: 40; display: none; background: #2563eb; color: #fff; border: 0; border-radius: 999px; width: 42px; height: 42px; font-size: 18px; cursor: pointer; box-shadow: 0 6px 18px rgba(37,99,235,0.3); }
@media (max-width: 720px) {
  .ds-menu-btn { display: inline-flex; }
  .ds-links { display: none; position: absolute; top: 56px; left: 0; right: 0; flex-direction: column; background: #ffffff; padding: 14px 20px; border-bottom: 1px solid #e5e7eb; box-shadow: 0 10px 24px rgba(0,0,0,0.08); }
  .ds-links.open { display: flex; }
}
${extractedCss}`;

      const scriptJs = `// DreamSync Generated Interactive Navigation & UI Script
(function () {
  var menuBtn = document.getElementById('dsMenuBtn');
  var navLinks = document.getElementById('dsNavLinks');
  var topBtn = document.getElementById('dsTopBtn');
  var yearEl = document.getElementById('dsYear');

  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  if (menuBtn && navLinks) {
    menuBtn.addEventListener('click', function () {
      var isOpen = navLinks.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });
    navLinks.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        navLinks.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  if (topBtn) {
    window.addEventListener('scroll', function () {
      topBtn.style.display = window.scrollY > 260 ? 'inline-flex' : 'none';
      topBtn.style.alignItems = 'center';
      topBtn.style.justifyContent = 'center';
    });
    topBtn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
})();
`;

      const safeBrand = (fullName || 'My Portfolio').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const navMarkup = `<nav class="ds-nav" aria-label="Portfolio navigation"><a class="ds-brand" href="#top">${safeBrand}</a><button type="button" id="dsMenuBtn" class="ds-menu-btn" aria-label="Toggle menu" aria-expanded="false">☰ Menu</button><div id="dsNavLinks" class="ds-links"><a href="#top">Home</a>${linkedin ? `<a href="${linkedin}" target="_blank" rel="noopener noreferrer">LinkedIn</a>` : ''}${github ? `<a href="${github}" target="_blank" rel="noopener noreferrer">GitHub</a>` : ''}${email ? `<a href="mailto:${email}">Contact</a>` : ''}</div></nav>`;
      const footerMarkup = `<footer class="ds-footer"><p>© <span id="dsYear"></span> ${safeBrand} · Built free with <a href="https://dreamssync.vercel.app" target="_blank" rel="noopener noreferrer" style="color:#2563eb;font-weight:700;text-decoration:none;">DreamSync</a></p></footer><button type="button" id="dsTopBtn" class="ds-top-btn" aria-label="Back to top">↑</button>`;

      // Inject stylesheet + script + responsive nav + footer cleanly
      if (/<\/head>/i.test(htmlForZip)) {
        htmlForZip = htmlForZip.replace(/<\/head>/i, '  <link rel="stylesheet" href="./style.css" />\n  <script src="./script.js" defer></script>\n</head>');
      }
      if (/<body[^>]*>/i.test(htmlForZip)) {
        htmlForZip = htmlForZip.replace(/<body[^>]*>/i, (m) => `${m}\n<div id="top"></div>\n${navMarkup}\n`);
      }
      if (/<\/body>/i.test(htmlForZip)) {
        htmlForZip = htmlForZip.replace(/<\/body>/i, `\n${footerMarkup}\n</body>`);
      }

      root.file('index.html', htmlForZip);
      root.file('style.css', baseCss);
      root.file('script.js', scriptJs);
      root.folder('data')!.file(
        'portfolio.json',
        JSON.stringify(
          {
            fullName,
            targetRole,
            email,
            phone,
            linkedin,
            github,
            summary,
            skills,
            education,
            languages,
            theme: selectedTheme,
            projects,
            courses,
            workExp,
            generatedAt: new Date().toISOString(),
          },
          null,
          2
        )
      );
      root.file(
        'README.md',
        `# ${fullName || 'My Portfolio'}\n\nBuilt free with **DreamSync Auto Portfolio** (https://dreamssync.vercel.app).\n\n## Folder Structure\n- \`index.html\` — Responsive portfolio with navigation & footer\n- \`style.css\` — Clean desktop & mobile styles\n- \`script.js\` — Mobile menu toggle, smooth scroll, back-to-top, dynamic year\n- \`assets/\` — Your compressed profile & media images\n- \`data/portfolio.json\` — Structured backup of your portfolio details\n\n## How to Go Live (100% Free)\n\n### Option 1: Vercel (Easiest)\n1. Go to https://vercel.com/new and sign in with GitHub or Email.\n2. Upload this folder to a GitHub repo (or drag via Vercel CLI) and click **Deploy**.\n3. Your live \`https://...vercel.app\` link is ready in seconds.\n\n### Option 2: GitHub Pages (Free Forever)\n1. Go to https://github.com/new and create a repository (e.g. \`my-portfolio\`).\n2. Click **Upload files**, drag \`index.html\`, \`style.css\`, \`script.js\`, and \`assets/\` in, then click **Commit changes**.\n3. Open **Settings → Pages → Source: Deploy from a branch → main → Save**.\n4. Your site goes live at \`https://<username>.github.io/my-portfolio/\`.\n\n### Option 3: Netlify Drop (Fastest — 10 Seconds)\n1. Extract this ZIP folder.\n2. Go to https://app.netlify.com/drop.\n3. Drag and drop the extracted folder directly onto the page — live immediately!\n`
      );

      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${folderSlug}.zip`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('ZIP folder downloaded!', `${folderSlug}.zip includes index.html, style.css, script.js, assets/, and README.md`);
    } catch (err: any) {
      toast.error('ZIP export failed', err?.message || 'Please try Download HTML instead.');
    } finally {
      setZipBusy(false);
    }
  };

  // ---- GENERATED STATE ----
  if (generatedHtml && step === 4) {
    return (
      <div className="max-w-6xl mx-auto pt-32 pb-20 px-6 space-y-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-emerald-600 rounded-[2.5rem] p-10 md:p-12 text-white shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 p-12 opacity-10">
            <Check className="w-32 h-32" />
          </div>
          <div className="relative z-10 space-y-8">
            <div className="space-y-3">
              <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight">Your portfolio is ready! 🎉</h2>
              <p className="text-emerald-50 text-lg font-medium max-w-2xl">
                We&apos;ve built a professional website for you. You can download the code and show it to employers right away.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={handleDownloadZip}
                disabled={zipBusy}
                className="flex items-center gap-2 px-7 py-4 bg-white text-emerald-700 font-bold rounded-2xl hover:bg-emerald-50 transition-all shadow-lg text-sm disabled:opacity-60"
              >
                {zipBusy ? <Loader2 className="w-5 h-5 animate-spin" /> : <FolderArchive className="w-5 h-5" />}
                {zipBusy ? 'Packing ZIP...' : 'Download ZIP Folder'}
              </button>
              <button onClick={handleDownload} className="flex items-center gap-2 px-6 py-4 bg-emerald-700/60 text-white font-bold rounded-2xl border border-emerald-400/30 hover:bg-emerald-700 transition-all text-sm">
                <Download className="w-5 h-5" /> Download HTML
              </button>
              <button onClick={() => setShowPreview(!showPreview)} className="flex items-center gap-2 px-6 py-4 bg-emerald-700/40 text-white font-bold rounded-2xl border border-emerald-400/30 hover:bg-emerald-700 transition-all text-sm">
                <Eye className="w-5 h-5" /> {showPreview ? 'Hide' : 'See'} Live Preview
              </button>
              <button onClick={() => { setGeneratedHtml(''); setStep(1); }} className="text-emerald-100 font-bold hover:underline px-4 text-sm">
                Start Again
              </button>
            </div>
          </div>
        </motion.div>

        {/* How to Go Live — Step-by-Step Free Deploy Guide */}
        <section className="space-y-4">
          <div className="space-y-1">
            <h3 className="text-xl sm:text-2xl font-extrabold text-stone-900">How to go live (100% Free)</h3>
            <p className="text-xs sm:text-sm text-stone-500">
              Your ZIP includes <code className="bg-stone-100 px-1.5 py-0.5 rounded font-semibold">index.html</code>, <code className="bg-stone-100 px-1.5 py-0.5 rounded font-semibold">style.css</code>, <code className="bg-stone-100 px-1.5 py-0.5 rounded font-semibold">script.js</code>, <code className="bg-stone-100 px-1.5 py-0.5 rounded font-semibold">assets/</code>, and <code className="bg-stone-100 px-1.5 py-0.5 rounded font-semibold">README.md</code>.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-3xl bg-white border border-stone-200 p-6 space-y-3 shadow-xs">
              <div className="flex items-center justify-between">
                <h4 className="text-lg font-extrabold text-stone-900">Vercel</h4>
                <span className="rounded-full bg-blue-50 text-blue-700 px-2.5 py-0.5 text-[10px] font-bold">Easiest</span>
              </div>
              <p className="text-xs text-stone-500">The easiest way. Deploy your folder and go live in seconds.</p>
              <ol className="text-xs text-stone-600 space-y-1.5 list-decimal pl-4">
                <li>Upload your extracted folder to GitHub.</li>
                <li>Sign in at <strong>vercel.com/new</strong> and import the repo.</li>
                <li>Click <strong>Deploy</strong> — share your live link!</li>
              </ol>
              <a href="https://vercel.com/new" target="_blank" rel="noopener noreferrer" className="btn-primary w-full !py-2.5 text-xs mt-2">
                Open Vercel <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="rounded-3xl bg-white border border-stone-200 p-6 space-y-3 shadow-xs">
              <div className="flex items-center justify-between">
                <h4 className="text-lg font-extrabold text-stone-900">GitHub Pages</h4>
                <span className="rounded-full bg-stone-100 text-stone-700 px-2.5 py-0.5 text-[10px] font-bold">Free Forever</span>
              </div>
              <p className="text-xs text-stone-500">Host it for free on GitHub Pages and link it to your profile.</p>
              <ol className="text-xs text-stone-600 space-y-1.5 list-decimal pl-4">
                <li>Create a new repo at <strong>github.com/new</strong>.</li>
                <li>Upload all extracted files &amp; commit.</li>
                <li>Open <strong>Settings → Pages → main → Save</strong>.</li>
              </ol>
              <a href="https://github.com/new" target="_blank" rel="noopener noreferrer" className="btn-outline w-full !py-2.5 text-xs mt-2">
                Open GitHub <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="rounded-3xl bg-white border border-stone-200 p-6 space-y-3 shadow-xs">
              <div className="flex items-center justify-between">
                <h4 className="text-lg font-extrabold text-stone-900">Netlify Drop</h4>
                <span className="rounded-full bg-emerald-50 text-emerald-700 px-2.5 py-0.5 text-[10px] font-bold">10 Seconds</span>
              </div>
              <p className="text-xs text-stone-500">Secure and fast hosting — just drag &amp; drop your folder.</p>
              <ol className="text-xs text-stone-600 space-y-1.5 list-decimal pl-4">
                <li>Unzip / extract the downloaded folder.</li>
                <li>Open <strong>app.netlify.com/drop</strong>.</li>
                <li>Drag the folder onto the page — live instantly!</li>
              </ol>
              <a href="https://app.netlify.com/drop" target="_blank" rel="noopener noreferrer" className="btn-secondary w-full !py-2.5 text-xs mt-2">
                Open Netlify <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </section>

        <AnimatePresence>
          {showPreview && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="bg-white rounded-[2.5rem] border border-stone-100 shadow-sm overflow-hidden">
              <div className="bg-stone-900 p-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-rose-400" />
                  <div className="w-3 h-3 rounded-full bg-amber-400" />
                  <div className="w-3 h-3 rounded-full bg-emerald-400" />
                </div>
                <div className="text-[10px] text-stone-500 font-bold uppercase tracking-widest">Live Portfolio Simulator</div>
                <div className="w-12 h-1" />
              </div>
              <iframe srcDoc={generatedHtml} className="w-full bg-white min-h-[70vh]" title="Portfolio Preview" />
            </motion.div>
          )}
        </AnimatePresence>

        <div className="bg-white rounded-[2.5rem] p-10 border border-stone-100 shadow-sm">
          <h3 className="text-xl font-bold text-stone-800 mb-8 flex items-center gap-2"><Layout className="w-6 h-6 text-blue-600" /> How to go live</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { name: 'Vercel', color: 'bg-stone-900', desc: 'The easiest way. Drop your file and be live in 10 seconds.' },
              { name: 'Github', color: 'bg-stone-800', desc: 'Host it for free on Github Pages and link it to your profile.' },
              { name: 'Netlify', color: 'bg-emerald-600', desc: 'Secure and fast hosting for simple websites.' }
            ].map(host => (
              <div key={host.name} className="space-y-3">
                <div className={`w-full py-3 ${host.color} text-white text-center font-bold rounded-xl`}>{host.name}</div>
                <p className="text-sm text-stone-500 font-medium leading-relaxed">{host.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50/50 pb-20">
      
      <div className="pt-32 max-w-6xl mx-auto px-6 space-y-12">
        {/* Header */}
        <div className="text-center space-y-4">
           <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-50 text-blue-600 border border-blue-100 text-xs font-bold uppercase tracking-widest mb-2">
              <Sparkles className="w-4 h-4" /> Auto Portfolio
           </div>
           <h1 className="text-4xl md:text-6xl font-extrabold text-stone-900 tracking-tight">
              A website that <span className="text-blue-600">represents you.</span>
           </h1>
           <p className="text-lg text-stone-500 font-medium max-w-2xl mx-auto">
              Tell your story professionally. Build a stunning one-page portfolio in minutes.
           </p>
        </div>

        {/* Step Indicator */}
        <div className="flex items-center justify-between max-w-4xl mx-auto relative px-4">
          <div className="absolute left-8 right-8 top-1/2 h-0.5 bg-stone-200 -z-10" />
          {STEPS.map((s) => {
            const isDone = step > s.id;
            const isCurrent = step === s.id;
            return (
              <div key={s.id} className="flex flex-col items-center gap-3">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-300 ${isDone ? 'bg-emerald-100 text-emerald-600 shadow-sm' : isCurrent ? 'bg-blue-600 text-white shadow-xl scale-110' : 'bg-white border border-stone-200 text-stone-300'}`}>
                  {isDone ? <Check className="w-6 h-6 font-bold" /> : <s.icon className="w-5 h-5" />}
                </div>
                <span className={`text-[10px] font-bold uppercase tracking-widest ${isCurrent ? 'text-stone-900' : 'text-stone-300'}`}>{s.label}</span>
              </div>
            );
          })}
        </div>

        <div className="grid lg:grid-cols-12 gap-10 items-start">
          
          {/* Main Form area */}
          <div className={`lg:col-span-8 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500`}>
            
            <AnimatePresence mode="wait">
              <motion.div key={step} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
                
                {step === 1 && (
                  <div className="bg-white rounded-[2.5rem] p-10 md:p-12 shadow-sm border border-stone-100 space-y-10">
                    {/* Resume Upload Module */}
                    <div className="p-8 bg-blue-50/50 rounded-[2rem] border border-blue-100 space-y-6">
                       <div className="flex items-center gap-4">
                          <div className="p-3 bg-white rounded-2xl shadow-sm">
                             <Zap className="w-6 h-6 text-blue-600" />
                          </div>
                          <div>
                             <h3 className="text-xl font-bold text-stone-900">Fast Forward</h3>
                             <p className="text-sm font-medium text-stone-500">Upload your resume to fill most details automatically.</p>
                          </div>
                       </div>
                       <label className="w-full h-14 flex items-center justify-center gap-3 bg-blue-600 text-white font-bold rounded-2xl cursor-pointer hover:bg-blue-700 transition-all shadow-lg">
                          {isParsing ? <Loader2 className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5" />}
                          {isParsing ? "Reading Resume..." : "Upload Resume (PDF)"}
                          <input type="file" hidden accept=".pdf" onChange={handleImportResume} />
                       </label>
                    </div>

                    <div className="space-y-8">
                       <div className="flex items-center gap-3">
                          <User className="w-6 h-6 text-blue-600" />
                          <h2 className="text-2xl font-bold text-stone-900">Personal Details</h2>
                       </div>
                       
                       <div className="flex flex-col md:flex-row items-center gap-6 p-6 bg-stone-50 rounded-[2rem] border border-stone-100 border-dashed">
                          <div className="relative group">
                             <div className="w-24 h-24 rounded-full border-4 border-white overflow-hidden bg-white shadow-md">
                                {profileImage ? (
                                  <img src={profileImage} alt="Profile" className="w-full h-full object-cover" />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-stone-200">
                                     <User className="w-12 h-12" />
                                  </div>
                                )}
                             </div>
                             <label className="absolute -bottom-1 -right-1 p-2 bg-blue-600 text-white rounded-full cursor-pointer hover:scale-110 transition-all border-2 border-white shadow-lg">
                                <Plus className="w-4 h-4" />
                                <input type="file" hidden accept="image/*" onChange={handleImageUpload} />
                             </label>
                          </div>
                          <div className="flex-1 space-y-1 text-center md:text-left">
                             <h4 className="font-bold text-stone-800">Add a Profile Picture</h4>
                             <p className="text-xs text-stone-400 font-medium">A friendly photo helps employers trust you more. Use a clean background!</p>
                             {profileImage && (
                               <button onClick={() => setProfileImage(null)} className="text-xs font-bold text-rose-500 hover:underline mt-2">Remove Photo</button>
                             )}
                          </div>
                       </div>

                       <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                         <div className="space-y-2">
                           <label className="text-xs font-bold text-stone-400 uppercase tracking-widest ml-1">Full Name</label>
                           <input value={fullName} onChange={e => setFullName(e.target.value)} className="input-field" placeholder="e.g. Rahul Kumar" />
                         </div>
                         <div className="space-y-2">
                           <label className="text-xs font-bold text-stone-400 uppercase tracking-widest ml-1">Current Role</label>
                           <input value={targetRole} onChange={e => setTargetRole(e.target.value)} className="input-field" placeholder="e.g. Sales Executive" />
                         </div>
                         <div className="space-y-2">
                           <label className="text-xs font-bold text-stone-400 uppercase tracking-widest ml-1">Email Address</label>
                           <input value={email} onChange={e => setEmail(e.target.value)} className="input-field" placeholder="rahul@example.com" />
                         </div>
                         <div className="space-y-2">
                           <label className="text-xs font-bold text-stone-400 uppercase tracking-widest ml-1">Phone Number</label>
                           <input value={phone} onChange={e => setPhone(e.target.value)} className="input-field" placeholder="+91 90000 00000" />
                         </div>
                         <div className="space-y-2">
                           <label className="text-xs font-bold text-stone-400 uppercase tracking-widest ml-1">LinkedIn Profile</label>
                           <input value={linkedin} onChange={e => setLinkedin(e.target.value)} className="input-field" placeholder="linkedin.com/in/username" />
                         </div>
                         <div className="space-y-2">
                           <label className="text-xs font-bold text-stone-400 uppercase tracking-widest ml-1">GitHub Profile</label>
                           <input value={github} onChange={e => setGithub(e.target.value)} className="input-field" placeholder="github.com/username" />
                         </div>
                         <div className="col-span-2 space-y-2">
                           <label className="text-xs font-bold text-stone-400 uppercase tracking-widest ml-1">Resume / CV PDF Link (Google Drive / Dropbox)</label>
                           <input value={resumeUrl} onChange={e => setResumeUrl(e.target.value)} className="input-field" placeholder="https://drive.google.com/file/d/your-resume-id/view" />
                         </div>
                         <div className="col-span-2 space-y-2">
                           <label className="text-xs font-bold text-stone-400 uppercase tracking-widest ml-1">Key Skills</label>
                           <input value={skills} onChange={e => setSkills(e.target.value)} className="input-field" placeholder="e.g. Communication, MS Excel, Tally..." />
                         </div>
                         <div className="col-span-2 space-y-2">
                           <label className="text-xs font-bold text-stone-400 uppercase tracking-widest ml-1">Education</label>
                           <input value={education} onChange={e => setEducation(e.target.value)} className="input-field" placeholder="e.g. B.Com - Delhi University (2024)" />
                         </div>
                         <div className="col-span-2 space-y-2">
                           <label className="text-xs font-bold text-stone-400 uppercase tracking-widest ml-1">Languages</label>
                           <input value={languages} onChange={e => setLanguages(e.target.value)} className="input-field" placeholder="e.g. English, Hindi, Spanish" />
                         </div>
                         <div className="col-span-2 space-y-2">
                           <label className="text-xs font-bold text-stone-400 uppercase tracking-widest ml-1">Awards & Achievements</label>
                           <textarea value={achievements} onChange={e => setAchievements(e.target.value)} className="input-field min-h-[80px]" placeholder="e.g. Employee of the Month (2023)..." />
                         </div>
                         <div className="col-span-2 space-y-2">
                           <label className="text-xs font-bold text-stone-400 uppercase tracking-widest ml-1">Bio / Small Summary</label>
                           <textarea value={summary} onChange={e => setSummary(e.target.value)} className="input-field min-h-[100px]" placeholder="Tell companies what motivates you..." />
                         </div>
                       </div>
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div className="bg-white rounded-[2.5rem] p-10 md:p-12 shadow-sm border border-stone-100 space-y-10">
                    <div className="space-y-3">
                      <h2 className="text-2xl font-bold text-stone-900">Choose a look & feel</h2>
                      <p className="text-stone-400 font-medium">Select a color theme that fits your personality.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {THEMES.map(theme => (
                        <button key={theme.id} onClick={() => setSelectedTheme(theme.id)} className={`relative text-left p-6 rounded-[2rem] border-2 transition-all duration-300 ${selectedTheme === theme.id ? `${theme.border} bg-blue-50/20 ring-4 ring-blue-100` : 'border-stone-100 hover:border-stone-200 bg-white'}`}>
                          <div className={`h-32 rounded-2xl bg-gradient-to-br ${theme.gradient} mb-6 p-4 flex flex-col justify-between overflow-hidden shadow-inner`}>
                            <div className="w-8 h-1.5 rounded-full" style={{ background: theme.preview.accent }} />
                            <div className="space-y-1">
                              <div className="w-16 h-2 rounded-sm" style={{ background: theme.preview.text, opacity: 0.6 }} />
                              <div className="w-10 h-1.5 rounded-sm" style={{ background: theme.preview.accent }} />
                            </div>
                          </div>
                          <div className="flex justify-between items-center px-1">
                             <div>
                                <h3 className="text-base font-bold text-stone-800">{theme.name}</h3>
                                <p className="text-xs text-stone-400 font-medium">{theme.desc}</p>
                             </div>
                             {selectedTheme === theme.id && <div className="p-1.5 bg-blue-600 rounded-full text-white"><Check className="w-4 h-4" /></div>}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {step === 3 && (
                  <div className="space-y-8">
                    {/* Work Experience */}
                    <div className="bg-white rounded-[2.5rem] p-10 shadow-sm border border-stone-100 space-y-8">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Briefcase className="w-6 h-6 text-blue-600" />
                          <h3 className="text-2xl font-bold text-stone-900">Experience</h3>
                        </div>
                        <button onClick={addWork} className="p-3 bg-stone-50 rounded-2xl text-blue-600 hover:bg-stone-100 transition-all">
                          <Plus className="w-6 h-6" />
                        </button>
                      </div>
                      
                      <div className="space-y-6">
                        {workExp.map((w, i) => (
                          <div key={i} className="p-8 rounded-[2rem] border border-stone-100 bg-stone-50/50 space-y-6">
                            <div className="flex justify-between">
                              <label className="flex items-center gap-2 text-sm font-bold text-stone-800">
                                <input type="checkbox" checked={w.isInternship} onChange={e => updateWork(i, 'isInternship', e.target.checked)} className="w-4 h-4 accent-blue-600" />
                                This was an internship
                              </label>
                              <button onClick={() => removeWork(i)} className="text-rose-500 hover:text-rose-600"><Trash2 className="w-5 h-5" /></button>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                              <input value={w.title} onChange={e => updateWork(i, 'title', e.target.value)} className="input-field bg-white" placeholder="Role Title" />
                              <input value={w.company} onChange={e => updateWork(i, 'company', e.target.value)} className="input-field bg-white" placeholder="Company Name" />
                              <input value={w.startDate} onChange={e => updateWork(i, 'startDate', e.target.value)} className="input-field bg-white" placeholder="Start Date" />
                              <input value={w.endDate} onChange={e => updateWork(i, 'endDate', e.target.value)} className="input-field bg-white" placeholder="End Date (or 'Present')" />
                              <textarea value={w.points} onChange={e => updateWork(i, 'points', e.target.value)} className="col-span-2 input-field bg-white min-h-[80px]" placeholder="What did you do there?" />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Projects */}
                    <div className="bg-white rounded-[2.5rem] p-10 shadow-sm border border-stone-100 space-y-8">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <FolderKanban className="w-6 h-6 text-amber-500" />
                          <h3 className="text-2xl font-bold text-stone-900">Projects</h3>
                        </div>
                        <button onClick={addProject} className="p-3 bg-stone-50 rounded-2xl text-amber-600 hover:bg-stone-100 transition-all">
                          <Plus className="w-6 h-6" />
                        </button>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {projects.map((p, i) => (
                          <div key={i} className="p-6 rounded-[2rem] border border-stone-100 bg-stone-50/50 space-y-4">
                            <div className="flex justify-end"><button onClick={() => removeProject(i)} className="text-rose-500"><Trash2 className="w-4 h-4" /></button></div>
                            <input value={p.topic} onChange={e => updateProject(i, 'topic', e.target.value)} className="input-field bg-white" placeholder="Project Name" />
                            <input value={p.website} onChange={e => updateProject(i, 'website', e.target.value)} className="input-field bg-white" placeholder="Project Link (optional)" />
                            <input value={p.imageUrl || ''} onChange={e => updateProject(i, 'imageUrl', e.target.value)} className="input-field bg-white" placeholder="Project Image/GIF URL (optional)" />
                            <textarea value={p.points} onChange={e => updateProject(i, 'points', e.target.value)} className="input-field bg-white min-h-[60px]" placeholder="Description" />
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Certifications & Courses */}
                    <div className="bg-white rounded-[2.5rem] p-10 shadow-sm border border-stone-100 space-y-8">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Award className="w-6 h-6 text-indigo-500" />
                          <h3 className="text-2xl font-bold text-stone-900">Certifications & Courses</h3>
                        </div>
                        <button onClick={addCourse} className="p-3 bg-stone-50 rounded-2xl text-indigo-600 hover:bg-stone-100 transition-all">
                          <Plus className="w-6 h-6" />
                        </button>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {courses.map((c, i) => (
                          <div key={i} className="p-6 rounded-[2rem] border border-stone-100 bg-stone-50/50 space-y-4">
                            <div className="flex justify-end"><button onClick={() => removeCourse(i)} className="text-rose-500 hover:text-rose-600"><Trash2 className="w-4 h-4" /></button></div>
                            <input value={c.topic} onChange={e => updateCourse(i, 'topic', e.target.value)} className="input-field bg-white" placeholder="Course/Certification Name" />
                            <input value={c.link} onChange={e => updateCourse(i, 'link', e.target.value)} className="input-field bg-white" placeholder="Certificate Link URL" />
                            <textarea value={c.points} onChange={e => updateCourse(i, 'points', e.target.value)} className="input-field bg-white min-h-[60px]" placeholder="What did you learn?" />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {step === 4 && (
                  <div className="bg-white rounded-[2.5rem] p-12 shadow-sm border border-stone-100 text-center space-y-10">
                    <div className="w-24 h-24 bg-blue-50 text-blue-600 rounded-[2rem] flex items-center justify-center mx-auto shadow-inner">
                      <Sparkles className="w-10 h-10" />
                    </div>
                    
                    <div className="space-y-4">
                      <h2 className="text-3xl font-extrabold text-stone-900 tracking-tight">Ready to build?</h2>
                      <p className="text-stone-500 font-medium max-w-sm mx-auto">
                        Click the button below to generate your professional code. This will take about 20-30 seconds.
                      </p>
                    </div>

                    {isGenerating ? (
                      <div className="space-y-6">
                        <div className="w-full h-3 bg-stone-50 rounded-full overflow-hidden relative">
                          <motion.div initial={{ x: "-100%" }} animate={{ x: "0%" }} transition={{ duration: 15, ease: "linear" }} className="bg-blue-600 h-full w-full rounded-full" />
                        </div>
                        <p className="text-sm font-bold text-blue-600 animate-pulse">Designing your website now...</p>
                      </div>
                    ) : (
                      <div className="space-y-6">
                        <button onClick={generatePortfolio} className="btn-primary w-full !py-6 text-xl shadow-2xl flex items-center justify-center gap-3">
                           <Code2 className="w-6 h-6" /> Create My Portfolio
                        </button>
                        {genError && <p className="text-rose-500 font-bold">{genError}</p>}
                        <p className="text-xs text-stone-400 font-bold uppercase tracking-widest">Takes about 30 seconds</p>
                      </div>
                    )}
                  </div>
                )}

              </motion.div>
            </AnimatePresence>

            {/* Navigation Buttons */}
            {step < 4 && (
              <div className="flex justify-between items-center px-4">
                <button onClick={() => setStep(s => Math.max(1, s - 1))} disabled={step === 1} className="text-stone-400 font-bold hover:text-stone-900 disabled:opacity-0 flex items-center gap-2">
                  <ChevronLeft className="w-5 h-5" /> Back
                </button>
                <button onClick={() => setStep(s => Math.min(4, s + 1))} className="flex items-center gap-2 px-10 py-4 bg-white text-stone-800 font-bold border border-stone-100 rounded-2xl shadow-sm hover:shadow-md transition-all text-sm">
                  {step === 3 ? 'Review & Build' : 'Next Step'} <ChevronRight className="w-5 h-5 text-blue-600" />
                </button>
              </div>
            )}
          </div>

          {/* Right Column: Dynamic Real-time Preview */}
          {(() => {
            const style = previewStyles[selectedTheme] || previewStyles['minimal-dev'];
            return (
              <div className="lg:col-span-4 lg:sticky lg:top-32 hidden lg:block">
                <div className={`rounded-[2.5rem] ${style.cardBorder} ${style.containerBg} ${style.shadow} overflow-hidden min-h-[520px] flex flex-col transition-all duration-300 ${style.fontFamily}`}>
                   <div className={`p-5 border-b ${style.hrColor} flex items-center justify-between`}>
                      <span className={`text-[10px] font-bold uppercase tracking-widest ${style.brutalism ? 'text-black' : 'text-stone-400'}`}>Real-time Preview</span>
                      <div className="flex items-center gap-1.5">
                         <span className="text-[9px] font-extrabold uppercase tracking-wider bg-emerald-500/10 text-emerald-500 px-2 py-0.5 rounded-full border border-emerald-500/20">Live</span>
                         <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                      </div>
                   </div>
                   
                   <div className="flex-1 p-8 space-y-8 flex flex-col justify-between">
                      <div className={`space-y-6 p-6 rounded-[2rem] ${style.cardBg} ${style.brutalism ? 'border-2 border-black shadow-[4px_4px_0px_rgba(0,0,0,1)]' : 'border border-transparent'}`}>
                         <div className="flex items-start justify-between gap-4">
                            <div className="space-y-2">
                               <h3 className={`text-2xl font-extrabold tracking-tight ${style.titleColor} truncate max-w-[180px]`}>
                                  {fullName || "Your Name"}
                               </h3>
                               <div className={`text-[10px] font-extrabold uppercase tracking-widest rounded-md ${style.roleColor}`}>
                                  {targetRole || "Job Role"}
                               </div>
                            </div>
                            {profileImage ? (
                               <img src={profileImage} className={`w-14 h-14 rounded-2xl object-cover shrink-0 ${style.brutalism ? 'border-2 border-black shadow-[2px_2px_0px_rgba(0,0,0,1)]' : 'border border-white/20'}`} alt="Preview" />
                            ) : (
                               <div className={`w-14 h-14 rounded-2xl shrink-0 flex items-center justify-center ${style.brutalism ? 'border-2 border-black bg-stone-100' : 'bg-stone-500/10'}`}>
                                  <User className={`w-6 h-6 ${style.titleColor}`} />
                               </div>
                            )}
                         </div>

                         <div className={`h-px ${style.hrColor}`} />
                         
                         <p className={`text-[11px] font-medium leading-relaxed italic line-clamp-4 ${style.textColor}`}>
                            {summary || "A brief bio about who you are and your career goals..."}
                         </p>
                      </div>

                      <div className="space-y-6">
                         <div className="space-y-2">
                            <span className={`text-[9px] font-extrabold uppercase tracking-widest ${style.brutalism ? 'text-black' : 'text-stone-300'}`}>Skills</span>
                            <div className="flex flex-wrap gap-1.5">
                               {skills ? skills.split(',').slice(0, 5).map((s: any, i: number) => (
                                  <span key={i} className={`px-2.5 py-1 text-[9px] font-bold rounded-full transition-all ${style.badgeBg} ${style.badgeText}`}>
                                     {s.trim()}
                                  </span>
                               )) : [1, 2, 3].map(i => (
                                  <div key={i} className={`w-12 h-4 rounded-full animate-pulse ${style.brutalism ? 'bg-stone-200 border border-black' : 'bg-stone-500/10'}`} />
                               ))}
                            </div>
                         </div>

                         <div className="space-y-3 pt-4 border-t border-transparent">
                            <div className={`flex items-center gap-2 text-[10px] font-bold ${style.titleColor}`}>
                               <Linkedin className={`w-4 h-4 ${style.brutalism ? 'text-black' : 'text-blue-500'}`} />
                               <span className="opacity-70 truncate max-w-[180px]">{linkedin || 'linkedin.com/in/username'}</span>
                            </div>
                            <div className={`flex items-center gap-2 text-[10px] font-bold ${style.titleColor}`}>
                               <Github className={`w-4 h-4 ${style.brutalism ? 'text-black' : 'text-stone-400'}`} />
                               <span className="opacity-70 truncate max-w-[180px]">{github || 'github.com/username'}</span>
                            </div>
                            {resumeUrl && (
                                <div className={`pt-2 flex items-center gap-2 text-[10px] font-bold ${style.titleColor}`}>
                                   <Download className={`w-4 h-4 ${style.brutalism ? 'text-black' : 'text-emerald-500'}`} />
                                   <span className="opacity-90 underline truncate max-w-[180px]">CV/Resume Linked</span>
                                </div>
                             )}
                         </div>
                      </div>
                   </div>
                   
                   <div className={`p-4 ${style.brutalism ? 'bg-[#FFE500] border-t-2 border-black text-black font-bold' : 'bg-stone-50 text-stone-400'} text-center text-[9px] font-bold uppercase tracking-widest`}>
                      Theme: {selectedTheme}
                   </div>
                </div>
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
