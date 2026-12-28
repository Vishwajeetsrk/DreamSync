import crypto from 'crypto';
import { safeRedisGet, safeRedisSet } from '@/lib/ratelimit';

export interface CommunityGroup {
  id: string;
  title: string;
  category: 'Meetup' | 'Study' | 'Sports' | 'Career' | 'Wellness';
  schedule: string;
  mode: 'Online' | 'In-Person';
  location: string;
  platform: 'WhatsApp' | 'Telegram' | 'Discord' | 'Google Meet' | 'Other';
  joinUrl: string;
  description: string;
  isFree: boolean;
  isThisWeek: boolean;
  updatedAt: string;
}

export interface JobOpportunity {
  id: string;
  title: string;
  company: string;
  stipend: string;
  location: string;
  mode: 'Remote' | 'On-site' | 'Hybrid';
  type: 'Internship' | 'Volunteer' | 'Full-time' | 'Part-time';
  applyUrl: string;
  companyLogo?: string;
  skills?: string[];
  verified?: boolean;
  contactEmail?: string;
  sourceUrl?: string;
  status?: 'draft' | 'published';
  updatedAt: string;
}

export interface CommunityData {
  groups: CommunityGroup[];
  jobs: JobOpportunity[];
}

const COMMUNITY_KEY = 'ds:community:data';

const DEFAULT_DATA: CommunityData = {
  groups: [
    {
      id: 'grp-support-circle',
      title: 'Support Circle Meetup',
      category: 'Meetup',
      schedule: 'Every Saturday, 4:00 PM',
      mode: 'Online',
      location: 'Online (WhatsApp Group)',
      platform: 'WhatsApp',
      joinUrl: 'https://chat.whatsapp.com/CwkkbnMMMqg9U0fPfKy44M',
      description: 'Weekly peer circle to share goals, ask questions, and support each other.',
      isFree: true,
      isThisWeek: true,
      updatedAt: '2026-12-27T00:00:00.000Z',
    },
    {
      id: 'grp-daily-study',
      title: 'Daily Study Group',
      category: 'Study',
      schedule: 'Every Day, 6:00 PM',
      mode: 'Online',
      location: 'Online (WhatsApp Group)',
      platform: 'WhatsApp',
      joinUrl: 'https://chat.whatsapp.com/CM4p1wmOiXkEMNnRUkjDKi',
      description: 'Daily focused study sessions, accountability check-ins, and resource sharing.',
      isFree: true,
      isThisWeek: true,
      updatedAt: '2026-12-27T00:00:00.000Z',
    },
    {
      id: 'grp-football',
      title: 'Weekend Football Meetup',
      category: 'Sports',
      schedule: 'Sunday, 7:00 AM',
      mode: 'In-Person',
      location: 'Local Park (Near You)',
      platform: 'WhatsApp',
      joinUrl: 'https://chat.whatsapp.com/HSgs3LzY852LKLNAV65G63',
      description: 'Friendly weekend football meetup to recharge, stay active, and build friendships.',
      isFree: true,
      isThisWeek: true,
      updatedAt: '2026-12-27T00:00:00.000Z',
    },
  ],
  jobs: [
    {
      id: 'job-graphic-design',
      title: 'Graphic Design Intern',
      company: 'Creative Souls',
      stipend: '₹5,000/mo',
      location: 'Remote',
      mode: 'Remote',
      type: 'Internship',
      applyUrl: '/contact?apply=Graphic%20Design%20Intern',
      updatedAt: '2026-12-27T00:00:00.000Z',
    },
    {
      id: 'job-volunteer',
      title: 'Community Volunteer',
      company: 'Social Uplift NGO',
      stipend: 'Unpaid (Certificate)',
      location: 'Mumbai / On-site',
      mode: 'On-site',
      type: 'Volunteer',
      applyUrl: '/contact?apply=Community%20Volunteer',
      updatedAt: '2026-12-27T00:00:00.000Z',
    },
    {
      id: 'job-data-entry',
      title: 'Junior Data Entry',
      company: 'TechSolutions',
      stipend: '₹15,000/mo',
      location: 'Remote',
      mode: 'Remote',
      type: 'Full-time',
      applyUrl: '/contact?apply=Junior%20Data%20Entry',
      updatedAt: '2026-12-27T00:00:00.000Z',
    },
  ],
};

let memoryData: CommunityData = DEFAULT_DATA;

export async function getCommunityData(): Promise<CommunityData> {
  const stored = await safeRedisGet<CommunityData>(COMMUNITY_KEY);
  if (stored && Array.isArray(stored.groups) && Array.isArray(stored.jobs)) {
    return stored;
  }
  return memoryData;
}

export async function upsertCommunityGroup(input: Omit<CommunityGroup, 'id' | 'updatedAt'> & { id?: string }): Promise<CommunityGroup> {
  const data = await getCommunityData();
  const group: CommunityGroup = {
    ...input,
    id: input.id || `grp-${crypto.randomUUID().slice(0, 8)}`,
    updatedAt: new Date().toISOString(),
  };
  const nextGroups = [...data.groups];
  const idx = nextGroups.findIndex((g) => g.id === group.id);
  if (idx >= 0) nextGroups[idx] = group;
  else nextGroups.unshift(group);

  const next = { ...data, groups: nextGroups };
  memoryData = next;
  await safeRedisSet(COMMUNITY_KEY, next);
  return group;
}

export async function deleteCommunityGroup(id: string): Promise<void> {
  const data = await getCommunityData();
  const next = { ...data, groups: data.groups.filter((g) => g.id !== id) };
  memoryData = next;
  await safeRedisSet(COMMUNITY_KEY, next);
}

export async function upsertJobOpportunity(input: Omit<JobOpportunity, 'id' | 'updatedAt'> & { id?: string }): Promise<JobOpportunity> {
  const data = await getCommunityData();
  const job: JobOpportunity = {
    ...input,
    id: input.id || `job-${crypto.randomUUID().slice(0, 8)}`,
    updatedAt: new Date().toISOString(),
  };
  const nextJobs = [...data.jobs];
  const idx = nextJobs.findIndex((j) => j.id === job.id);
  if (idx >= 0) nextJobs[idx] = job;
  else nextJobs.unshift(job);

  const next = { ...data, jobs: nextJobs };
  memoryData = next;
  await safeRedisSet(COMMUNITY_KEY, next);
  return job;
}

export async function deleteJobOpportunity(id: string): Promise<void> {
  const data = await getCommunityData();
  const next = { ...data, jobs: data.jobs.filter((j) => j.id !== id) };
  memoryData = next;
  await safeRedisSet(COMMUNITY_KEY, next);
}
