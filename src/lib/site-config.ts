import { safeRedisGet, safeRedisSet } from '@/lib/ratelimit';

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  image: string;
  bio?: string;
  linkedin?: string;
}

export interface SiteStatsOverride {
  supportLocations: string;
  happyStudents: string;
  resumesCreated: string;
  activeMembers: string;
  weeklyActivities: string;
  successfulPlacements: string;
  supportSessions: string;
}

export interface AboutCard {
  id: string;
  title: string;
  description: string;
}

export interface AboutContent {
  heroTitle: string;
  heroSubtitle: string;
  heroDescription: string;
  sectionLabel: string;
  sectionTitle: string;
  cards: AboutCard[];
}

export interface NavVisibility {
  showSupport: boolean;
  showBlog: boolean;
  showAbout: boolean;
  showCommunity: boolean;
  showCommunityChat?: boolean;
  showContact: boolean;
  showTeam: boolean;
  showLegal: boolean;
}

export interface SocialLinks {
  email: string;
  whatsappChannel: string;
  linkedin: string;
  instagram: string;
  facebook: string;
  twitter: string;
  github: string;
}

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
}

export type FeatureStatus =
  | 'LIVE'
  | 'BETA'
  | 'EXPERIMENTAL'
  | 'COMING_SOON'
  | 'PLANNED'
  | 'MAINTENANCE'
  | 'DISABLED';

export interface FeatureControl {
  href: string;
  label: string;
  enabled: boolean;
  maintenance: boolean;
  status?: FeatureStatus;
  creditCost?: number;
  maintenanceMessage?: string;
}

export interface SiteTheme {
  preset: 'dreamsync-blue' | 'growth-emerald' | 'royal-violet' | 'midnight-slate' | 'custom';
  primaryColor: string;
  accentColor: string;
  radius?: 'sharp' | 'rounded' | 'soft';
  density?: 'compact' | 'comfortable';
}

export interface SiteConfig {
  stats: SiteStatsOverride;
  navVisibility: NavVisibility;
  socialLinks: SocialLinks;
  team: TeamMember[];
  faqs: FAQItem[];
  features: FeatureControl[];
  about: AboutContent;
  theme?: SiteTheme;
  updatedAt: string;
}

const SITE_CONFIG_KEY = 'ds:site:config';

