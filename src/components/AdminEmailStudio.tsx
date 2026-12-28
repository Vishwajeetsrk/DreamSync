'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Mail, Palette, Save, Send, Sparkles } from 'lucide-react';

interface EmailTemplate {
  id: 'welcome' | 'quota-alert' | 'support' | 'broadcast';
  subject: string;
  heading: string;
  body: string;
  ctaLabel: string;
  ctaUrl: string;
  footerText: string;
  brandColor: string;
  accentColor: string;
  fromName: string;
  fromEmail: string;
  logoUrl: string;
}

const DEFAULTS: Record<EmailTemplate['id'], EmailTemplate> = {
  welcome: {
    id: 'welcome',
    subject: 'Welcome to DreamSync — Your Career Sanctuary',
    heading: 'Welcome to DreamSync!',
    body: 'We are so glad you joined us.\nExplore your AI Career Roadmap, build an ATS-friendly resume, and check your progress anytime from your dashboard.',
    ctaLabel: 'Open My Dashboard',
    ctaUrl: 'https://dreamssync.vercel.app/dashboard',
    footerText: 'Sent with care by DreamSync · Empowering Indian students and youth.',
    brandColor: '#2563EB',
    accentColor: '#10B981',
    fromName: 'DreamSync',
    fromEmail: 'onboarding@resend.dev',
    logoUrl: 'https://dreamssync.vercel.app/DreamSynclogo.png',
  },
  'quota-alert': {
    id: 'quota-alert',
    subject: 'DreamSync Admin Alert: AI Provider Quota Reached',
    heading: 'AI Quota Threshold Triggered',
    body: 'One of your configured AI providers has reached its rate or quota limit.\nOpen the Admin Fix Center to review provider health and rotate or upgrade keys.',
    ctaLabel: 'Open Fix Center',
    ctaUrl: 'https://dreamssync.vercel.app/admin',
    footerText: 'Automated operational alert from DreamSync Admin Command Center.',
    brandColor: '#1C1917',
    accentColor: '#F59E0B',
    fromName: 'DreamSync Alerts',
    fromEmail: 'onboarding@resend.dev',
    logoUrl: 'https://dreamssync.vercel.app/DreamSynclogo.png',
  },
  support: {
    id: 'support',
    subject: 'We received your message — DreamSync Support',
    heading: 'Thanks for reaching out!',
    body: 'Our team has received your support request and will reply as soon as possible.\nIn the meantime, feel free to explore our free guides and career tools.',
    ctaLabel: 'Browse Guides',
    ctaUrl: 'https://dreamssync.vercel.app/blog',
    footerText: 'DreamSync Support Team · dreamsyncbangalore@gmail.com',
    brandColor: '#2563EB',
    accentColor: '#10B981',
    fromName: 'DreamSync Support',
    fromEmail: 'onboarding@resend.dev',
    logoUrl: 'https://dreamssync.vercel.app/DreamSynclogo.png',
  },
  broadcast: {
    id: 'broadcast',
    subject: 'New on DreamSync: Fresh Career Tools & Guides',
    heading: 'Something new is live for you',
    body: 'We just upgraded DreamSync with faster AI failover, an interactive onboarding tour, and our brand-new career blog.\nCheck it out today!',
    ctaLabel: 'Explore Updates',
    ctaUrl: 'https://dreamssync.vercel.app/blog',
    footerText: 'You received this update as a registered DreamSync member.',
    brandColor: '#2563EB',
    accentColor: '#8B5CF6',
    fromName: 'DreamSync',
    fromEmail: 'onboarding@resend.dev',
    logoUrl: 'https://dreamssync.vercel.app/DreamSynclogo.png',
  },
};

interface Props {
  getAuthHeaders: () => Promise<HeadersInit>;
  adminEmail: string;
  onNotify: (msg: string) => void;
}

