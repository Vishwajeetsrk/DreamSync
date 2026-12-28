'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Briefcase, Plus, Trash2, Users, ExternalLink, Edit3, Sparkles, Loader2 } from 'lucide-react';
import type { CommunityGroup, JobOpportunity } from '@/lib/community-store';
import { ConfirmDialog } from '@/components/editor/EditorModals';

interface Props {
  getAuthHeaders: () => Promise<HeadersInit>;
  onNotify: (msg: string) => void;
}

const EMPTY_GROUP: Omit<CommunityGroup, 'id' | 'updatedAt'> & { id?: string } = {
  title: '',
  category: 'Meetup',
  schedule: '',
  mode: 'Online',
  location: 'Online (WhatsApp Group)',
  platform: 'WhatsApp',
  joinUrl: 'https://chat.whatsapp.com/',
  description: '',
  isFree: true,
  isThisWeek: true,
};

const EMPTY_JOB: Omit<JobOpportunity, 'id' | 'updatedAt'> & { id?: string } = {
  title: '',
  company: '',
  stipend: '',
  location: 'Remote',
  mode: 'Remote',
  type: 'Internship',
  applyUrl: '/contact',
};

export default function AdminCommunityStudio({ getAuthHeaders, onNotify }: Props) {
  const [groups, setGroups] = useState<CommunityGroup[]>([]);
  const [jobs, setJobs] = useState<JobOpportunity[]>([]);
  const [groupForm, setGroupForm] = useState(EMPTY_GROUP);
  const [jobForm, setJobForm] = useState(EMPTY_JOB);
  const [busy, setBusy] = useState(false);
  const [autopilotBusy, setAutopilotBusy] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ kind: 'group' | 'job'; id: string } | null>(null);

  const runWeeklyAutopilot = async () => {
    setAutopilotBusy(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/cron/weekly-autopilot', { method: 'POST', headers });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        onNotify(data.error || 'Weekly AI Autopilot failed');
        return;
      }
      onNotify(
        `AI drafted ${data.jobsDrafted || 0} job(s)${data.blogDraftTitle ? ` + 1 blog ("${data.blogDraftTitle}")` : ''}${data.emailSent ? ' · Email digest sent to admin!' : ' · Ready for review below.'}`
      );
      load();
    } finally {
      setAutopilotBusy(false);
    }
  };

  const load = useCallback(async () => {
    const res = await fetch('/api/community');
    if (res.ok) {
      const data = await res.json();
      setGroups(data.groups || []);
      setJobs(data.jobs || []);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const saveGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/community', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ kind: 'group', ...groupForm }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return onNotify(data.error || 'Failed to save group');
      setGroupForm(EMPTY_GROUP);
      onNotify('Community group saved live!');
      load();
    } finally {
      setBusy(false);
    }
  };

  const saveJob = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/community', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ kind: 'job', ...jobForm }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return onNotify(data.error || 'Failed to save job');
      setJobForm(EMPTY_JOB);
      onNotify('Opportunity posted live!');
      load();
    } finally {
      setBusy(false);
    }
  };

  const remove = async (kind: 'group' | 'job', id: string) => {
    setDeleteTarget({ kind, id });
  };

  const confirmRemove = async () => {
    if (!deleteTarget) return;
    const { kind, id } = deleteTarget;
    setDeleteTarget(null);
    const headers = await getAuthHeaders();
    const res = await fetch(`/api/community?kind=${kind}&id=${encodeURIComponent(id)}`, { method: 'DELETE', headers });
    if (res.ok) {
      onNotify(`${kind === 'group' ? 'Group' : 'Job'} deleted.`);
      load();
    }
  };

  return (
    <div className="space-y-8">
      {/* WEEKLY AI AUTOPILOT (Jobs + Blog Research + Admin Email Digest) */}
      <section className="rounded-2xl border border-blue-200 bg-blue-50/60 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-sm font-extrabold text-stone-900 flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-blue-600" /> Weekly AI Jobs &amp; Blog Autopilot
          </h2>
          <p className="text-xs text-stone-600">
            Researches live 2026–2027 opportunities &amp; career blog ideas every Monday automatically (runs via Vercel Cron). Saves everything as <strong>drafts</strong> and emails Admin to verify before publishing.
          </p>
        </div>
        <button
          type="button"
          onClick={runWeeklyAutopilot}
          disabled={autopilotBusy}
          className="btn-primary !px-5 !py-2.5 text-xs shrink-0"
        >
          {autopilotBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {autopilotBusy ? 'Researching & Drafting...' : 'Run Weekly AI Now'}
        </button>
      </section>

      {/* GROUPS MANAGER */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-6 space-y-5">
        <h2 className="text-lg font-extrabold flex items-center gap-2">
          <Users className="h-5 w-5 text-blue-600" /> Community Groups (WhatsApp / Telegram / Discord / Meetups)
        </h2>

        <form onSubmit={saveGroup} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 bg-stone-50/70 p-4 rounded-2xl border border-stone-100">
          <input required value={groupForm.title} onChange={(e) => setGroupForm({ ...groupForm, title: e.target.value })} placeholder="Group Name" className="input-field text-xs" />
          <input required value={groupForm.schedule} onChange={(e) => setGroupForm({ ...groupForm, schedule: e.target.value })} placeholder="Schedule (e.g. Every Saturday, 4 PM)" className="input-field text-xs" />
          <input required value={groupForm.location} onChange={(e) => setGroupForm({ ...groupForm, location: e.target.value })} placeholder="Location" className="input-field text-xs" />
          <select value={groupForm.category} onChange={(e) => setGroupForm({ ...groupForm, category: e.target.value as CommunityGroup['category'] })} className="input-field text-xs">
            <option>Meetup</option><option>Study</option><option>Sports</option><option>Career</option><option>Wellness</option>
          </select>
          <select value={groupForm.platform} onChange={(e) => setGroupForm({ ...groupForm, platform: e.target.value as CommunityGroup['platform'] })} className="input-field text-xs">
            <option>WhatsApp</option><option>Telegram</option><option>Discord</option><option>Google Meet</option><option>Other</option>
          </select>
          <select value={groupForm.mode} onChange={(e) => setGroupForm({ ...groupForm, mode: e.target.value as CommunityGroup['mode'] })} className="input-field text-xs">
            <option>Online</option><option>In-Person</option>
          </select>
          <input required type="url" value={groupForm.joinUrl} onChange={(e) => setGroupForm({ ...groupForm, joinUrl: e.target.value })} placeholder="Join Link (https://chat.whatsapp.com/...)" className="input-field text-xs sm:col-span-2" />
          <button type="submit" disabled={busy} className="btn-primary !py-2 text-xs">
            <Plus className="h-4 w-4" /> {groupForm.id ? 'Update Group' : 'Add Group'}
          </button>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {groups.map((g) => (
            <div key={g.id} className="rounded-xl border border-[var(--border)] p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold uppercase text-blue-600">{g.category} · {g.platform}</span>
                  <h3 className="font-bold text-sm">{g.title}</h3>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => setGroupForm(g)} aria-label={`Edit ${g.title}`} className="p-1 text-stone-400 hover:text-blue-600"><Edit3 className="h-3.5 w-3.5" /></button>
                  <button onClick={() => remove('group', g.id)} aria-label={`Delete ${g.title}`} className="p-1 text-stone-400 hover:text-rose-600"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </div>
              <p className="text-xs text-stone-500">{g.schedule} · {g.mode}</p>
              <a href={g.joinUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline">
                Open Join Link <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          ))}
        </div>
      </section>

      {/* JOBS & OPPORTUNITIES MANAGER */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-6 space-y-5">
        <h2 className="text-lg font-extrabold flex items-center gap-2">
          <Briefcase className="h-5 w-5 text-blue-600" /> Jobs &amp; Opportunities Board
        </h2>

        <form onSubmit={saveJob} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 bg-stone-50/70 p-4 rounded-2xl border border-stone-100">
          <input required value={jobForm.title} onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })} placeholder="Role Title" className="input-field text-xs" />
          <input required value={jobForm.company} onChange={(e) => setJobForm({ ...jobForm, company: e.target.value })} placeholder="Company / NGO" className="input-field text-xs" />
          <input required value={jobForm.stipend} onChange={(e) => setJobForm({ ...jobForm, stipend: e.target.value })} placeholder="Stipend / Salary" className="input-field text-xs" />
          <input required value={jobForm.location} onChange={(e) => setJobForm({ ...jobForm, location: e.target.value })} placeholder="Location" className="input-field text-xs" />
          <select value={jobForm.mode} onChange={(e) => setJobForm({ ...jobForm, mode: e.target.value as JobOpportunity['mode'] })} className="input-field text-xs">
            <option>Remote</option><option>On-site</option><option>Hybrid</option>
          </select>
          <select value={jobForm.type} onChange={(e) => setJobForm({ ...jobForm, type: e.target.value as JobOpportunity['type'] })} className="input-field text-xs">
            <option>Internship</option><option>Volunteer</option><option>Full-time</option><option>Part-time</option>
          </select>
          <input required value={jobForm.applyUrl} onChange={(e) => setJobForm({ ...jobForm, applyUrl: e.target.value })} placeholder="Apply URL (/contact?apply=... or https://...)" className="input-field text-xs sm:col-span-2" />
          <button type="submit" disabled={busy} className="btn-primary !py-2 text-xs">
            <Plus className="h-4 w-4" /> {jobForm.id ? 'Update Job' : 'Post Job'}
          </button>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {jobs.map((j) => (
            <div key={j.id} className="rounded-xl border border-[var(--border)] p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold uppercase text-indigo-600">{j.type} · {j.mode}</span>
                  <h3 className="font-bold text-sm">{j.title}</h3>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => setJobForm(j)} aria-label={`Edit ${j.title}`} className="p-1 text-stone-400 hover:text-blue-600"><Edit3 className="h-3.5 w-3.5" /></button>
                  <button onClick={() => remove('job', j.id)} aria-label={`Delete ${j.title}`} className="p-1 text-stone-400 hover:text-rose-600"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </div>
              <p className="text-xs text-stone-600">{j.company} · <strong>{j.stipend}</strong></p>
              <p className="text-[11px] text-stone-400">{j.location}</p>
            </div>
          ))}
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.kind === 'group' ? 'Community Group' : 'Opportunity'}?`}
        message="This will remove the item live from /community."
        confirmLabel="Delete"
        danger
        onConfirm={confirmRemove}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
