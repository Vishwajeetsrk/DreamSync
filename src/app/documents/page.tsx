'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BookOpen,
  ExternalLink,
  Info,
  AlertTriangle,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Landmark,
  GraduationCap,
  ArrowRight,
  Star,
  MonitorPlay,
  Map,
  X,
  CheckCircle2,
  MessageCircle,
  Mail,
} from 'lucide-react';
import {
  OpenaiIcon,
  HuggingFaceIcon,
  Langchain,
  Python,
  Postgresql,
  Figma,
  TypescriptIcon,
  NextjsIcon,
  TailwindIcon,
  VercelIcon,
  DockerIcon,
  Kubernetes,
  TerraformIcon,
  MicrosoftAzure,
  GithubActions,
  PandasIcon,
  Numpy,
  TableauIcon,
  MysqlIcon,
  GoogleAiStudioIcon,
} from '@dev.icons/react';

type IconComp = React.ComponentType<{ size?: number; className?: string; alt?: string }>;

interface RoadmapPhase {
  phase: string;
  duration: string;
  focus: string;
  topics: string[];
  project: string;
}

interface SkillGuide {
  id: string;
  title: string;
  level: string;
  duration: string;
  salary: string;
  summary: string;
  badgeColor: string;
  heroIcon: IconComp;
  techStack: Array<{ label: string; Icon: IconComp }>;
  skills: string[];
  jobs: string;
  linkedinJobs: string;
  video: string;
  officialDoc: { label: string; url: string };
  phases: RoadmapPhase[];
}

const govDocs = [
  {
    title: 'PAN Card',
    desc: 'A matching identity is needed for salary, bank accounts, and professional tax compliance in India.',
    link: 'https://www.protean-tinpan.com/',
    time: '15–20 days',
    fee: '₹107 (approx)',
    required: ['Aadhaar Card', 'Date of Birth Proof', 'Passport Size Photos'],
    type: 'government',
    steps: [
      'Visit Protean (NSDL) portal: protean-tinpan.com',
      "Select 'New PAN – Indian Citizen (Form 49A)'",
      'Upload scanned photo, signature, and Aadhaar',
      'Pay ₹107 online via net banking / UPI',
      'Track with 15-digit Acknowledgment Number',
      'E-PAN delivered in 2–3 days via email',
    ],
    tips: 'Ensure your name spelling matches exactly across Aadhaar and Class 10th marksheet.',
  },
  {
    title: 'Aadhaar Update',
    desc: 'Ensure your mobile number is linked for seamless multi-step online OTP verification.',
    link: 'https://myaadhaar.uidai.gov.in/',
    time: '5–15 days',
    fee: '₹50 (demographic)',
    required: ['Proof of Identity', 'Proof of Address'],
    type: 'government',
    steps: [
      'Log in at myaadhaar.uidai.gov.in with OTP',
      "Click 'Update Demographics' for address/name updates",
      'To link or change mobile: visit an Enrolment Centre in person',
      'Upload supporting documents (POI / POA)',
      'Pay ₹50 fee and track via URN number',
    ],
    tips: 'Mobile linking requires physical biometrics at a center. Carry original documents for verification.',
  },
  {
    title: 'UAN / EPF Number',
    desc: 'Your Employee Provident Fund (EPF) is your primary career savings protocol.',
    link: 'https://unifiedportal-mem.epfindia.gov.in/memberinterface/',
    time: 'Instant (Digital)',
    fee: 'Free',
    required: ['Aadhaar', 'PAN', 'Bank Account Details'],
    type: 'career',
    steps: [
      'Employer generates UAN upon first salary deposit',
      'Receive UAN via SMS on your linked mobile number',
      'Activate at unifiedportal-mem.epfindia.gov.in',
      "Link PAN and bank account under 'KYC' section",
    ],
    tips: 'Always verify your passbook monthly to ensure employer contributions are deposited.',
  },
  {
    title: 'Passport',
    desc: 'The gold standard of identity and essential for global career growth opportunities.',
    link: 'https://www.passportindia.gov.in/',
    time: '30–45 days (Normal)',
    fee: '₹1,500 (36 pages)',
    required: ['Aadhaar', '10th Marksheet', 'Birth Certificate'],
    type: 'government',
    steps: [
      'Register at passportindia.gov.in',
      "Choose 'Fresh Passport' and fill the online form",
      'Pay fee and book appointment at nearest PSK',
      'Visit PSK with originals + self-attested photocopies',
      'Police verification occurs post-submission',
    ],
    tips: "Book 'Tatkal' if you need a passport within 14 days for urgent joining/travel.",
  },
  {
    title: 'Savings Account',
    desc: 'Zero-balance bank account for salary, scholarships, and UPI financial independence.',
    link: 'https://www.pmjdy.gov.in/',
    time: 'Instant (e-KYC)',
    fee: 'Free (Zero-Balance)',
    required: ['Aadhaar', 'PAN', 'Mobile Number'],
    type: 'career',
    steps: [
      'Check PMJDY zero-balance options at pmjdy.gov.in or visit SBI/Kotak 811/BoB',
      'Submit Aadhaar number for OTP-based e-KYC',
      'Complete video-KYC if prompted by the bank',
      'Account is activated within 24–48 hours with RuPay & UPI support',
    ],
    tips: 'Ensure your name matches your PAN exactly to avoid bank verification failures.',
  },
  {
    title: 'Tax Filing (ITR)',
    desc: 'ITR filing builds your legal financial record for future loans, scholarships, and visas.',
    link: 'https://www.incometax.gov.in/iec/foportal/',
    time: 'Deadline: July 31st',
    fee: 'Free (Self-Filing)',
    required: ['Form 16 from HR', 'PAN', 'Bank Details'],
    type: 'career',
    steps: [
      'Collect Form 16 from HR/Finance by June 15',
      'Log in at incometax.gov.in with PAN',
      'Select ITR-1 (for most salaried employees)',
      'Import pre-filled data and e-verify with Aadhaar OTP',
    ],
    tips: 'Even if your income is below the tax limit, filing ITR is helpful for clean financial history.',
  },
  {
    title: 'DigiLocker (Digital Wallet)',
    desc: 'Official Government of India cloud wallet to store verified marksheets, Aadhaar, PAN, and licenses.',
    link: 'https://www.digilocker.gov.in/',
    time: 'Instant',
    fee: 'Free',
    required: ['Aadhaar-linked Mobile Number'],
    type: 'government',
    steps: [
      'Sign up at digilocker.gov.in or install the official DigiLocker app',
      'Verify identity via Aadhaar OTP',
      'Pull CBSE/State marksheets, PAN, Driving License, and ABC ID directly',
      'Share legally valid digital copies directly during job onboarding',
    ],
    tips: 'Documents fetched from official issuers inside DigiLocker are legally valid under IT Act rules.',
  },
  {
    title: 'APAAR / ABC ID (Students)',
    desc: 'One Nation, One Student ID for storing academic credits, diplomas, and college transfers.',
    link: 'https://www.abc.gov.in/',
    time: 'Instant',
    fee: 'Free',
    required: ['Aadhaar', 'DigiLocker Account', 'College Roll/Details'],
    type: 'career',
    steps: [
      'Visit abc.gov.in and click My Account → Student',
      'Log in using your DigiLocker credentials',
      'Select your university or institution',
      'Download and save your 12-digit APAAR/ABC ID',
    ],
    tips: 'Keep your ABC ID handy for 2026–2027 university admissions, internships, and NEP credit transfers.',
  },
];