export default function AdminEmailStudio({ getAuthHeaders, adminEmail, onNotify }: Props) {
  const [templates, setTemplates] = useState<Record<EmailTemplate['id'], EmailTemplate>>(DEFAULTS);
  const [activeId, setActiveId] = useState<EmailTemplate['id']>('welcome');
  const [testTo, setTestTo] = useState(adminEmail || '');
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);

  const loadTemplates = useCallback(async () => {
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/admin/email', { headers });
      if (res.ok) {
        const data = await res.json();
        setConfigured(Boolean(data.configured));
        if (data.templates && typeof data.templates === 'object') {
          setTemplates((prev) => ({
            welcome: { ...prev.welcome, ...(data.templates.welcome || {}) },
            'quota-alert': { ...prev['quota-alert'], ...(data.templates['quota-alert'] || {}) },
            support: { ...prev.support, ...(data.templates.support || {}) },
            broadcast: { ...prev.broadcast, ...(data.templates.broadcast || {}) },
          }));
        }
      }
    } catch {
      // ignore
    }
  }, [getAuthHeaders]);

  useEffect(() => {
    loadTemplates();
  }, [loadTemplates]);

  const current = templates[activeId];
  const updateField = <K extends keyof EmailTemplate>(key: K, val: EmailTemplate[K]) => {
    setTemplates((prev) => ({ ...prev, [activeId]: { ...prev[activeId], [key]: val } }));
  };

  const submit = async (action: 'save' | 'send_test') => {
    setBusy(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/admin/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ action, to: testTo || undefined, template: current }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        onNotify(data.error || 'Email action failed');
        return;
      }
      onNotify(action === 'send_test' ? `Test email sent to ${data.to}!` : 'Email template saved!');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold flex items-center gap-2">
            <Mail className="h-5 w-5 text-blue-600" /> Email Designer &amp; Studio
          </h2>
          <p className="text-xs text-stone-500">
            Customize colors, branding, copy, and CTA — live preview &amp; send real test emails via Resend.
            {configured === false && <span className="ml-2 font-bold text-amber-600">(Add RESEND_API_KEY in Vercel to send)</span>}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => submit('save')} disabled={busy} className="btn-outline !px-4 !py-2 text-xs">
            <Save className="h-4 w-4" /> Save Template
          </button>
          <button onClick={() => submit('send_test')} disabled={busy} className="btn-primary !px-4 !py-2 text-xs">
            <Send className="h-4 w-4" /> Send Test
          </button>
        </div>
      </div>

      {/* Template Picker */}
      <div className="flex flex-wrap gap-2">
        {(['welcome', 'quota-alert', 'support', 'broadcast'] as const).map((id) => (
          <button
            key={id}
            onClick={() => setActiveId(id)}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold capitalize border transition ${
              activeId === id
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-[var(--card-bg)] text-stone-600 border-[var(--border)] hover:bg-stone-50'
            }`}
          >
            {id.replace('-', ' ')}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Controls */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-5 space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-stone-400">
            <Palette className="h-4 w-4 text-blue-600" /> Brand Colors &amp; Sender
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1 text-xs font-semibold text-stone-600">
              Primary Color
              <div className="flex items-center gap-2">
                <input type="color" value={current.brandColor} onChange={(e) => updateField('brandColor', e.target.value)} className="h-9 w-10 rounded border border-stone-200 cursor-pointer" />
                <input value={current.brandColor} onChange={(e) => updateField('brandColor', e.target.value)} className="input-field !py-1.5 text-xs font-mono" />
              </div>
            </label>
            <label className="space-y-1 text-xs font-semibold text-stone-600">
              Accent Color
              <div className="flex items-center gap-2">
                <input type="color" value={current.accentColor} onChange={(e) => updateField('accentColor', e.target.value)} className="h-9 w-10 rounded border border-stone-200 cursor-pointer" />
                <input value={current.accentColor} onChange={(e) => updateField('accentColor', e.target.value)} className="input-field !py-1.5 text-xs font-mono" />
              </div>
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input value={current.fromName} onChange={(e) => updateField('fromName', e.target.value)} placeholder="From Name" className="input-field text-xs" />
            <input value={current.fromEmail} onChange={(e) => updateField('fromEmail', e.target.value)} placeholder="From Email (onboarding@resend.dev)" className="input-field text-xs" />
          </div>
          <input value={current.logoUrl} onChange={(e) => updateField('logoUrl', e.target.value)} placeholder="Logo URL (https://...)" className="input-field text-xs" />
          <input value={current.subject} onChange={(e) => updateField('subject', e.target.value)} placeholder="Email Subject" className="input-field text-sm font-semibold" />
          <input value={current.heading} onChange={(e) => updateField('heading', e.target.value)} placeholder="Email Heading" className="input-field text-sm font-bold" />
          <textarea value={current.body} onChange={(e) => updateField('body', e.target.value)} rows={4} placeholder="Email body copy..." className="input-field text-sm" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input value={current.ctaLabel} onChange={(e) => updateField('ctaLabel', e.target.value)} placeholder="Button Label" className="input-field text-xs" />
            <input value={current.ctaUrl} onChange={(e) => updateField('ctaUrl', e.target.value)} placeholder="Button URL (https://...)" className="input-field text-xs" />
          </div>
          <input value={current.footerText} onChange={(e) => updateField('footerText', e.target.value)} placeholder="Footer text" className="input-field text-xs" />
          <div className="pt-2 border-t border-stone-100">
            <label className="block text-xs font-bold text-stone-600 mb-1">Test Recipient Email</label>
            <input value={testTo} onChange={(e) => setTestTo(e.target.value)} placeholder="you@example.com" className="input-field text-xs" />
          </div>
        </div>

        {/* Live Visual Preview */}
        <div className="rounded-2xl border border-[var(--border)] bg-stone-100 p-4 sm:p-6 space-y-3">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-stone-500">
            <Sparkles className="h-3.5 w-3.5 text-blue-600" /> Live Email Preview
          </div>
          <div className="ds-paper-light rounded-3xl bg-white border border-stone-200 overflow-hidden shadow-md">
            <div style={{ backgroundColor: current.brandColor }} className="p-6 text-center">
              {current.logoUrl ? (
                <img src={current.logoUrl} alt={current.fromName} className="ds-logo-frame h-9 mx-auto bg-white px-3 py-1 rounded-lg object-contain" />
              ) : (
                <span className="ds-keep-white-text text-white font-extrabold text-lg">{current.fromName}</span>
              )}
            </div>
            <div className="p-6 sm:p-8 space-y-4">
              <div style={{ backgroundColor: current.accentColor }} className="h-1 w-12 rounded-full" />
              <h3 className="text-xl font-extrabold text-stone-900">{current.heading}</h3>
              <p className="text-sm text-stone-600 whitespace-pre-line leading-relaxed">{current.body}</p>
              {current.ctaLabel && (
                <span style={{ backgroundColor: current.brandColor }} className="ds-keep-white-text inline-block rounded-full px-6 py-3 text-xs font-bold text-white">
                  {current.ctaLabel}
                </span>
              )}
            </div>
            <div className="border-t border-stone-100 px-6 py-4 text-[11px] text-stone-400">
              {current.footerText}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
