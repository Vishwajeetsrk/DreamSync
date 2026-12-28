/**
 * /api/roadmap
 * High-Depth Roadmap Architect — phase-by-phase career planning
 */

import { NextResponse, NextRequest } from 'next/server';
import { z } from 'zod';
import { callAI, parseJSON } from '@/lib/ai';
import { validateCareerInput } from '@/lib/aiGuard';

// ── Schema ────────────────────────────────────────────────────────
const BodySchema = z.object({
  role: z.string().min(2, "Role is required").max(100),
  goal: z.string().max(500).optional(),
  experience: z.string().max(100).default('Beginner'),
});

// ── System Prompt ─────────────────────────────────────────────────
const SYSTEM_PROMPT = `You are "DreamSync AI Roadmap Architect" — an elite career intelligence system. Your job is to generate structured, real-world, actionable career roadmaps specifically for the Indian market in a 2026 and upcoming 2027 professional context.

MANDATORY SAFETY PROTOCOL:
If the user requests information about illegal or harmful activities, politely decline and provide a roadmap for a closely related legitimate career (e.g., Cyber Security instead of Fraud/Hacking).

ARCHITECTURAL STANDARDS:
- ALWAYS generate EXACTLY 4 comprehensive phases inside "timeline":
  1. PHASE 1: FOUNDATION
  2. PHASE 2: CORE SKILLS & TOOLS
  3. PHASE 3: REAL-WORLD PROJECTS & DEPLOYMENT
  4. PHASE 4: INTERVIEW PREP & JOB READINESS
- Realistic accelerated timeline (3-9 months).
- Prioritize REAL, VERIFIED, FREE resources (Harvard CS50, roadmap.sh, DeepLearning.AI, MDN, freeCodeCamp, official docs, YouTube courses).
- Provide 2-3 studyMaterials AND 2-3 videoLectures PER phase.
- ALWAYS populate "marketInsights", "realJobRoles" (3-4 roles), and "criticalIntelligence" completely.

RETURN EXACT VALID JSON (no markdown fences):
{
  "totalTimeline": "5-7 Months",
  "targetRole": "Professional Role Name",
  "globalPrerequisites": {
    "education": "Academic / Background requirements (or self-taught path)",
    "requiredKnowledge": ["Logical Thinking", "Internet Basics", "Git Basics"],
    "technicalSkills": ["Skill 1", "Skill 2", "Skill 3"]
  },
  "timeline": [
    {
      "title": "PHASE 1: FOUNDATION",
      "time": "Weeks 1-4",
      "desc": "High-impact summary of core fundamentals",
      "skillsToLearn": ["Skill A", "Skill B", "Skill C"],
      "build": "Specific portfolio mini-project to validate learning",
      "studyMaterials": [
        { "label": "Course Name", "url": "https://...", "summary": "Why this course helps" },
        { "label": "Official Docs / Guide", "url": "https://...", "summary": "Practical reference" }
      ],
      "videoLectures": [
        { "label": "Full Video Course", "url": "https://www.youtube.com/results?search_query=...", "summary": "What you will learn" },
        { "label": "Hands-On Tutorial", "url": "https://www.youtube.com/results?search_query=...", "summary": "Practical build walkthrough" }
      ],
      "preparationTools": [
        { "label": "Tool Name", "url": "https://...", "summary": "How to use it" }
      ],
      "aiTools": [
        { "label": "AI Tool", "url": "https://...", "summary": "How to study faster with it" }
      ]
    }
  ],
  "marketInsights": {
    "salaryIndia": "₹8L - ₹25L LPA",
    "salaryGlobal": "$80k - $150k / yr",
    "demandLevel": "Very High (2026–2027)"
  },
  "realJobRoles": [
    { "title": "Role Variant 1", "companies": "TCS, Infosys, Startups, Product Cos", "skills": "Key skills" },
    { "title": "Role Variant 2", "companies": "Swiggy, Zomato, Razorpay, SaaS", "skills": "Key skills" },
    { "title": "Role Variant 3", "companies": "Google, Microsoft, Remote Global", "skills": "Key skills" }
  ],
  "criticalIntelligence": {
    "whatMatters": "The single most important hiring signal",
    "mistakesToAvoid": "Common pitfalls to avoid",
    "hiringTips": "Actionable strategy to land interviews in India"
  }
}`;