const skillGuides: SkillGuide[] = [
  {
    id: 'genai',
    title: 'Generative AI',
    level: '2026–2027 Core Demand',
    duration: '2–3 months',
    salary: '₹8L – ₹25L (FY)',
    summary: 'Master prompt engineering, LLM APIs, RAG pipelines, embeddings, and production AI apps.',
    badgeColor: 'bg-blue-50 text-blue-700 border-blue-100',
    heroIcon: OpenaiIcon,
    techStack: [
      { label: 'OpenAI', Icon: OpenaiIcon },
      { label: 'Gemini', Icon: GoogleAiStudioIcon },
      { label: 'Hugging Face', Icon: HuggingFaceIcon },
      { label: 'Python', Icon: Python },
    ],
    skills: ['Prompt Engineering', 'Fine-tuning LLMs', 'RAG Systems', 'Vector DBs'],
    jobs: 'https://www.naukri.com/generative-ai-jobs',
    linkedinJobs: 'https://www.linkedin.com/jobs/search/?keywords=Generative%20AI&location=India',
    video: 'https://www.youtube.com/results?search_query=generative+ai+full+course',
    officialDoc: { label: 'OpenAI API Docs', url: 'https://platform.openai.com/docs' },
    phases: [
      { phase: 'Phase 1: LLM Foundations', duration: 'Weeks 1–2', focus: 'How LLMs work & structured prompting', topics: ['Tokens, temperature & context windows', 'Zero-shot, few-shot & JSON prompting', 'Python API calls'], project: 'Build a CLI study-note summarizer' },
      { phase: 'Phase 2: RAG & Embeddings', duration: 'Weeks 3–6', focus: 'Grounding AI with real documents', topics: ['Chunking & vector embeddings', 'Similarity search & Vector DBs', 'Evaluating hallucinations'], project: 'Build a PDF Q&A Career Assistant' },
      { phase: 'Phase 3: Fine-Tuning & Eval', duration: 'Weeks 7–10', focus: 'Model quality, cost & safety', topics: ['LoRA/PEFT basics', 'Latency & token-cost routing', 'Prompt-injection defense'], project: 'Deploy a live multi-provider AI web app' },
      { phase: 'Phase 4: Job Readiness', duration: 'Weeks 11–12', focus: 'Portfolio & interviews', topics: ['Case study READMEs', 'ATS keyword alignment', 'Mock system-design Q&A'], project: 'Publish 2 live demos on GitHub & LinkedIn' },
    ],
  },
  {
    id: 'agentic',
    title: 'Agentic AI Developer',
    level: 'Cutting Edge',
    duration: '3–4 months',
    salary: '₹12L – ₹35L+',
    summary: 'Design autonomous multi-agent workflows with tool calling, memory, guardrails, and LangGraph.',
    badgeColor: 'bg-violet-50 text-violet-700 border-violet-100',
    heroIcon: Langchain,
    techStack: [
      { label: 'LangChain', Icon: Langchain },
      { label: 'Python', Icon: Python },
      { label: 'OpenAI', Icon: OpenaiIcon },
      { label: 'PostgreSQL', Icon: Postgresql },
    ],
    skills: ['LangGraph', 'Multi-Agent Systems', 'Stateful Agents', 'AI Orchestration'],
    jobs: 'https://www.naukri.com/ai-agent-jobs',
    linkedinJobs: 'https://www.linkedin.com/jobs/search/?keywords=AI%20Agent%20Developer&location=India',
    video: 'https://www.youtube.com/results?search_query=ai+agents+langchain+course',
    officialDoc: { label: 'LangChain Docs', url: 'https://python.langchain.com/docs/introduction/' },
    phases: [
      { phase: 'Phase 1: Tool Calling Basics', duration: 'Weeks 1–3', focus: 'Connecting LLMs to real functions', topics: ['Schema-validated tool calling', 'Structured outputs with Zod/Pydantic', 'Retry & error handling'], project: 'Research agent with live web search' },
      { phase: 'Phase 2: Stateful Graphs', duration: 'Weeks 4–7', focus: 'LangGraph & memory persistence', topics: ['Nodes, edges & conditional routing', 'Short & long-term memory stores', 'Human-in-the-loop approvals'], project: 'Multi-step job application coach agent' },
      { phase: 'Phase 3: Multi-Agent Ops', duration: 'Weeks 8–12', focus: 'Safety, tracing & guardrails', topics: ['Sandboxed actions & permissions', 'Observability & token budgets', 'Evaluation suites'], project: 'Production multi-agent SaaS prototype' },
      { phase: 'Phase 4: Hiring Prep', duration: 'Weeks 13–16', focus: 'Architecture storytelling', topics: ['Demo videos & architecture diagrams', 'Open-source contributions', 'Targeted AI startup outreach'], project: 'Portfolio + technical blog post' },
    ],
  },
  {
    id: 'uiux',
    title: 'Product Design (UI/UX)',
    level: 'Creative Focus',
    duration: '3–4 months',
    salary: '₹4L – ₹20L',
    summary: 'Craft accessible, mobile-first digital products using Figma, user research, and design systems.',
    badgeColor: 'bg-pink-50 text-pink-700 border-pink-100',
    heroIcon: Figma,
    techStack: [
      { label: 'Figma', Icon: Figma },
      { label: 'Tailwind', Icon: TailwindIcon },
    ],
    skills: ['Figma Mastery', 'User Research', 'Design Systems', 'Prototyping'],
    jobs: 'https://www.naukri.com/ux-designer-jobs',
    linkedinJobs: 'https://www.linkedin.com/jobs/search/?keywords=UI%20UX%20Designer&location=India',
    video: 'https://www.youtube.com/results?search_query=ui+ux+design+full+course',
    officialDoc: { label: 'Figma Learn', url: 'https://help.figma.com/hc/en-us' },
    phases: [
      { phase: 'Phase 1: UX Fundamentals', duration: 'Weeks 1–3', focus: 'User empathy & problem framing', topics: ['User interviews & personas', 'Information architecture', 'Wireframing low-fidelity flows'], project: 'Redesign 1 mobile app flow end-to-end' },
      { phase: 'Phase 2: Figma Mastery', duration: 'Weeks 4–7', focus: 'Auto-layout, components & tokens', topics: ['Variables & design tokens', 'Typography & WCAG contrast', 'Responsive breakpoints'], project: 'Build a reusable 20-component design kit' },
      { phase: 'Phase 3: Prototyping & Testing', duration: 'Weeks 8–12', focus: 'Interactive prototypes & feedback', topics: ['Smart Animate micro-interactions', 'Usability testing with 5 users', 'Iterating on real feedback'], project: 'Complete SaaS or career app case study' },
      { phase: 'Phase 4: Design Portfolio', duration: 'Weeks 13–16', focus: 'Storytelling for recruiters', topics: ['Before/after rationale', 'Handoff specs for engineers', 'LinkedIn & Behance showcase'], project: 'Launch 3 polished UX case studies' },
    ],
  },
  {
    id: 'fullstack',
    title: 'Full-Stack Web (Next.js)',
    level: 'High Employment',
    duration: '4–6 months',
    salary: '₹3L – ₹15L',
    summary: 'Build fast, SEO-ready full-stack web apps with TypeScript, Next.js 16, Tailwind CSS, and SQL.',
    badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    heroIcon: NextjsIcon,
    techStack: [
      { label: 'Next.js', Icon: NextjsIcon },
      { label: 'TypeScript', Icon: TypescriptIcon },
      { label: 'Tailwind', Icon: TailwindIcon },
      { label: 'Vercel', Icon: VercelIcon },
      { label: 'PostgreSQL', Icon: Postgresql },
    ],
    skills: ['TypeScript', 'Next.js 16', 'Server Components', 'Tailwind CSS'],
    jobs: 'https://www.naukri.com/frontend-developer-jobs',
    linkedinJobs: 'https://www.linkedin.com/jobs/search/?keywords=Next.js%20Developer&location=India',
    video: 'https://www.youtube.com/results?search_query=nextjs+full+tutorial',
    officialDoc: { label: 'Next.js Docs', url: 'https://nextjs.org/docs' },
    phases: [
      { phase: 'Phase 1: Web & TypeScript', duration: 'Months 1–2', focus: 'Strong JS/TS & responsive CSS', topics: ['Semantic HTML & accessibility', 'Tailwind v4 layout systems', 'TypeScript types & async fetch'], project: 'Responsive portfolio website' },
      { phase: 'Phase 2: React & Next.js 16', duration: 'Months 3–4', focus: 'App Router & Server Components', topics: ['App Router, SSR & streaming', 'API routes & Zod validation', 'Auth & session security'], project: 'Full-stack task/job tracker app' },
      { phase: 'Phase 3: DB & Deployment', duration: 'Month 5', focus: 'PostgreSQL/Supabase & Vercel', topics: ['Schema design & RLS policies', 'Caching & performance audits', 'CI/CD preview deployments'], project: 'Launch live SaaS MVP on Vercel' },
      { phase: 'Phase 4: Job Readiness', duration: 'Month 6', focus: 'DSA basics & system interviews', topics: ['GitHub README polish', 'REST & React interview Qs', 'Daily targeted applications'], project: 'ATS-verified resume + 3 live URLs' },
    ],
  },
  {
    id: 'cloud',
    title: 'Cloud & DevSecOps',
    level: 'Systems Infrastructure',
    duration: '6–8 months',
    salary: '₹6L – ₹22L',
    summary: 'Automate deployments, containers, Kubernetes clusters, Terraform IaC, and cloud security.',
    badgeColor: 'bg-rose-50 text-rose-700 border-rose-100',
    heroIcon: DockerIcon,
    techStack: [
      { label: 'Docker', Icon: DockerIcon },
      { label: 'Kubernetes', Icon: Kubernetes },
      { label: 'Terraform', Icon: TerraformIcon },
      { label: 'Azure', Icon: MicrosoftAzure },
      { label: 'GitHub Actions', Icon: GithubActions },
    ],
    skills: ['AWS / Azure', 'Docker & K8s', 'CI/CD Pipelines', 'Terraform'],
    jobs: 'https://www.naukri.com/devops-jobs',
    linkedinJobs: 'https://www.linkedin.com/jobs/search/?keywords=DevOps%20Engineer&location=India',
    video: 'https://www.youtube.com/results?search_query=devops+roadmap+full+course',
    officialDoc: { label: 'Kubernetes Docs', url: 'https://kubernetes.io/docs/home/' },
    phases: [
      { phase: 'Phase 1: Linux & Networking', duration: 'Months 1–2', focus: 'CLI, bash & HTTP/DNS basics', topics: ['Linux permissions & systemd', 'SSH, DNS, TLS & firewalls', 'Git branching workflows'], project: 'Automate server backup script' },
      { phase: 'Phase 2: Docker & CI/CD', duration: 'Months 3–4', focus: 'Containers & automated pipelines', topics: ['Multi-stage Dockerfiles', 'GitHub Actions build/test/deploy', 'Secret scanning & SAST'], project: 'Containerize & auto-deploy a web API' },
      { phase: 'Phase 3: K8s & Terraform', duration: 'Months 5–6', focus: 'Orchestration & IaC', topics: ['Deployments, Services & Ingress', 'Terraform modules & remote state', 'IAM least-privilege security'], project: 'Provision cloud cluster with Terraform' },
      { phase: 'Phase 4: Monitoring & Certs', duration: 'Months 7–8', focus: 'SRE reliability & interviews', topics: ['Prometheus/Grafana alerts', 'Incident post-mortems', 'AWS/Azure Associate prep'], project: 'Documented production-style repo' },
    ],
  },
  {
    id: 'data',
    title: 'Data Intelligence',
    level: 'Enterprise Strategy',
    duration: '5–7 months',
    salary: '₹5L – ₹18L',
    summary: 'Turn raw business data into clear dashboards, SQL insights, and predictive Python models.',
    badgeColor: 'bg-amber-50 text-amber-700 border-amber-100',
    heroIcon: Python,
    techStack: [
      { label: 'Python', Icon: Python },
      { label: 'Pandas', Icon: PandasIcon },
      { label: 'NumPy', Icon: Numpy },
      { label: 'MySQL', Icon: MysqlIcon },
      { label: 'Tableau', Icon: TableauIcon },
    ],
    skills: ['Python', 'Pandas', 'SQL', 'PowerBI / Tableau'],
    jobs: 'https://www.naukri.com/data-science-jobs',
    linkedinJobs: 'https://www.linkedin.com/jobs/search/?keywords=Data%20Analyst%20India&location=India',
    video: 'https://www.youtube.com/results?search_query=data+science+full+course+python',
    officialDoc: { label: 'Pandas Docs', url: 'https://pandas.pydata.org/docs/' },
    phases: [
      { phase: 'Phase 1: SQL & Spreadsheets', duration: 'Months 1–2', focus: 'Querying & cleaning real data', topics: ['Joins, CTEs & window functions', 'Pivot tables & Excel formulas', 'Data quality checks'], project: 'Analyze Indian e-commerce sales CSV' },
      { phase: 'Phase 2: Python & Pandas', duration: 'Months 3–4', focus: 'Exploratory Data Analysis', topics: ['Pandas DataFrames & NumPy', 'Handling missing values/outliers', 'Statistical thinking basics'], project: 'End-to-end EDA notebook on GitHub' },
      { phase: 'Phase 3: BI Dashboards', duration: 'Months 5–6', focus: 'Storytelling with visuals', topics: ['Tableau / Power BI dashboards', 'KPI definitions & funnel metrics', 'Executive summaries'], project: 'Interactive hiring/salary dashboard' },
      { phase: 'Phase 4: Job Readiness', duration: 'Month 7', focus: 'Case studies & SQL tests', topics: ['Live SQL interview drills', 'Business case presentations', 'LinkedIn portfolio posts'], project: '3 business case studies published' },
    ],
  },
];

