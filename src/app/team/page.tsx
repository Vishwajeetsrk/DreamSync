'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Linkedin, Users } from 'lucide-react';
import { DEFAULT_SITE_CONFIG, type TeamMember } from '@/lib/site-config';

export default function TeamPage() {
  const [team, setTeam] = useState<TeamMember[]>(DEFAULT_SITE_CONFIG.team);

  useEffect(() => {
    fetch('/api/site-config')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d?.config?.team) && d.config.team.length > 0) {
          setTeam(d.config.team);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen py-12 px-4 sm:px-6 max-w-6xl mx-auto space-y-12">
      <header className="text-center max-w-2xl mx-auto space-y-4">
        <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 border border-blue-100 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-blue-600">
          <Users className="h-4 w-4" /> The Collective
        </div>
        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-stone-900">Our Core Team</h1>
        <p className="text-stone-500 text-base">
          A dedicated team helping Indian students build successful careers and reach their dreams through inclusive intelligence.
        </p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {team.map((member, i) => (
          <motion.div
            key={member.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="rounded-3xl border border-[var(--border)] bg-white p-6 flex flex-col items-center text-center gap-4 hover:border-blue-200 hover:-translate-y-1 hover:shadow-md transition-all"
          >
            <img
              src={member.image || '/DreamSynclogo.png'}
              alt={member.name}
              className="h-28 w-28 rounded-3xl object-cover border border-stone-100 shadow-sm bg-stone-50"
            />
            <div className="space-y-1">
              <span className="inline-block rounded-full bg-blue-50 text-blue-700 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider">
                {member.role}
              </span>
              <h2 className="text-xl font-extrabold text-stone-900">{member.name}</h2>
            </div>
            {member.bio && (
              <p className="text-sm text-stone-500 leading-relaxed">&ldquo;{member.bio}&rdquo;</p>
            )}
            {member.linkedin && /^https?:\/\//i.test(member.linkedin) && (
              <a
                href={member.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-auto inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-4 py-2 text-xs font-bold text-blue-700 hover:bg-blue-600 hover:text-white transition"
              >
                <Linkedin className="h-3.5 w-3.5" /> LinkedIn Profile
              </a>
            )}
          </motion.div>
        ))}
      </div>
    </div>
  );
}
