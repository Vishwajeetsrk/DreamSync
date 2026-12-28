'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Eye, EyeOff, Plus, Save, Share2, Trash2, Users, BarChart3, Upload, Linkedin, Palette, RotateCcw } from 'lucide-react';
import { DEFAULT_SITE_CONFIG, DEFAULT_SITE_THEME, type SiteConfig, type SiteTheme, type FeatureStatus } from '@/lib/site-config';
import { compressImage, formatBytes } from '@/lib/media-compress';

interface Props {
  getAuthHeaders: () => Promise<HeadersInit>;
  onNotify: (msg: string) => void;
}

export default function AdminSiteStudio({ getAuthHeaders, onNotify }: Props) {
  const [config, setConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [saving, setSaving] = useState(false);
  const [previewDark, setPreviewDark] = useState(false);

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
          theme: config.theme || DEFAULT_SITE_THEME,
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
    { key: 'showCommunityChat', label: 'Community Chat (24h)' },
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

  // Client-side smart WebP/JPEG compression preserving crisp quality
  const handleImageUpload = async (memberId: string, file: File | undefined) => {
    if (!file) return;
    try {
      const result = await compressImage(file, 'team');
      setConfig((c) => ({
        ...c,
        team: c.team.map((t) => (t.id === memberId ? { ...t, image: result.dataUrl } : t)),
      }));
      onNotify(
        `Photo compressed (${formatBytes(result.originalBytes)} → ${formatBytes(result.compressedBytes)}) — click "Save All Changes" to publish.`
      );
    } catch (err: any) {
      onNotify(err?.message || 'Failed to process image.');
    }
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

      {/* Brand-Safe Theme Color Customizer */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-bold flex items-center gap-2 text-sm">
              <Palette className="h-4 w-4 text-blue-600" /> Brand Theme &amp; Accent Colors
            </h3>
            <p className="text-[11px] text-stone-500 mt-0.5">
              Applies live semantic accent tokens across Light &amp; Dark Mode. The official DreamSync logo is always protected and never altered.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setConfig((c) => ({ ...c, theme: { ...DEFAULT_SITE_THEME } }))}
            className="btn-outline !px-3.5 !py-1.5 text-xs shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset to Defaults
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {([
            { id: 'dreamsync-blue', label: 'DreamSync Blue (Default)', primary: '#2563EB', accent: '#10B981' },
            { id: 'growth-emerald', label: 'Growth Emerald', primary: '#059669', accent: '#2563EB' },
            { id: 'royal-violet', label: 'Royal Violet', primary: '#6D28D9', accent: '#10B981' },
            { id: 'midnight-slate', label: 'Midnight Slate', primary: '#334155', accent: '#2563EB' },
          ] as Array<{ id: SiteTheme['preset']; label: string; primary: string; accent: string }>).map((p) => {
            const active = (config.theme?.preset || 'dreamsync-blue') === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() =>
                  setConfig((c) => ({
                    ...c,
                    theme: { preset: p.id, primaryColor: p.primary, accentColor: p.accent },
                  }))
                }
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                  active ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                }`}
              >
                <span className="h-3.5 w-3.5 rounded-full border border-white/40 shadow-sm" style={{ backgroundColor: p.primary }} />
                <span className="h-3.5 w-3.5 rounded-full border border-white/40 shadow-sm" style={{ backgroundColor: p.accent }} />
                {p.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <label className="space-y-1 text-xs font-semibold text-stone-600">
            Primary Accent (Buttons &amp; Active Links)
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={config.theme?.primaryColor || DEFAULT_SITE_THEME.primaryColor}
                onChange={(e) =>
                  setConfig((c) => ({
                    ...c,
                    theme: {
                      preset: 'custom',
                      primaryColor: e.target.value,
                      accentColor: c.theme?.accentColor || DEFAULT_SITE_THEME.accentColor,
                    },
                  }))
                }
                className="h-10 w-12 rounded-lg border border-stone-200 cursor-pointer"
              />
              <input
                value={config.theme?.primaryColor || DEFAULT_SITE_THEME.primaryColor}
                onChange={(e) =>
                  setConfig((c) => ({
                    ...c,
                    theme: {
                      preset: 'custom',
                      primaryColor: e.target.value,
                      accentColor: c.theme?.accentColor || DEFAULT_SITE_THEME.accentColor,
                    },
                  }))
                }
                className="input-field !py-2 text-xs font-mono"
              />
            </div>
          </label>
          <label className="space-y-1 text-xs font-semibold text-stone-600">
            Secondary Growth Accent (Badges &amp; Highlights)
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={config.theme?.accentColor || DEFAULT_SITE_THEME.accentColor}
                onChange={(e) =>
                  setConfig((c) => ({
                    ...c,
                    theme: {
                      preset: 'custom',
                      primaryColor: c.theme?.primaryColor || DEFAULT_SITE_THEME.primaryColor,
                      accentColor: e.target.value,
                    },
                  }))
                }
                className="h-10 w-12 rounded-lg border border-stone-200 cursor-pointer"
              />
              <input
                value={config.theme?.accentColor || DEFAULT_SITE_THEME.accentColor}
                onChange={(e) =>
                  setConfig((c) => ({
                    ...c,
                    theme: {
                      preset: 'custom',
                      primaryColor: c.theme?.primaryColor || DEFAULT_SITE_THEME.primaryColor,
                      accentColor: e.target.value,
                    },
                  }))
                }
                className="input-field !py-2 text-xs font-mono"
              />
            </div>
          </label>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <div className="space-y-1.5 text-xs font-semibold text-stone-600">
            <span>Corner Radius</span>
            <div className="flex flex-wrap gap-2">
              {([
                { id: 'sharp', label: 'Sharp (8px)' },
                { id: 'rounded', label: 'Rounded (16px)' },
                { id: 'soft', label: 'Soft (24px)' },
              ] as const).map((r) => {
                const active = (config.theme?.radius || 'rounded') === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() =>
                      setConfig((c) => ({
                        ...c,
                        theme: {
                          ...(c.theme || DEFAULT_SITE_THEME),
                          radius: r.id,
                        },
                      }))
                    }
                    className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                      active ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                    }`}
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5 text-xs font-semibold text-stone-600">
            <span>Live Theme Preview</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPreviewDark(false)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition ${!previewDark ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-stone-200 bg-white text-stone-600'}`}
              >
                Light Mode
              </button>
              <button
                type="button"
                onClick={() => setPreviewDark(true)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition ${previewDark ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-stone-200 bg-white text-stone-600'}`}
              >
                Dark Mode
              </button>
            </div>
          </div>
        </div>

        {/* Live Appearance Preview Card */}
        <div
          className={`overflow-hidden border transition-all ${
            previewDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'ds-paper-light bg-[#FAFAF9] border-stone-200 text-stone-900'
          }`}
          style={{
            borderRadius: config.theme?.radius === 'sharp' ? '8px' : config.theme?.radius === 'soft' ? '24px' : '16px',
          }}
        >
          <div className={`flex items-center justify-between px-4 py-2.5 border-b ${previewDark ? 'bg-[#111827] border-slate-800' : 'bg-white border-stone-200'}`}>
            <span className="inline-flex items-center bg-white rounded-lg px-2 py-0.5">
              <img src="/logo/DreamSync-logo-original.png" alt="DreamSync" className="h-5 w-auto object-contain" />
            </span>
            <div className="flex items-center gap-2 text-[11px] font-bold">
              <span className={previewDark ? 'text-slate-300' : 'text-stone-600'}>Dashboard</span>
              <span
                className="ds-keep-white-text px-2.5 py-1 rounded-full text-white"
                style={{ backgroundColor: config.theme?.primaryColor || DEFAULT_SITE_THEME.primaryColor }}
              >
                Get Started
              </span>
            </div>
          </div>
          <div className="p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <span
                className="ds-keep-white-text inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full text-white"
                style={{ backgroundColor: config.theme?.accentColor || DEFAULT_SITE_THEME.accentColor }}
              >
                Live Preview
              </span>
              <p className={`text-sm font-extrabold ${previewDark ? 'text-white' : 'text-stone-900'}`}>
                Your AI Career Sanctuary
              </p>
              <p className={`text-[11px] ${previewDark ? 'text-slate-400' : 'text-stone-500'}`}>
                Official DreamSync logo stays unchanged across every theme.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span
                className="ds-keep-white-text px-3.5 py-1.5 rounded-full text-xs font-bold text-white"
                style={{ backgroundColor: config.theme?.primaryColor || DEFAULT_SITE_THEME.primaryColor }}
              >
                Primary
              </span>
              <span
                className={`px-3 py-1.5 rounded-full text-xs font-bold border ${
                  previewDark ? 'border-slate-700 text-slate-200 bg-slate-800' : 'border-stone-300 text-stone-700 bg-white'
                }`}
              >
                Secondary
              </span>
            </div>
          </div>
        </div>
      </section>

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
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label={`${feat.label} status`}
                  value={feat.status || (feat.maintenance ? 'MAINTENANCE' : feat.enabled ? 'LIVE' : 'DISABLED')}
                  onChange={(e) => {
                    const st = e.target.value as FeatureStatus;
                    setConfig((c) => ({
                      ...c,
                      features: c.features.map((f) =>
                        f.href === feat.href
                          ? {
                              ...f,
                              status: st,
                              enabled: st !== 'DISABLED',
                              maintenance: st === 'MAINTENANCE',
                            }
                          : f
                      ),
                    }));
                  }}
                  className="rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-bold"
                >
                  <option value="LIVE">LIVE</option>
                  <option value="BETA">BETA</option>
                  <option value="EXPERIMENTAL">EXPERIMENTAL</option>
                  <option value="COMING_SOON">COMING SOON</option>
                  <option value="PLANNED">PLANNED</option>
                  <option value="MAINTENANCE">MAINTENANCE</option>
                  <option value="DISABLED">DISABLED</option>
                </select>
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