interface RoadmapResource {
  label: string;
  url: string;
  summary?: string;
}
interface RoadmapPhase {
  title: string;
  time: string;
  desc: string;
  skillsToLearn?: string[];
  build?: string;
  studyMaterials?: RoadmapResource[];
  videoLectures?: RoadmapResource[];
  preparationTools?: RoadmapResource[];
  aiTools?: RoadmapResource[];
}
interface RoadmapPayload {
  totalTimeline?: string;
  targetRole?: string;
  globalPrerequisites?: {
    education?: string;
    requiredKnowledge?: string[];
    technicalSkills?: string[];
  };
  timeline?: RoadmapPhase[];
  marketInsights?: {
    salaryIndia?: string;
    salaryGlobal?: string;
    demandLevel?: string;
  };
  realJobRoles?: Array<{ title: string; companies: string; skills: string }>;
  criticalIntelligence?: {
    whatMatters?: string;
    mistakesToAvoid?: string;
    hiringTips?: string;
  };
}

function buildFallbackRoadmap(role: string): RoadmapPayload {
  const q = encodeURIComponent(role);
  const lower = role.toLowerCase();
  const isAI = lower.includes('ai') || lower.includes('ml') || lower.includes('agent') || lower.includes('llm');
  const isDesign = lower.includes('design') || lower.includes('ui') || lower.includes('ux');
  const isData = lower.includes('data') || lower.includes('analyst');
  const isCloud = lower.includes('cloud') || lower.includes('devops') || lower.includes('devsecops');

  const salaryIndia = isAI
    ? '₹8L – ₹28L LPA'
    : isCloud
      ? '₹6L – ₹22L LPA'
      : isData
        ? '₹5L – ₹18L LPA'
        : isDesign
          ? '₹4L – ₹20L LPA'
          : '₹4L – ₹18L LPA';
  const salaryGlobal = isAI
    ? '$95k – $180k / yr'
    : isCloud
      ? '$85k – $160k / yr'
      : '$70k – $140k / yr';

  return {
    totalTimeline: isAI ? '4–6 Months' : '4–6 Months',
    targetRole: role,
    globalPrerequisites: {
      education: 'Any degree, diploma, or strong self-taught portfolio — skills and shipped projects matter most.',
      requiredKnowledge: ['Logical Thinking', 'English Reading Basics', 'Git & GitHub Fundamentals'],
      technicalSkills: isAI
        ? ['Python', 'APIs & JSON', 'Prompt Engineering']
        : isDesign
          ? ['Visual Hierarchy', 'Figma Basics', 'User Empathy']
          : isData
            ? ['Excel / Sheets', 'SQL Basics', 'Python Basics']
            : isCloud
              ? ['Linux CLI', 'Networking Basics', 'Git']
              : ['HTML & CSS', 'JavaScript / TypeScript', 'Git'],
    },
    timeline: [
      {
        title: 'PHASE 1: FOUNDATION & CORE CONCEPTS',
        time: 'Weeks 1–4',
        desc: `Build rock-solid fundamentals for ${role} using free, beginner-friendly structured courses.`,
        skillsToLearn: isAI
          ? ['Python', 'Git & GitHub', 'REST APIs', 'LLM Basics']
          : isDesign
            ? ['Design Thinking', 'Typography', 'Color Contrast', 'Figma']
            : ['Core Fundamentals', 'Git & GitHub', 'Problem Solving'],
        build: `Create a clean GitHub repository documenting notes and 1 beginner mini-project for ${role}.`,
        studyMaterials: [
          { label: 'roadmap.sh Career Guides', url: 'https://roadmap.sh', summary: 'Community-verified interactive skill trees.' },
          { label: 'Harvard CS50 Free Course', url: 'https://cs50.harvard.edu/x/', summary: 'Gold-standard free computer science & logic foundation.' },
        ],
        videoLectures: [
          { label: `${role} Beginner Full Course (YouTube)`, url: `https://www.youtube.com/results?search_query=${q}+full+course+beginner`, summary: 'Top-rated free end-to-end crash courses.' },
          { label: 'Git & GitHub Crash Course (YouTube)', url: 'https://www.youtube.com/results?search_query=git+github+crash+course+beginners', summary: 'Track and showcase every project properly.' },
        ],
        preparationTools: [
          { label: 'VS Code', url: 'https://code.visualstudio.com', summary: 'Free industry-standard workspace editor.' },
          { label: 'GitHub', url: 'https://github.com', summary: 'Host code, notes, and portfolio proof.' },
        ],
        aiTools: [
          { label: 'ChatGPT / Gemini Tutor', url: 'https://gemini.google.com', summary: 'Ask for simple explanations and daily quiz questions.' },
        ],
      },
      {
        title: 'PHASE 2: CORE SKILLS & MODERN STACK',
        time: 'Weeks 5–10',
        desc: `Master the real tools hiring teams expect for ${role} in 2026–2027.`,
        skillsToLearn: isAI
          ? ['OpenAI / Gemini APIs', 'RAG', 'Vector DBs', 'LangGraph']
          : isData
            ? ['SQL', 'Pandas', 'PowerBI / Tableau', 'Data Cleaning']
            : isCloud
              ? ['Docker', 'CI/CD', 'AWS / Azure Basics', 'Terraform']
              : isDesign
                ? ['Auto Layout', 'Design Systems', 'Prototyping', 'UX Research']
                : ['React / Next.js', 'TypeScript', 'Tailwind CSS', 'APIs'],
        build: `Build 1 practical intermediate project solving a real Indian student or business problem.`,
        studyMaterials: isAI
          ? [
              { label: 'DeepLearning.AI Free Short Courses', url: 'https://www.deeplearning.ai/short-courses/', summary: 'Official hands-on LLM, RAG, and Agent courses.' },
              { label: 'Hugging Face NLP / Agents Course', url: 'https://huggingface.co/learn', summary: 'Free open-source AI engineering curriculum.' },
            ]
          : [
              { label: 'MDN Web Docs', url: 'https://developer.mozilla.org', summary: 'Trusted reference for modern web engineering.' },
              { label: 'freeCodeCamp Certifications', url: 'https://www.freecodecamp.org/learn', summary: '100% free project-based certifications.' },
            ],
        videoLectures: [
          { label: `${role} Practical Tutorial Series`, url: `https://www.youtube.com/results?search_query=${q}+project+tutorial+2026`, summary: 'Step-by-step hands-on builds.' },
          { label: 'freeCodeCamp Official Channel', url: `https://www.youtube.com/@freecodecamp/search?query=${q}`, summary: 'Ad-free long-form full courses.' },
        ],
        preparationTools: [
          { label: 'Postman / Thunder Client', url: 'https://www.postman.com', summary: 'Test and debug APIs quickly.' },
        ],
        aiTools: [
          { label: 'DreamSync Career Agent', url: '/career-agent', summary: 'Get live web links and weekly feedback on your stack.' },
        ],
      },
      {
        title: 'PHASE 3: PORTFOLIO PROJECTS & DEPLOYMENT',
        time: 'Weeks 11–16',
        desc: 'Ship 2 deployed, documented projects with live links, READMEs, and short demo videos.',
        skillsToLearn: ['Deployment', 'Testing', 'Documentation', 'Performance'],
        build: `Deploy 2 flagship ${role} projects live on Vercel / GitHub Pages with clear case-study READMEs.`,
        studyMaterials: [
          { label: 'DreamSync Auto Portfolio', url: '/portfolio', summary: 'Publish a clean mobile-friendly portfolio in minutes.' },
          { label: 'Vercel Deployment Guides', url: 'https://vercel.com/docs', summary: 'Deploy web apps and demos free.' },
        ],
        videoLectures: [
          { label: `How to Build a ${role} Portfolio`, url: `https://www.youtube.com/results?search_query=${q}+portfolio+projects`, summary: 'What recruiters actually look for in projects.' },
          { label: 'README & System Design Walkthrough', url: 'https://www.youtube.com/results?search_query=software+project+readme+system+design', summary: 'Present technical choices clearly.' },
        ],
        preparationTools: [
          { label: 'Vercel Free Tier', url: 'https://vercel.com', summary: 'Instant HTTPS preview URLs for recruiters.' },
        ],
        aiTools: [
          { label: 'DreamSync Resume Builder', url: '/resume-builder', summary: 'Turn shipped projects into strong STAR resume bullets.' },
        ],
      },
      {
        title: 'PHASE 4: INTERVIEW PREP & JOB READINESS',
        time: 'Weeks 17–20',
        desc: 'Optimize your ATS resume, align LinkedIn, practice mock interviews, and apply consistently.',
        skillsToLearn: ['ATS Keywords', 'STAR Interviews', 'Networking', 'Offer Prep'],
        build: 'Reach 80+ ATS score, send 20 tailored applications, and complete 3 mock interviews.',
        studyMaterials: [
          { label: 'DreamSync ATS Score Check', url: '/ats-check', summary: 'Test resume match against real job descriptions.' },
          { label: 'LinkedIn Optimization Guide', url: '/linkedin', summary: 'Upgrade headline, About, and recruiter keywords.' },
        ],
        videoLectures: [
          { label: `${role} Interview Questions & Answers`, url: `https://www.youtube.com/results?search_query=${q}+interview+questions+india`, summary: 'Practice real technical & HR rounds.' },
          { label: 'How to Apply & Cold Message Recruiters', url: 'https://www.youtube.com/results?search_query=how+to+get+hired+linkedin+india+fresher', summary: 'Stand out beyond job portals.' },
        ],
        preparationTools: [
          { label: `Live ${role} Jobs on Naukri`, url: `https://www.naukri.com/${role.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-jobs`, summary: 'Browse real active openings in India.' },
        ],
        aiTools: [
          { label: 'Serenity Wellbeing AI', url: '/mental-health', summary: 'Stay calm and confident during job hunting.' },
        ],
      },
    ],
    marketInsights: {
      salaryIndia,
      salaryGlobal,
      demandLevel: isAI || isCloud ? 'Very High (2026–2027)' : 'High (2026–2027)',
    },
    realJobRoles: [
      { title: `Junior ${role}`, companies: 'Startups, SaaS, Agencies, Mid-size IT', skills: 'Core tools, Git, shipped projects' },
      { title: `${role}`, companies: 'Razorpay, Swiggy, Zomato, Groww, Flipkart', skills: 'Production workflows, APIs, testing' },
      { title: `Senior / Specialist ${role}`, companies: 'Google, Microsoft, Remote Global Teams', skills: 'Architecture, scale, mentoring' },
      { title: `Freelance / Consultant (${role})`, companies: 'Global Clients, Upwork, Direct Contracts', skills: 'Communication, delivery, portfolio' },
    ],
    criticalIntelligence: {
      whatMatters: 'Recruiters prioritize 2–3 deployed, real-world projects with clean documentation over certificates alone.',
      mistakesToAvoid: 'Watching tutorials endlessly without building, sending identical un-tailored resumes, or skipping GitHub hygiene.',
      hiringTips: 'Apply with a tailored ATS-checked resume, attach live project links, and message hiring managers with a 3-line pitch on LinkedIn.',
    },
  };
}

