'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Briefcase,
  Calendar,
  ExternalLink,
  MapPin,
  MessageCircle,
  Sparkles,
  Users,
  ArrowRight,
} from 'lucide-react';
import type { CommunityGroup, JobOpportunity } from '@/lib/community-store';
import CommunityChat from '@/components/CommunityChat';

type Filter = 'All' | 'This Week' | 'Online' | 'In-Person' | 'Free';

export default function CommunityPage() {
  const [groups, setGroups] = useState<CommunityGroup[]>([]);
  const [jobs, setJobs] = useState<JobOpportunity[]>([]);
  const [filter, setFilter] = useState<Filter>('All');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/community')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setGroups(d.groups || []);
          setJobs(d.jobs || []);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const filteredGroups = groups.filter((g) => {
    if (filter === 'This Week') return g.isThisWeek;
    if (filter === 'Online') return g.mode === 'Online';
    if (filter === 'In-Person') return g.mode === 'In-Person';
    if (filter === 'Free') return g.isFree;
    return true;
  });

  const filters: Filter[] = ['All', 'This Week', 'Online', 'In-Person', 'Free'];

  return (
    <div className="min-h-screen py-12 px-4 sm:px-6 max-w-6xl mx-auto space-y-14">
      <header className="text-center max-w-2xl mx-auto space-y-4">
        <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 border border-blue-100 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-blue-600">
          <Users className="h-4 w-4" /> DreamSync Community
        </div>
        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-stone-900">
          Grow Together, Never Alone
        </h1>
        <p className="text-stone-500 text-base">
          Join live study circles, weekend meetups, and verified starter opportunities curated by DreamSync.
        </p>
      </header>

      {/* Filter Bar */}
      <div className="flex flex-wrap justify-center gap-2">
        {filters.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-full px-4 py-2 text-xs font-bold transition min-h-[40px] ${
              filter === f
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-white border border-[var(--border)] text-stone-600 hover:bg-stone-50'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Weekly Activities / Groups */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-extrabold text-stone-900">Weekly Activities &amp; Groups</h2>
          <a
            href="https://chat.whatsapp.com/DBa4lb1Fap56sgM0wQw06T"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-outline !px-4 !py-2 text-xs"
          >
            Start a Group <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-48 rounded-3xl bg-stone-100 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredGroups.map((g, i) => (
              <motion.div
                key={g.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="rounded-3xl border border-[var(--border)] bg-white p-6 flex flex-col justify-between gap-5 hover:border-blue-200 hover:-translate-y-1 hover:shadow-md transition-all"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-blue-50 text-blue-700 px-3 py-0.5 text-[11px] font-bold uppercase">
                      {g.category}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-700 px-2.5 py-0.5 text-[10px] font-bold">
                      <MessageCircle className="h-3 w-3" /> {g.platform}
                    </span>
                  </div>
                  <h3 className="text-xl font-extrabold text-stone-900">{g.title}</h3>
                  {g.description && <p className="text-sm text-stone-500 leading-relaxed">{g.description}</p>}
                  <div className="space-y-1 text-xs font-medium text-stone-500">
                    <p className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5 text-blue-600" /> {g.schedule}</p>
                    <p className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-emerald-600" /> {g.location}</p>
                  </div>
                </div>
                <a
                  href={g.joinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary w-full !py-3 text-sm"
                >
                  Join Now <ExternalLink className="h-4 w-4" />
                </a>
              </motion.div>
            ))}

            {filteredGroups.length === 0 && (
              <div className="md:col-span-2 lg:col-span-3 rounded-3xl border border-dashed border-stone-300 p-10 text-center text-sm text-stone-500">
                No groups match &ldquo;{filter}&rdquo; right now. Try selecting <strong>All</strong>.
              </div>
            )}
          </div>
        )}
      </section>

      {/* Live 24h Community Chat (Admin hide/unhide + Pin + Delete) */}
      <CommunityChat />

      {/* Suggest a Group Banner */}
      <section className="rounded-3xl bg-stone-900 text-white p-8 md:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="space-y-2">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-300">
            <Sparkles className="h-3.5 w-3.5" /> Lead a Circle
          </p>
          <h2 className="text-2xl font-extrabold text-white">Don&apos;t see what you like?</h2>
          <p className="text-sm text-stone-300">Suggest an activity or start your own peer community group.</p>
        </div>
        <a
          href="https://chat.whatsapp.com/DBa4lb1Fap56sgM0wQw06T"
          target="_blank"
          rel="noopener noreferrer"
          className="px-7 py-3.5 rounded-full bg-white text-stone-900 font-bold text-sm hover:bg-blue-50 transition whitespace-nowrap"
        >
          Start a Group
        </a>
      </section>

      {/* Opportunities */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-extrabold text-stone-900 flex items-center gap-2">
            <Briefcase className="h-6 w-6 text-blue-600" /> Opportunities
          </h2>
          <Link href="/roadmap" className="text-sm font-bold text-blue-600 hover:underline inline-flex items-center gap-1">
            See all roadmaps <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {jobs.map((j) => (
            <div
              key={j.id}
              className="rounded-3xl border border-[var(--border)] bg-white p-6 flex flex-col justify-between gap-5 hover:border-blue-200 hover:-translate-y-1 hover:shadow-md transition-all"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase">
                  <span className="rounded-full bg-indigo-50 text-indigo-700 px-2.5 py-0.5">{j.type}</span>
                  <span className="text-stone-400">{j.mode}</span>
                </div>
                <h3 className="text-xl font-extrabold text-stone-900">{j.title}</h3>
                <p className="text-sm font-semibold text-stone-600">{j.company}</p>
                <p className="text-sm font-extrabold text-emerald-700">{j.stipend}</p>
                <p className="text-xs text-stone-500 flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {j.location}</p>
              </div>
              {j.applyUrl.startsWith('http') ? (
                <a href={j.applyUrl} target="_blank" rel="noopener noreferrer" className="btn-secondary w-full !py-2.5 text-sm">
                  Apply Now <ExternalLink className="h-4 w-4" />
                </a>
              ) : (
                <Link href={j.applyUrl} className="btn-secondary w-full !py-2.5 text-sm">
                  Apply Now <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
