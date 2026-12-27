'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Eye, EyeOff, Plus, Save, Share2, Trash2, Users, BarChart3, Upload, Linkedin } from 'lucide-react';
import { DEFAULT_SITE_CONFIG, type SiteConfig } from '@/lib/site-config';

interface Props {
  getAuthHeaders: () => Promise<HeadersInit>;
  onNotify: (msg: string) => void;
}

export default function AdminSiteStudio({ getAuthHeaders, onNotify }: Props) {
  const [config, setConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch('/api/site-config');
    if (res.ok) {
      const data = await res.json();
      if (data.config) setConfig(data.config);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/site-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({
          stats: config.stats,
          navVisibility: config.navVisibility,
          socialLinks: config.socialLinks,
          team: config.team,
          faqs: config.faqs,
          features: config.features,
          about: config.about,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return onNotify(data.details || data.error || 'Failed to save config');
      setConfig(data.config);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('ds-site-config-updated', { detail: data.config }));
      }
      onNotify('Site settings saved live!');
    } finally {
      setSaving(false);
    }
  };

  const navKeys: Array<{ key: keyof SiteConfig['navVisibility']; label: string }> = [
    { key: 'showSupport', label: 'Support / Donate' },
    { key: 'showBlog', label: 'Blog & Guides' },
    { key: 'showAbout', label: 'About Story' },
    { key: 'showCommunity', label: 'Community' },
    { key: 'showContact', label: 'Contact Us' },
    { key: 'showTeam', label: 'Meet the Team' },
    { key: 'showLegal', label: 'Legal Links' },
  ];

  const statFields: Array<{ key: keyof SiteConfig['stats']; label: string }> = [
    { key: 'supportLocations', label: 'Cities Reached / Support Locations' },
    { key: 'happyStudents', label: 'Happy Students (blank = live DB)' },
    { key: 'resumesCreated', label: 'Resumes Built (blank = live DB)' },
    { key: 'supportSessions', label: 'Support Sessions' },
    { key: 'activeMembers', label: 'Active Members' },
    { key: 'weeklyActivities', label: 'Weekly Activities' },
    { key: 'successfulPlacements', label: 'Successful Placements' },
  ];

  const addMember = () => {
    setConfig((c) => ({
      ...c,
      team: [
        ...c.team,
        { id: `tm-${Date.now()}`, name: 'New Member', role: 'Role', image: '/DreamSynclogo.png', bio: '', linkedin: '' },
      ],
    }));
  };

  // Client-side smart resize/compress for laptop & mobile image uploads
  const handleImageUpload = (memberId: string, file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('Please select a valid image file (PNG, JPG, WebP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 320;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.82);
        setConfig((c) => ({
          ...c,
          team: c.team.map((t) => (t.id === memberId ? { ...t, image: compressed } : t)),
        }));
        onNotify('Photo uploaded & compressed — click "Save All Changes" to publish.');
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold">Site, Navigation, Social &amp; Team CMS</h2>
          <p className="text-xs text-stone-500">Live edits apply immediately across Navbar, Footer, Stats, Contact, and Team pages.</p>
        </div>
        <button onClick={handleSave} disabled={saving} className="btn-primary !px-5 !py-2.5 text-xs">
          <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save All Changes'}
        </button>
      </div>

      {/* Navigation Visibility Toggles */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-6 space-y-4">
        <h3 className="font-bold flex items-center gap-2 text-sm">
          <Eye className="h-4 w-4 text-blue-600" /> Navigation &amp; Footer Visibility (Hide / Unhide)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {navKeys.map((item) => {
            const on = config.navVisibility[item.key];
            return (
              <button
                key={item.key}
                type="button"
                onClick={() =>
                  setConfig((c) => ({
                    ...c,
                    navVisibility: { ...c.navVisibility, [item.key]: !on },
                  }))
                }
                className={`flex items-center justify-between rounded-xl border px-4 py-3 text-xs font-bold transition ${
                  on
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-stone-200 bg-stone-100 text-stone-500'
                }`}
              >
                <span>{item.label}</span>
                {on ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
              </button>
            );
          })}
        </div>
      </section>

      {/* Impact Stats Overrides */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-6 space-y-4">
        <h3 className="font-bold flex items-center gap-2 text-sm">
          <BarChart3 className="h-4 w-4 text-blue-600" /> Live Impact Stats (Leave blank for automatic DB count)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {statFields.map((sf) => (
            <label key={sf.key} className="space-y-1 text-xs font-semibold text-stone-600">
              {sf.label}
              <input
                value={config.stats[sf.key]}
                onChange={(e) =>
                  setConfig((c) => ({ ...c, stats: { ...c.stats, [sf.key]: e.target.value } }))
                }
                placeholder="Auto"
                className="input-field !py-2 text-xs"
              />
            </label>
          ))}
        </div>
      </section>

      {/* Social Links & Direct Support */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-6 space-y-4">
        <h3 className="font-bold flex items-center gap-2 text-sm">
          <Share2 className="h-4 w-4 text-blue-600" /> Social Media &amp; Official Contact Links
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {(Object.keys(config.socialLinks) as Array<keyof SiteConfig['socialLinks']>).map((k) => (
            <label key={k} className="space-y-1 text-xs font-semibold text-stone-600 capitalize">
              {k === 'whatsappChannel' ? 'WhatsApp Channel URL' : k}
              <input
                value={config.socialLinks[k]}
                onChange={(e) =>
                  setConfig((c) => ({ ...c, socialLinks: { ...c.socialLinks, [k]: e.target.value } }))
                }
                className="input-field !py-2 text-xs"
              />
            </label>
          ))}
        </div>
      </section>

      {/* Feature Controls (Hide / Unhide / Maintenance) */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-6 space-y-4">
        <h3 className="font-bold flex items-center gap-2 text-sm">
          <Eye className="h-4 w-4 text-blue-600" /> Feature Controls (Hide / Unhide / Maintenance)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {config.features.map((feat) => (
            <div key={feat.href} className="rounded-xl border border-[var(--border)] p-4 flex flex-col gap-3">
              <div>
                <p className="font-bold text-sm">{feat.label}</p>
                <p className="text-[11px] font-mono text-stone-400">{feat.href}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setConfig((c) => ({
                      ...c,
                      features: c.features.map((f) => (f.href === feat.href ? { ...f, enabled: !f.enabled } : f)),
                    }))
                  }
                  className={`rounded-full px-3 py-1 text-[11px] font-bold border transition ${
                    feat.enabled ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-stone-100 text-stone-500 border-stone-200'
                  }`}
                >
                  {feat.enabled ? 'Visible' : 'Hidden'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setConfig((c) => ({
                      ...c,
                      features: c.features.map((f) => (f.href === feat.href ? { ...f, maintenance: !f.maintenance } : f)),
                    }))
                  }
                  className={`rounded-full px-3 py-1 text-[11px] font-bold border transition ${
                    feat.maintenance ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-white text-stone-500 border-stone-200'
                  }`}
                >
                  {feat.maintenance ? 'Maintenance ON' : 'Normal'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FAQs ("Common questions") Manager */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-sm">FAQs — Common Questions ({config.faqs.length})</h3>
          <button
            type="button"
            onClick={() =>
              setConfig((c) => ({
                ...c,
                faqs: [...c.faqs, { id: `faq-${Date.now()}`, question: 'New question?', answer: 'Write answer here.' }],
              }))
            }
            className="btn-outline !px-3.5 !py-1.5 text-xs"
          >
            <Plus className="h-3.5 w-3.5" /> Add FAQ
          </button>
        </div>
        <div className="space-y-3">
          {config.faqs.map((faq) => (
            <div key={faq.id} className="rounded-xl border border-[var(--border)] p-4 space-y-2">
              <div className="flex items-center gap-2">
                <input
                  value={faq.question}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      faqs: c.faqs.map((x) => (x.id === faq.id ? { ...x, question: e.target.value } : x)),
                    }))
                  }
                  placeholder="Question"
                  className="input-field !py-1.5 text-xs font-bold flex-1"
                />
                <button
                  type="button"
                  aria-label="Delete FAQ"
                  onClick={() => setConfig((c) => ({ ...c, faqs: c.faqs.filter((x) => x.id !== faq.id) }))}
                  className="p-2 text-stone-400 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <textarea
                rows={2}
                value={faq.answer}
                onChange={(e) =>
                  setConfig((c) => ({
                    ...c,
                    faqs: c.faqs.map((x) => (x.id === faq.id ? { ...x, answer: e.target.value } : x)),
                  }))
                }
                placeholder="Answer"
                className="input-field !py-1.5 text-xs"
              />
            </div>
          ))}
        </div>
      </section>

      {/* About Page Copy & Support Cards */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-6 space-y-4">
        <h3 className="font-bold text-sm">About Page Copy &amp; Support Cards</h3>
        <div className="grid grid-cols-1 gap-3">
          <input
            value={config.about.heroTitle}
            onChange={(e) => setConfig((c) => ({ ...c, about: { ...c.about, heroTitle: e.target.value } }))}
            placeholder="Hero Title"
            className="input-field !py-2 text-xs font-bold"
          />
          <input
            value={config.about.heroSubtitle}
            onChange={(e) => setConfig((c) => ({ ...c, about: { ...c.about, heroSubtitle: e.target.value } }))}
            placeholder="Hero Subtitle"
            className="input-field !py-2 text-xs"
          />
          <textarea
            rows={2}
            value={config.about.heroDescription}
            onChange={(e) => setConfig((c) => ({ ...c, about: { ...c.about, heroDescription: e.target.value } }))}
            placeholder="Hero Description"
            className="input-field !py-2 text-xs"
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
          {config.about.cards.map((card) => (
            <div key={card.id} className="rounded-xl border border-[var(--border)] p-4 space-y-2">
              <input
                value={card.title}
                onChange={(e) =>
                  setConfig((c) => ({
                    ...c,
                    about: {
                      ...c.about,
                      cards: c.about.cards.map((x) => (x.id === card.id ? { ...x, title: e.target.value } : x)),
                    },
                  }))
                }
                placeholder="Card Title"
                className="input-field !py-1.5 text-xs font-bold"
              />
              <textarea
                rows={2}
                value={card.description}
                onChange={(e) =>
                  setConfig((c) => ({
                    ...c,
                    about: {
                      ...c.about,
                      cards: c.about.cards.map((x) => (x.id === card.id ? { ...x, description: e.target.value } : x)),
                    },
                  }))
                }
                placeholder="Card Description"
                className="input-field !py-1.5 text-xs"
              />
            </div>
          ))}
        </div>
      </section>

      {/* Team Members Manager */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold flex items-center gap-2 text-sm">
            <Users className="h-4 w-4 text-blue-600" /> Core Team Members ({config.team.length})
          </h3>
          <button type="button" onClick={addMember} className="btn-outline !px-3.5 !py-1.5 text-xs">
            <Plus className="h-3.5 w-3.5" /> Add Member
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {config.team.map((m, idx) => (
            <div key={m.id} className="rounded-2xl border border-[var(--border)] p-4 flex flex-col sm:flex-row items-start gap-4">
              <div className="flex sm:flex-col items-center gap-2 shrink-0">
                <img
                  src={m.image || '/DreamSynclogo.png'}
                  alt={m.name}
                  className="h-16 w-16 rounded-2xl object-cover border border-stone-200 bg-stone-50"
                />
                <label className="cursor-pointer inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-[10px] font-bold text-stone-700 hover:bg-blue-50 hover:text-blue-600 transition">
                  <Upload className="h-3 w-3" /> Upload
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleImageUpload(m.id, e.target.files?.[0])}
                  />
                </label>
              </div>
              <div className="flex-1 space-y-2 w-full min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-stone-400">#{idx + 1}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${m.name}`}
                    onClick={() => setConfig((c) => ({ ...c, team: c.team.filter((t) => t.id !== m.id) }))}
                    className="text-stone-400 hover:text-rose-600 p-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <input
                  value={m.name}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      team: c.team.map((t) => (t.id === m.id ? { ...t, name: e.target.value } : t)),
                    }))
                  }
                  placeholder="Full Name"
                  className="input-field !py-1.5 text-xs font-semibold"
                />
                <input
                  value={m.role}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      team: c.team.map((t) => (t.id === m.id ? { ...t, role: e.target.value } : t)),
                    }))
                  }
                  placeholder="Role / Department"
                  className="input-field !py-1.5 text-xs"
                />
                <textarea
                  rows={2}
                  value={m.bio || ''}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      team: c.team.map((t) => (t.id === m.id ? { ...t, bio: e.target.value } : t)),
                    }))
                  }
                  placeholder="Short bio / quote..."
                  className="input-field !py-1.5 text-xs"
                />
                <div className="relative">
                  <Linkedin className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-blue-600" />
                  <input
                    value={m.linkedin || ''}
                    onChange={(e) =>
                      setConfig((c) => ({
                        ...c,
                        team: c.team.map((t) => (t.id === m.id ? { ...t, linkedin: e.target.value } : t)),
                      }))
                    }
                    placeholder="LinkedIn Profile URL (https://linkedin.com/in/...)"
                    className="input-field !pl-8 !py-1.5 text-xs"
                  />
                </div>
                <input
                  value={m.image.startsWith('data:') ? '' : m.image}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      team: c.team.map((t) => (t.id === m.id ? { ...t, image: e.target.value } : t)),
                    }))
                  }
                  placeholder={m.image.startsWith('data:') ? 'Custom uploaded photo active (or paste URL)' : 'Image URL (/Anand.jpeg or https://...)'}
                  className="input-field !py-1.5 text-xs"
                />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