function enrichRoadmap(raw: RoadmapPayload, role: string): RoadmapPayload {
  const fallback = buildFallbackRoadmap(role);
  const rawTimeline = Array.isArray(raw.timeline) ? raw.timeline.filter((p) => p && p.title) : [];

  // Ensure at least 4 rich phases by merging fallback phases when AI returns too few
  const timeline: RoadmapPhase[] = rawTimeline.length >= 3
    ? rawTimeline.map((phase, idx) => {
        const fb = fallback.timeline?.[idx] || fallback.timeline?.[fallback.timeline.length - 1];
        return {
          ...phase,
          skillsToLearn: phase.skillsToLearn?.length ? phase.skillsToLearn : fb?.skillsToLearn || [],
          build: phase.build || fb?.build,
          studyMaterials: phase.studyMaterials?.length ? phase.studyMaterials : fb?.studyMaterials || [],
          videoLectures: phase.videoLectures?.length ? phase.videoLectures : fb?.videoLectures || [],
          preparationTools: phase.preparationTools?.length ? phase.preparationTools : fb?.preparationTools || [],
          aiTools: phase.aiTools?.length ? phase.aiTools : fb?.aiTools || [],
        };
      })
    : [
        ...rawTimeline,
        ...(fallback.timeline || []).slice(rawTimeline.length),
      ];

  return {
    totalTimeline: raw.totalTimeline || fallback.totalTimeline,
    targetRole: raw.targetRole || role,
    globalPrerequisites: {
      education: raw.globalPrerequisites?.education || fallback.globalPrerequisites?.education,
      requiredKnowledge: raw.globalPrerequisites?.requiredKnowledge?.length
        ? raw.globalPrerequisites.requiredKnowledge
        : fallback.globalPrerequisites?.requiredKnowledge,
      technicalSkills: raw.globalPrerequisites?.technicalSkills?.length
        ? raw.globalPrerequisites.technicalSkills
        : fallback.globalPrerequisites?.technicalSkills,
    },
    timeline,
    marketInsights: {
      salaryIndia: raw.marketInsights?.salaryIndia || fallback.marketInsights?.salaryIndia,
      salaryGlobal: raw.marketInsights?.salaryGlobal || fallback.marketInsights?.salaryGlobal,
      demandLevel: raw.marketInsights?.demandLevel || fallback.marketInsights?.demandLevel,
    },
    realJobRoles: raw.realJobRoles?.length ? raw.realJobRoles : fallback.realJobRoles,
    criticalIntelligence: {
      whatMatters: raw.criticalIntelligence?.whatMatters || fallback.criticalIntelligence?.whatMatters,
      mistakesToAvoid: raw.criticalIntelligence?.mistakesToAvoid || fallback.criticalIntelligence?.mistakesToAvoid,
      hiringTips: raw.criticalIntelligence?.hiringTips || fallback.criticalIntelligence?.hiringTips,
    },
  };
}

