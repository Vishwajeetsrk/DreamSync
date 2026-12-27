import { safeRedisGet, safeRedisSet } from '@/lib/ratelimit';

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  image: string;
}

export interface SiteStatsOverride {
  supportLocations: string;
  happyStudents: string;
  resumesCreated: string;
  activeMembers: string;
  weeklyActivities: string;
  successfulPlacements: string;
}

export interface NavVisibility {
  showSupport: boolean;
  showBlog: boolean;
  showAbout: boolean;
  showCommunity: boolean;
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

export interface SiteConfig {
  stats: SiteStatsOverride;
  navVisibility: NavVisibility;
  socialLinks: SocialLinks;
  team: TeamMember[];
  updatedAt: string;
}

const SITE_CONFIG_KEY = 'ds:site:config';

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  stats: {
    supportLocations: '1',
    happyStudents: '',
    resumesCreated: '',
    activeMembers: '',
    weeklyActivities: '',
    successfulPlacements: '',
  },
  navVisibility: {
    showSupport: true,
    showBlog: true,
    showAbout: true,
    showCommunity: true,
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
    { id: 'tm-anand', name: 'Anand Biniya', role: 'Leadership', image: '/Anand.jpeg' },
    { id: 'tm-ayush', name: 'Ayush Bajpai', role: 'Operations', image: '/Ayush.jpeg' },
    { id: 'tm-vishwajeet', name: 'Vishwajeet', role: 'CE Training', image: '/vishwajeet.jpeg' },
    { id: 'tm-chaitanya', name: 'Chaitanya Khaleja', role: 'Programme', image: '/Chaitanya.jpeg' },
    { id: 'tm-nisha', name: 'Nisha Das', role: 'Resources', image: '/Nisha.jpeg' },
    { id: 'tm-hrithik', name: 'Hrithik Kumar', role: 'Project Management', image: '/Hrithik.jpg' },
  ],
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
