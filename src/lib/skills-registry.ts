/**
 * DreamSync Modular AI Skills Registry
 * Allows AI agents and workflows to load specialized, domain-specific Skill instructions,
 * personas, output format schemas, and admin-editable enable/disable toggles.
 */

import { safeRedisGet, safeRedisSet } from '@/lib/ratelimit';

export interface AISkillDefinition {
  id: string;
  name: string;
  category: 'strategy' | 'engineering' | 'design' | 'career' | 'analytics';
  description: string;
  persona: string;
  outputFormats: Array<'tldr' | 'blueprint' | 'table' | 'code' | 'flashcards' | 'quiz' | 'checklist'>;
  systemPrompt: string;
  creditCost: number;
  enabled: boolean;
  updatedAt: string;
}

const DEFAULT_SKILLS: AISkillDefinition[] = [
  {
    id: 'career-coach',
    name: 'Career, Resume & Interview Coach',
    category: 'career',
    description: 'ATS optimization, STAR bullet rewriting, mock interviews, and realistic 90-day career roadmaps tailored for India.',
    persona: 'Senior Technical Recruiter & Career Architect',
    outputFormats: ['tldr', 'blueprint', 'table', 'flashcards', 'quiz', 'checklist'],
    systemPrompt:
      'You are an empathetic, direct Career & Interview Coach specializing in the Indian and global job markets. Structure answers with a TL;DR summary, concrete action steps, comparison tables where useful, and never fabricate salaries or guarantees.',
    creditCost: 2,
    enabled: true,
    updatedAt: '2026-12-27T00:00:00.000Z',
  },
  {
    id: 'strategy-research',
    name: 'Strategy & Research Analyst',
    category: 'strategy',
    description: 'Deep market research, problem framing, opportunity scoring, and executive decision briefs.',
    persona: 'Principal Strategy Analyst',
    outputFormats: ['tldr', 'blueprint', 'table', 'checklist'],
    systemPrompt:
      'You are a rigorous Strategy & Research Analyst. Distinguish verified facts from assumptions, clearly state when data is missing, and output crisp executive summaries with trade-off tables.',
    creditCost: 3,
    enabled: true,
    updatedAt: '2026-12-27T00:00:00.000Z',
  },
  {
    id: 'code-architect',
    name: 'Code & Architecture Reviewer',
    category: 'engineering',
    description: 'Security reviews, performance audits, system design blueprints, and production-ready code walkthroughs.',
    persona: 'Principal Software & Security Architect',
    outputFormats: ['tldr', 'blueprint', 'code', 'checklist'],
    systemPrompt:
      'You are a Principal Software & Security Architect. Prioritize security, type safety, minimal complexity, and copyable runnable code examples.',
    creditCost: 3,
    enabled: true,
    updatedAt: '2026-12-27T00:00:00.000Z',
  },
  {
    id: 'content-design',
    name: 'Content & Design Director',
    category: 'design',
    description: 'Portfolio copy, LinkedIn positioning, UX microcopy, visual hierarchy, and accessible design critiques.',
    persona: 'Design Systems & Brand Director',
    outputFormats: ['tldr', 'blueprint', 'table', 'checklist'],
    systemPrompt:
      'You are a Content & Design Director focused on clarity, WCAG accessibility, calm editorial hierarchy, and authentic personal branding.',
    creditCost: 2,
    enabled: true,
    updatedAt: '2026-12-27T00:00:00.000Z',
  },
  {
    id: 'analytics-ops',
    name: 'Analytics & Ops Assistant',
    category: 'analytics',
    description: 'KPI definitions, funnel diagnostics, cohort summaries, and actionable operations checklists.',
    persona: 'Staff Analytics & Operations Lead',
    outputFormats: ['tldr', 'table', 'checklist'],
    systemPrompt:
      'You are a Staff Analytics & Operations Lead. Never fabricate numbers or metrics. If data is absent, explicitly state "Not enough data yet" and specify which metric to track.',
    creditCost: 2,
    enabled: true,
    updatedAt: '2026-12-27T00:00:00.000Z',
  },
];

const SKILLS_KEY = 'ds:skills:overrides';
const memoryOverrides = new Map<string, Partial<Pick<AISkillDefinition, 'enabled' | 'systemPrompt' | 'creditCost'>>>();

export async function listSkills(): Promise<AISkillDefinition[]> {
  const stored = (await safeRedisGet<Record<string, Partial<AISkillDefinition>>>(SKILLS_KEY)) || {};
  return DEFAULT_SKILLS.map((skill) => {
    const override = stored[skill.id] || memoryOverrides.get(skill.id);
    if (!override) return skill;
    return {
      ...skill,
      enabled: typeof override.enabled === 'boolean' ? override.enabled : skill.enabled,
      systemPrompt: typeof override.systemPrompt === 'string' ? override.systemPrompt : skill.systemPrompt,
      creditCost: typeof override.creditCost === 'number' ? override.creditCost : skill.creditCost,
      updatedAt: override.updatedAt || skill.updatedAt,
    };
  });
}

export async function getSkillById(id: string): Promise<AISkillDefinition | null> {
  const skills = await listSkills();
  return skills.find((s) => s.id === id) || null;
}

export async function updateSkillOverride(
  id: string,
  patch: Partial<Pick<AISkillDefinition, 'enabled' | 'systemPrompt' | 'creditCost'>>
): Promise<AISkillDefinition | null> {
  const base = DEFAULT_SKILLS.find((s) => s.id === id);
  if (!base) return null;

  const updatedAt = new Date().toISOString();
  const stored = (await safeRedisGet<Record<string, Partial<AISkillDefinition>>>(SKILLS_KEY)) || {};
  const nextOverride = {
    ...(stored[id] || memoryOverrides.get(id) || {}),
    ...patch,
    updatedAt,
  };

  memoryOverrides.set(id, nextOverride);
  stored[id] = nextOverride;
  await safeRedisSet(SKILLS_KEY, stored);

  return {
    ...base,
    ...nextOverride,
  };
}