export const DEFAULT_SITE_THEME: SiteTheme = {
  preset: 'dreamsync-blue',
  primaryColor: '#2563EB',
  accentColor: '#10B981',
};

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  stats: {
    supportLocations: '1',
    happyStudents: '',
    resumesCreated: '',
    activeMembers: '',
    weeklyActivities: '',
    successfulPlacements: '',
    supportSessions: '1',
  },
  navVisibility: {
    showSupport: true,
    showBlog: true,
    showAbout: true,
    showCommunity: true,
    showCommunityChat: true,
    showContact: true,
    showTeam: true,
    showLegal: true,
  },
  socialLinks: {
    email: 'dreamsyncbangalore@gmail.com',
    whatsappChannel: 'https://whatsapp.com/channel/0029VaFRiHbKrWR0L22onC0f',
    linkedin: 'https://www.linkedin.com/company/dreamsync-community/',
    instagram: 'https://instagram.com/dream_sync_hub',
    facebook: 'https://www.facebook.com/groups/605404708473694/',
    twitter: 'https://twitter.com/ADreamsync',
    github: 'https://github.com/Vishwajeetsrk/DreamSync',
  },
  team: [
    {
      id: 'tm-anand',
      name: 'Anand Biniya',
      role: 'Leadership',
      image: '/Anand.jpeg',
      bio: 'Strategic visionary leading DreamSync\'s AI evolution. Dedicated to bridging the gap between talent and opportunity for Indian students.',
      linkedin: 'https://www.linkedin.com/in/anandbin/',
    },
    { id: 'tm-ayush', name: 'Ayush Bajpai', role: 'Operations', image: '/Ayush.jpeg', bio: '', linkedin: '' },
    { id: 'tm-vishwajeet', name: 'Vishwajeet', role: 'CE Training', image: '/vishwajeet.jpeg', bio: '', linkedin: '' },
    { id: 'tm-chaitanya', name: 'Chaitanya Khaleja', role: 'Programme', image: '/Chaitanya.jpeg', bio: '', linkedin: '' },
    { id: 'tm-nisha', name: 'Nisha Das', role: 'Resources', image: '/Nisha.jpeg', bio: '', linkedin: '' },
    { id: 'tm-hrithik', name: 'Hrithik Kumar', role: 'Project Management', image: '/Hrithik.jpg', bio: '', linkedin: '' },
  ],
  faqs: [
    {
      id: 'faq-1',
      question: 'What is DreamSync?',
      answer: 'DreamSync is a supportive community created for students and young people to connect, learn career skills, and grow together.',
    },
    {
      id: 'faq-2',
      question: 'Who is this for?',
      answer: 'DreamSync is built for students, care-experienced youth, freshers, and early-career job seekers across India.',
    },
    {
      id: 'faq-3',
      question: 'Is it free to use?',
      answer: 'Yes — core career tools including the Resume Builder, ATS Check, AI Roadmap, Ikigai Finder, and Serenity AI are free to use.',
    },
    {
      id: 'faq-4',
      question: 'How can I get started?',
      answer: 'Create a free account with Google, GitHub, or Email, complete the quick onboarding tour, and start with Ikigai or Resume Builder.',
    },
  ],
  features: [
    { href: '/roadmap', label: 'Career Roadmap', enabled: true, maintenance: false },
    { href: '/career-agent', label: 'AI Career Agent', enabled: true, maintenance: false },
    { href: '/resume-builder', label: 'Resume Builder', enabled: true, maintenance: false },
    { href: '/ats-check', label: 'ATS Score Check', enabled: true, maintenance: false },
    { href: '/ikigai', label: 'Ikigai Finder', enabled: true, maintenance: false },
    { href: '/portfolio', label: 'Web Portfolio', enabled: true, maintenance: false },
    { href: '/linkedin', label: 'LinkedIn Guide', enabled: true, maintenance: false },
    { href: '/mental-health', label: 'Mental Health AI', enabled: true, maintenance: false },
    { href: '/documents', label: 'Free Resources', enabled: true, maintenance: false },
  ],
  about: {
    heroTitle: 'A safe space to connect, grow & empower your future.',
    heroSubtitle: 'DreamSync is more than just a platform — it\'s a hub built for individuals who have grown up independently.',
    heroDescription: 'Join our family-like destination where you can meet mentors, greet friends, and find the tools you need to succeed in your career journey.',
    sectionLabel: 'How we support you',
    sectionTitle: 'Resources for Your Journey',
    cards: [
      { id: 'ab-1', title: 'Document Support', description: 'Get simple, step-by-step help preparing important ID cards, government forms, and professional papers correctly.' },
      { id: 'ab-2', title: 'Learning Library', description: 'Access easy-to-follow guides and free learning tools built especially for students starting their career journey.' },
      { id: 'ab-3', title: 'A Safe Community', description: 'Join a friendly group of peers to chat, share advice, and grow together in a non-judgmental environment.' },
      { id: 'ab-4', title: 'Career Mentorship', description: 'Participate in live sessions that build your confidence and help you navigate the world of work.' },
    ],
  },
  updatedAt: '2026-12-27T00:00:00.000Z',
};

let memoryConfig: SiteConfig = DEFAULT_SITE_CONFIG;

export async function getSiteConfig(): Promise<SiteConfig> {
  const stored = await safeRedisGet<SiteConfig>(SITE_CONFIG_KEY);
  if (stored && stored.navVisibility && stored.socialLinks) {
    return {
      ...DEFAULT_SITE_CONFIG,
      ...stored,
      stats: { ...DEFAULT_SITE_CONFIG.stats, ...(stored.stats || {}) },
      navVisibility: { ...DEFAULT_SITE_CONFIG.navVisibility, ...(stored.navVisibility || {}) },
      socialLinks: { ...DEFAULT_SITE_CONFIG.socialLinks, ...(stored.socialLinks || {}) },
      team: Array.isArray(stored.team) && stored.team.length > 0 ? stored.team : DEFAULT_SITE_CONFIG.team,
      faqs: Array.isArray(stored.faqs) && stored.faqs.length > 0 ? stored.faqs : DEFAULT_SITE_CONFIG.faqs,
      features: Array.isArray(stored.features) && stored.features.length > 0 ? stored.features : DEFAULT_SITE_CONFIG.features,
      about: stored.about?.heroTitle ? { ...DEFAULT_SITE_CONFIG.about, ...stored.about } : DEFAULT_SITE_CONFIG.about,
      theme: stored.theme?.primaryColor ? { ...DEFAULT_SITE_THEME, ...stored.theme } : DEFAULT_SITE_THEME,
    };
  }
  return memoryConfig;
}

export async function saveSiteConfig(next: Omit<SiteConfig, 'updatedAt'>): Promise<SiteConfig> {
  const saved: SiteConfig = {
    ...next,
    updatedAt: new Date().toISOString(),
  };
  memoryConfig = saved;
  await safeRedisSet(SITE_CONFIG_KEY, saved);
  return saved;
}