function DocCard({ doc, i }: { doc: (typeof govDocs)[0]; i: number }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: i * 0.04 }}
      className="bg-white rounded-[2rem] border border-stone-100 shadow-sm hover:shadow-md flex flex-col group overflow-hidden transition-shadow"
    >
      <div className="p-6 sm:p-8 space-y-5 flex-1">
        <div className="flex justify-between items-start gap-3">
          <h3 className="text-xl sm:text-2xl font-extrabold text-stone-900 tracking-tight group-hover:text-blue-600 transition-colors">
            {doc.title}
          </h3>
          <span
            className={`px-3 py-1 rounded-full text-[9px] font-bold uppercase tracking-widest shrink-0 ${
              doc.type === 'government' ? 'bg-blue-50 text-blue-600' : 'bg-emerald-50 text-emerald-600'
            }`}
          >
            {doc.type}
          </span>
        </div>
        <p className="text-sm text-stone-500 font-medium leading-relaxed">{doc.desc}</p>

        <div className="grid grid-cols-2 gap-3">
          <div className="p-3.5 bg-stone-50 rounded-2xl">
            <p className="text-[9px] font-bold text-stone-400 uppercase tracking-widest mb-1">Timeframe</p>
            <p className="text-xs sm:text-sm font-bold text-stone-700">{doc.time}</p>
          </div>
          <div className="p-3.5 bg-stone-50 rounded-2xl">
            <p className="text-[9px] font-bold text-stone-400 uppercase tracking-widest mb-1">Standard Fee</p>
            <p className="text-xs sm:text-sm font-bold text-stone-700">{doc.fee}</p>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Mandatory Docs:</p>
          <div className="flex flex-wrap gap-1.5">
            {doc.required.map((req) => (
              <span key={req} className="px-2.5 py-1 bg-stone-50 border border-stone-100 rounded-lg text-[11px] font-bold text-stone-600">
                {req}
              </span>
            ))}
          </div>
        </div>

        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="pt-5 space-y-5 border-t border-stone-100 mt-4">
                <div className="space-y-3">
                  <p className="text-[10px] font-bold text-blue-600 uppercase tracking-[0.2em] flex items-center gap-1.5">
                    <ChevronRight className="w-3.5 h-3.5" /> Step-by-Step Pathway
                  </p>
                  <div className="space-y-2.5">
                    {doc.steps.map((step, idx) => (
                      <div key={idx} className="flex gap-3 items-start">
                        <div className="w-6 h-6 rounded-lg bg-blue-50 text-blue-600 text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                          {idx + 1}
                        </div>
                        <p className="text-xs sm:text-sm font-medium text-stone-600 leading-relaxed">{step}</p>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100 flex gap-3">
                  <Info className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <p className="text-xs font-semibold text-amber-900 leading-relaxed">
                    <span className="uppercase text-[10px] tracking-widest block mb-0.5 font-extrabold">Tip:</span> {doc.tips}
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="border-t border-stone-100 grid grid-cols-2 p-3 gap-2 bg-stone-50/50">
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          className={`py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all ${
            expanded ? 'bg-stone-900 text-white' : 'bg-white text-stone-600 border border-stone-200 hover:text-stone-900'
          }`}
        >
          {expanded ? <><ChevronUp className="w-4 h-4" /> Close Steps</> : <><ChevronDown className="w-4 h-4" /> View How-To</>}
        </button>
        <a
          href={doc.link}
          target="_blank"
          rel="noopener noreferrer"
          className="py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all"
        >
          Direct Portal <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    </motion.div>
  );
}

function SkillCard({
  guide,
  i,
  onOpenRoadmap,
}: {
  guide: SkillGuide;
  i: number;
  onOpenRoadmap: (g: SkillGuide) => void;
}) {
  const HeroIcon = guide.heroIcon;
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: i * 0.04 }}
      className="bg-white rounded-[2rem] border border-stone-100 shadow-sm hover:shadow-md hover:border-blue-200 p-6 sm:p-7 space-y-5 flex flex-col group transition-all"
    >
      {/* Header with REAL Brand Icon */}
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 rounded-2xl bg-stone-50 border border-stone-100 flex items-center justify-center shrink-0 p-2">
          <HeroIcon size={30} alt={guide.title} />
        </div>
        <div className="space-y-1 min-w-0">
          <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${guide.badgeColor}`}>
            {guide.level}
          </span>
          <h3 className="text-lg sm:text-xl font-extrabold text-stone-900 tracking-tight leading-tight">
            {guide.title}
          </h3>
        </div>
      </div>

      <p className="text-xs text-stone-500 leading-relaxed">{guide.summary}</p>

      {/* Real Tech Stack Logos Row */}
      <div className="flex flex-wrap items-center gap-2">
        {guide.techStack.map(({ label, Icon }) => (
          <span
            key={label}
            title={label}
            className="inline-flex items-center gap-1.5 rounded-xl bg-stone-50 border border-stone-100 px-2.5 py-1.5 text-[11px] font-bold text-stone-700"
          >
            <Icon size={16} alt={`${label} logo`} />
            {label}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="p-3 bg-stone-50 rounded-xl">
          <p className="text-[9px] font-bold text-stone-400 uppercase tracking-widest mb-0.5">Timeline</p>
          <p className="text-xs font-extrabold text-stone-800">{guide.duration}</p>
        </div>
        <div className="p-3 bg-emerald-50 rounded-xl">
          <p className="text-[9px] font-bold text-emerald-600 uppercase tracking-widest mb-0.5">India Salary</p>
          <p className="text-xs font-extrabold text-emerald-700">{guide.salary}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {guide.skills.map((s) => (
          <span key={s} className="px-2.5 py-1 bg-white border border-stone-200 rounded-lg text-[10px] font-bold text-stone-500">
            {s}
          </span>
        ))}
      </div>

      <div className="mt-auto pt-4 border-t border-stone-100 space-y-2">
        <button
          type="button"
          onClick={() => onOpenRoadmap(guide)}
          className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition"
        >
          <Map className="w-4 h-4" /> View Full 4-Phase Roadmap
        </button>
        <div className="grid grid-cols-2 gap-2">
          <a
            href={guide.jobs}
            target="_blank"
            rel="noopener noreferrer"
            className="py-2.5 bg-stone-900 text-white rounded-xl text-[11px] font-bold text-center hover:bg-stone-800 transition flex items-center justify-center gap-1.5"
          >
            Find Jobs <ArrowRight className="w-3.5 h-3.5" />
          </a>
          <a
            href={guide.video}
            target="_blank"
            rel="noopener noreferrer"
            className="py-2.5 bg-white border border-stone-200 text-stone-800 rounded-xl text-[11px] font-bold text-center hover:bg-stone-50 transition flex items-center justify-center gap-1.5"
          >
            Watch Guide <MonitorPlay className="w-3.5 h-3.5 text-rose-500" />
          </a>
        </div>
      </div>
    </motion.div>
  );
}

export default function Documents() {
  const [tab, setTab] = useState<'skills' | 'docs'>('skills');
  const [activeRoadmap, setActiveRoadmap] = useState<SkillGuide | null>(null);

  return (
    <div className="min-h-screen bg-stone-50/50 pt-24 sm:pt-32 pb-24 px-3 sm:px-6">
      <div className="max-w-7xl mx-auto space-y-12">
        {/* Header */}
        <header className="space-y-5 max-w-3xl">
          <div className="inline-flex items-center gap-2.5 rounded-full bg-blue-50 border border-blue-100 px-4 py-1.5">
            <BookOpen className="w-4 h-4 text-blue-600" />
            <span className="text-xs font-bold text-blue-700">2026–2027 Career Roadmaps &amp; Govt Docs</span>
          </div>
          <h1 className="text-3xl sm:text-5xl md:text-6xl font-extrabold text-stone-900 tracking-tight leading-tight">
            Roadmaps &amp; <span className="text-blue-600">Official Guides</span>
          </h1>
          <p className="text-base sm:text-lg text-stone-500 font-medium leading-relaxed">
            Real tech-stack roadmaps with live job portals, official docs, and verified Indian government document checklists.
          </p>
        </header>

        {/* Tab Control */}
        <div className="flex flex-wrap bg-white p-1.5 border border-stone-200 rounded-2xl shadow-xs w-fit gap-1">
          <button
            type="button"
            onClick={() => setTab('skills')}
            className={`px-5 py-3 rounded-xl font-bold text-xs transition-all flex items-center gap-2 ${
              tab === 'skills' ? 'bg-blue-600 text-white shadow-sm' : 'text-stone-500 hover:bg-stone-50'
            }`}
          >
            <GraduationCap className="w-4 h-4" /> Career Skill Roadmaps
          </button>
          <button
            type="button"
            onClick={() => setTab('docs')}
            className={`px-5 py-3 rounded-xl font-bold text-xs transition-all flex items-center gap-2 ${
              tab === 'docs' ? 'bg-blue-600 text-white shadow-sm' : 'text-stone-500 hover:bg-stone-50'
            }`}
          >
            <Landmark className="w-4 h-4" /> Government Document Path
          </button>
        </div>

        <AnimatePresence mode="wait">
          {tab === 'skills' ? (
            <motion.div
              key="skills"
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              className="space-y-8"
            >
              <div className="bg-blue-50 border border-blue-100 p-6 sm:p-7 rounded-3xl flex flex-col md:flex-row items-start md:items-center gap-5">
                <div className="p-4 bg-white rounded-2xl text-blue-600 shadow-xs shrink-0">
                  <Star className="w-7 h-7 fill-current" />
                </div>
                <div className="space-y-1 flex-1">
                  <h2 className="text-xl font-extrabold text-stone-900">India-Focused 2026–2027 Growth Roadmaps</h2>
                  <p className="text-sm text-stone-600">
                    Every track shows real brand/tech-stack icons, 4-phase learning milestones, FY 2026–2027 India salary ranges, and direct links to Naukri, LinkedIn, official docs, and free courses.
                  </p>
                </div>
                <Link href="/roadmap" className="btn-primary !px-5 !py-2.5 text-xs shrink-0">
                  Custom AI Roadmap <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {skillGuides.map((guide, i) => (
                  <SkillCard key={guide.id} guide={guide} i={i} onOpenRoadmap={setActiveRoadmap} />
                ))}
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="docs"
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 8 }}
              className="space-y-8"
            >
              <div className="bg-amber-50 border border-amber-100 p-6 sm:p-7 rounded-3xl flex flex-col md:flex-row items-start md:items-center gap-5">
                <div className="p-4 bg-white rounded-2xl text-amber-500 shadow-xs shrink-0">
                  <AlertTriangle className="w-7 h-7" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-xl font-extrabold text-stone-900">Critical Identity Checklist</h2>
                  <p className="text-sm text-stone-600">
                    Crucial: Your name, DOB, and guardian name must match{' '}
                    <strong className="text-stone-900 underline decoration-amber-300 decoration-2">exactly</strong> across PAN, Aadhaar, Bank, and Marksheets to prevent verification delays.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {govDocs.map((doc, i) => (
                  <DocCard key={doc.title} doc={doc} i={i} />
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Contact Us Help Banner */}
        <section className="rounded-3xl bg-stone-900 text-white p-7 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <p className="text-xs font-bold uppercase tracking-widest text-blue-300">Need Personal Help?</p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white">Stuck with a document or career choice?</h2>
            <p className="text-sm text-stone-300">
              Our mentors can help verify your checklist, guide you on official portals, or answer roadmap questions — completely free.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link href="/contact" className="inline-flex items-center gap-2 rounded-full bg-white text-stone-900 px-6 py-3 text-xs font-bold hover:bg-blue-50 transition">
              <Mail className="w-4 h-4" /> Contact Us
            </Link>
            <a
              href="https://whatsapp.com/channel/0029VaFRiHbKrWR0L22onC0f"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-emerald-600 text-white px-6 py-3 text-xs font-bold hover:bg-emerald-700 transition"
            >
              <MessageCircle className="w-4 h-4" /> WhatsApp Channel
            </a>
          </div>
        </section>
      </div>

      {/* Full Interactive 4-Phase Roadmap Modal */}
      <AnimatePresence>
        {activeRoadmap && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveRoadmap(null)}
            className="fixed inset-0 z-[10050] bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white border border-stone-200 shadow-2xl p-6 sm:p-8 space-y-6"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-2xl bg-stone-50 border border-stone-100 flex items-center justify-center p-2">
                    <activeRoadmap.heroIcon size={30} alt={activeRoadmap.title} />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-blue-600">{activeRoadmap.level}</p>
                    <h3 className="text-xl sm:text-2xl font-extrabold text-stone-900">{activeRoadmap.title}</h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveRoadmap(null)}
                  aria-label="Close roadmap"
                  className="p-2 rounded-xl text-stone-400 hover:bg-stone-100 hover:text-stone-700"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {activeRoadmap.techStack.map(({ label, Icon }) => (
                  <span key={label} className="inline-flex items-center gap-1.5 rounded-xl bg-stone-50 border border-stone-200 px-3 py-1.5 text-xs font-bold text-stone-700">
                    <Icon size={16} alt={`${label} logo`} /> {label}
                  </span>
                ))}
              </div>

              <div className="space-y-3">
                {activeRoadmap.phases.map((p, idx) => (
                  <div key={p.phase} className="rounded-2xl border border-stone-200 bg-stone-50/50 p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-extrabold text-stone-900 flex items-center gap-2">
                        <span className="h-6 w-6 rounded-lg bg-blue-600 text-white text-xs flex items-center justify-center">{idx + 1}</span>
                        {p.phase}
                      </p>
                      <span className="rounded-full bg-blue-50 text-blue-700 px-2.5 py-0.5 text-[10px] font-bold">{p.duration}</span>
                    </div>
                    <p className="text-xs font-semibold text-stone-600">{p.focus}</p>
                    <ul className="space-y-1">
                      {p.topics.map((t) => (
                        <li key={t} className="text-xs text-stone-600 flex items-start gap-2">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{t}</span>
                        </li>
                      ))}
                    </ul>
                    <p className="text-[11px] font-bold text-blue-700 pt-1">Project: {p.project}</p>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-2 pt-2 border-t border-stone-100">
                <a href={activeRoadmap.officialDoc.url} target="_blank" rel="noopener noreferrer" className="btn-outline !px-4 !py-2 text-xs">
                  {activeRoadmap.officialDoc.label} <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <a href={activeRoadmap.linkedinJobs} target="_blank" rel="noopener noreferrer" className="btn-outline !px-4 !py-2 text-xs">
                  LinkedIn Jobs <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <a href={activeRoadmap.jobs} target="_blank" rel="noopener noreferrer" className="btn-primary !px-4 !py-2 text-xs">
                  Naukri Jobs <ArrowRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