// ── Handler ───────────────────────────────────────────────────────
export async function POST(req: NextRequest) {

  // 3. Validate
  let body: z.infer<typeof BodySchema>;
  try {
    const raw = await req.json();
    const parsed = BodySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid input', details: parsed.error.issues[0]?.message }, { status: 400 });
    }
    body = parsed.data;

    // 4. Safety Guard
    const safety = validateCareerInput(body.role);
    if (!safety.allowed) {
      return NextResponse.json({ error: 'Safety Violation', details: safety.message }, { status: 400 });
    }
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const { role, goal = 'Job ready', experience } = body;


  // 6. Build AI messages
  const userPrompt = `Generate a COMPLETE, 4-phase career roadmap for: ${role}.
Experience level: ${experience}.
Target Goal: ${goal}.

STRICT REQUIREMENTS:
1. Return ALL 4 phases (Foundation, Core Skills, Portfolio Projects, Interview & Job Prep).
2. Include 2-3 studyMaterials AND 2-3 videoLectures in EVERY phase.
3. Always use REAL, VERIFIED, ACTIVE links (roadmap.sh, Harvard CS50, DeepLearning.AI, Hugging Face, MDN, freeCodeCamp, official docs, or YouTube search URLs like https://www.youtube.com/results?search_query=...). Never invent random YouTube video IDs.
4. Always fill marketInsights (salaryIndia, salaryGlobal, demandLevel), realJobRoles (3-4 roles), and criticalIntelligence completely.`;

  try {
    const { content, provider } = await callAI([
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: userPrompt }
    ], { jsonMode: true, maxTokens: 4500, temperature: 0.6 });

    const rawParsed = parseJSON<RoadmapPayload>(content);
    const enriched = enrichRoadmap(rawParsed, role);
    return NextResponse.json({ ...enriched, _provider: provider });

  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.warn('[roadmap] AI providers unavailable — returning verified curated blueprint:', msg);
    const fallback = buildFallbackRoadmap(role);
    return NextResponse.json({
      ...fallback,
      _provider: 'verified-blueprint',
      warning: 'Returned our verified curated 2026–2027 career blueprint while live AI is busy.',
    });
  }
}
