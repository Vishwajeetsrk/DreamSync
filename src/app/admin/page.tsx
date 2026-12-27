'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Database,
  Download,
  GripVertical,
  KeyRound,
  Lightbulb,
  Plus,
  RefreshCw,
  Search,
  Shield,
  Sliders,
  Users,
  XCircle,
  FileText,
  Plug,
  Sparkles,
  BookOpen,
  Mail,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';
import AdminBlogStudio from '@/components/AdminBlogStudio';
import AdminEmailStudio from '@/components/AdminEmailStudio';
import AdminCommunityStudio from '@/components/AdminCommunityStudio';
import AdminSiteStudio from '@/components/AdminSiteStudio';
import AdminFeedbackStudio from '@/components/AdminFeedbackStudio';
import { signIn as nextAuthSignIn } from 'next-auth/react';

type Tab = 'overview' | 'users' | 'feedback' | 'blog' | 'email' | 'community' | 'site' | 'health' | 'skills' | 'connectors' | 'audit' | 'tips';

interface HealthPayload {
  checkedAt: string;
  services: {
    supabase: { ok: boolean; configured: boolean; latencyMs: number; error?: string };
    redis: { ok: boolean; configured: boolean; latencyMs: number; error?: string };
    firebase: { ok: boolean; configured: boolean; latencyMs: number; error?: string };
    aiProviders: Array<{
      name: string;
      configured: boolean;
      lastOk: boolean | null;
      lastLatencyMs: number | null;
      lastError?: string;
    }>;
  };
  connectors: Array<{
    id: string;
    name: string;
    category: string;
    description: string;
    status: string;
    detail: string;
    scopes?: string[];
    redirectUri?: string;
  }>;
  creditAlerts: Array<{
    userId: string;
    level: string;
    usedPercent: number;
    remaining: number;
    timestamp: string;
  }>;
  issues: Array<{
    id: string;
    severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
    service: string;
    title: string;
    cause: string;
    impact: string;
    remediation: string;
  }>;
}

interface AdminUser {
  id: string;
  email: string | null;
  name: string | null;
  role: 'user' | 'creator' | 'admin' | 'super_admin';
  suspended: boolean;
  creditBalance: number;
  usedThisMonth: number;
  source: 'supabase' | 'firebase';
  providers?: string[];
  createdAt: string | null;
}

interface SkillItem {
  id: string;
  name: string;
  category: string;
  description: string;
  persona: string;
  systemPrompt: string;
  creditCost: number;
  enabled: boolean;
  outputFormats: string[];
}

interface AuditLog {
  id: string;
  actorEmail: string | null;
  actorId: string;
  action: string;
  entity: string;
  createdAt: string;
}

const DEFAULT_WIDGET_ORDER = ['issues', 'users-count', 'ai-providers', 'services'];

export default function AdminCommandCenterPage() {
  const { user, loading: authLoading } = useAuth();
  const [tab, setTab] = useState<Tab>('overview');
  const [health, setHealth] = useState<HealthPayload | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [usersMessage, setUsersMessage] = useState<string | null>(null);
  const [skills, setSkills] = useState<SkillItem[]>([]);
  const [editingSkillId, setEditingSkillId] = useState<string | null>(null);
  const [skillDraft, setSkillDraft] = useState<{ systemPrompt: string; creditCost: number }>({ systemPrompt: '', creditCost: 2 });
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [widgetOrder, setWidgetOrder] = useState<string[]>(DEFAULT_WIDGET_ORDER);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('ds_admin_widget_order');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length === DEFAULT_WIDGET_ORDER.length) {
          setWidgetOrder(parsed);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const getAuthHeaders = useCallback(async (forceRefresh = false): Promise<HeadersInit> => {
    if (user && typeof user.getIdToken === 'function') {
      const token = await user.getIdToken(forceRefresh);
      return { Authorization: `Bearer ${token}` };
    }
    return {};
  }, [user]);

  const loadDiagnostics = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      let headers = await getAuthHeaders(false);
      let [hRes, sRes, aRes, uRes] = await Promise.all([
        fetch('/api/admin/health', { headers }),
        fetch('/api/skills', { headers }),
        fetch('/api/admin/audit', { headers }),
        fetch(`/api/admin/users${userSearch ? `?q=${encodeURIComponent(userSearch)}` : ''}`, { headers }),
      ]);

      // Retry once with a fresh Firebase ID token if a cached token returned 401
      if (hRes.status === 401 && user && typeof user.getIdToken === 'function') {
        headers = await getAuthHeaders(true);
        [hRes, sRes, aRes, uRes] = await Promise.all([
          fetch('/api/admin/health', { headers }),
          fetch('/api/skills', { headers }),
          fetch('/api/admin/audit', { headers }),
          fetch(`/api/admin/users${userSearch ? `?q=${encodeURIComponent(userSearch)}` : ''}`, { headers }),
        ]);
      }

      if (hRes.status === 401 || hRes.status === 403) {
        const errBody = await hRes.json().catch(() => ({}));
        const reason = errBody?.message || errBody?.error || `HTTP ${hRes.status}`;
        setErrorMsg(`Administrator access denied (${hRes.status}): ${reason}`);
        return;
      }

      if (hRes.ok) {
        setHealth(await hRes.json());
      } else {
        setErrorMsg(`Health diagnostic returned HTTP ${hRes.status}`);
      }

      if (sRes.ok) {
        const sData = await sRes.json();
        setSkills(sData.skills || []);
      }

      if (aRes.ok) {
        const aData = await aRes.json();
        setAuditLogs(aData.logs || []);
      }

      if (uRes.ok) {
        const uData = await uRes.json();
        setUsers(uData.users || []);
        setUsersMessage(uData.message || null);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load admin diagnostics');
    } finally {
      setLoading(false);
    }
  }, [getAuthHeaders, userSearch]);

  useEffect(() => {
    if (!authLoading && user) {
      loadDiagnostics();
    }
  }, [authLoading, user, loadDiagnostics]);

  const toggleSkill = async (skill: SkillItem) => {
    const headers = await getAuthHeaders();
    const res = await fetch('/api/skills', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify({ id: skill.id, enabled: !skill.enabled }),
    });
    if (res.ok) {
      const data = await res.json();
      setSkills((prev) => prev.map((s) => (s.id === skill.id ? data.skill : s)));
      showToast(`${skill.name} ${data.skill.enabled ? 'enabled' : 'disabled'}`);
    } else {
      showToast('Failed to update skill');
    }
  };

  const saveSkillEdit = async (skillId: string) => {
    const headers = await getAuthHeaders();
    const res = await fetch('/api/skills', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify({
        id: skillId,
        systemPrompt: skillDraft.systemPrompt,
        creditCost: Number(skillDraft.creditCost),
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setSkills((prev) => prev.map((s) => (s.id === skillId ? data.skill : s)));
      setEditingSkillId(null);
      showToast('Skill prompt & credit cost saved!');
    } else {
      const err = await res.json().catch(() => ({}));
      showToast(err.details || err.error || 'Failed to save skill');
    }
  };

  const updateUser = async (userId: string, patch: { role?: AdminUser['role']; suspended?: boolean; grantCredits?: number }) => {
    const headers = await getAuthHeaders();
    const res = await fetch('/api/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify({ userId, ...patch }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(data.error || 'Failed to update user');
      return;
    }
    showToast('User updated & logged to audit trail');
    loadDiagnostics();
  };

  const exportUsersCsv = () => {
    const header = ['id', 'email', 'name', 'role', 'suspended', 'creditBalance', 'usedThisMonth', 'source', 'createdAt'];
    const rows = users.map((u) =>
      header.map((k) => `"${String(u[k as keyof AdminUser] ?? '').replace(/"/g, '""')}"`).join(',')
    );
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dreamsync-users-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDrop = (targetId: string) => {
    if (!draggingId || draggingId === targetId) return;
    const next = [...widgetOrder];
    const fromIdx = next.indexOf(draggingId);
    const toIdx = next.indexOf(targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    next.splice(fromIdx, 1);
    next.splice(toIdx, 0, draggingId);
    setWidgetOrder(next);
    setDraggingId(null);
    try {
      localStorage.setItem('ds_admin_widget_order', JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const statusBadge = (ok: boolean, configured: boolean) => {
    if (!configured) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 border border-amber-200">
          <AlertTriangle className="h-3.5 w-3.5" /> Not Configured
        </span>
      );
    }
    if (ok) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="h-3.5 w-3.5" /> Healthy
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 border border-rose-200">
        <XCircle className="h-3.5 w-3.5" /> Failing
      </span>
    );
  };

  const severityStyle = (sev: string) => {
    switch (sev) {
      case 'CRITICAL':
        return 'bg-rose-100 text-rose-800 border-rose-200';
      case 'HIGH':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'MEDIUM':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-stone-200 border-t-blue-600" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-xl mx-auto my-20 rounded-3xl border border-[var(--border)] bg-[var(--card-bg)] p-10 text-center space-y-5">
        <Shield className="h-12 w-12 mx-auto text-blue-600" />
        <h1 className="text-2xl font-bold">Admin Command Center</h1>
        <p className="text-sm text-stone-500">
          Sign in with your verified administrator account (<code className="bg-stone-100 px-1.5 py-0.5 rounded">ADMIN_EMAILS</code>) via <strong>Google</strong>, <strong>GitHub</strong>, or Email/Password.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/login" className="btn-primary">Sign In</Link>
        </div>
      </div>
    );
  }

  const tabs: Array<{ id: Tab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', label: 'Overview', icon: Sliders },
    { id: 'users', label: 'Users & Roles', icon: Users },
    { id: 'feedback', label: 'Feedback', icon: FileText },
    { id: 'blog', label: 'Blog Studio', icon: BookOpen },
    { id: 'email', label: 'Email Studio', icon: Mail },
    { id: 'community', label: 'Community & Jobs', icon: Plug },
    { id: 'site', label: 'Site & CMS', icon: Sliders },
    { id: 'health', label: 'Fix Center', icon: Activity },
    { id: 'skills', label: 'AI Skills', icon: Sparkles },
    { id: 'connectors', label: 'Connectors', icon: Plug },
    { id: 'audit', label: 'Audit Logs', icon: FileText },
    { id: 'tips', label: 'Setup & Tips', icon: Lightbulb },
  ];

  const renderWidget = (id: string) => {
    if (id === 'issues') {
      return (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-6 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-400">Open Issues</span>
            <GripVertical className="h-4 w-4 text-stone-300 cursor-grab" />
          </div>
          <p className="text-3xl font-extrabold">{health ? health.issues.length : '—'}</p>
          <p className="text-xs text-stone-500">
            {health ? `${health.issues.filter((i) => i.severity === 'CRITICAL').length} critical` : 'Not enough data yet'}
          </p>
        </div>
      );
    }
    if (id === 'users-count') {
      return (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-6 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-400">Users Loaded</span>
            <GripVertical className="h-4 w-4 text-stone-300 cursor-grab" />
          </div>
          <p className="text-3xl font-extrabold">{health ? users.length : '—'}</p>
          <p className="text-xs text-stone-500">{usersMessage ? 'DB setup pending' : 'Live from DB'}</p>
        </div>
      );
    }
    if (id === 'ai-providers') {
      const total = health ? health.services.aiProviders.length : 4;
      const configured = health ? health.services.aiProviders.filter((p) => p.configured).length : 0;
      return (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-6 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-400">AI Providers</span>
            <GripVertical className="h-4 w-4 text-stone-300 cursor-grab" />
          </div>
          <p className="text-3xl font-extrabold">{health ? `${configured}/${total}` : '—'}</p>
          <p className="text-xs text-stone-500">Groq → Gemini → OpenRouter → OpenAI</p>
        </div>
      );
    }
    const healthy = health
      ? [health.services.supabase, health.services.redis, health.services.firebase].filter((s) => s.ok).length
      : 0;
    return (
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-6 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-stone-400">Core Services</span>
          <GripVertical className="h-4 w-4 text-stone-300 cursor-grab" />
        </div>
        <p className="text-3xl font-extrabold">{health ? `${healthy}/3` : '—'}</p>
        <p className="text-xs text-stone-500">Supabase, Redis, Firebase</p>
      </div>
    );
  };

  return (
    <div className="py-8 space-y-8 max-w-7xl mx-auto overflow-x-hidden">
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[10000] rounded-xl bg-stone-900 text-white px-5 py-3 text-sm font-semibold shadow-lg">
          {toast}
        </div>
      )}

      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-blue-600">Operations Console</p>
          <h1 className="text-3xl font-extrabold tracking-tight">Admin Command Center</h1>
          <p className="text-sm text-stone-500">Real diagnostics, user management, AI skills, connectors, and zero fake data.</p>
        </div>
        <button
          onClick={loadDiagnostics}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--card-bg)] px-4 py-2.5 text-sm font-semibold hover:bg-stone-50 transition disabled:opacity-50 min-h-[44px]"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Run Live Diagnostics
        </button>
      </header>

      {errorMsg && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Access / Diagnostic Error</p>
            <p>{errorMsg}</p>
          </div>
        </div>
      )}

      <nav aria-label="Admin sections" className="flex flex-wrap gap-2 border-b border-[var(--border)] pb-3">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition min-h-[44px] ${
                active
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-[var(--card-bg)] border border-[var(--border)] text-stone-600 hover:bg-stone-50'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </nav>

      {/* OVERVIEW */}
      {tab === 'overview' && (
        <section className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {widgetOrder.map((id) => (
              <div
                key={id}
                draggable
                onDragStart={() => setDraggingId(id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDrop(id)}
                className="transition active:scale-[0.99]"
              >
                {renderWidget(id)}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-6 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold"><Database className="h-4 w-4 text-blue-600" /> Supabase DB</div>
                {health ? statusBadge(health.services.supabase.ok, health.services.supabase.configured) : <span className="text-xs text-stone-400">—</span>}
              </div>
              <p className="text-xs text-stone-500">{health ? `Latency: ${health.services.supabase.latencyMs}ms` : 'Run diagnostics to check.'}</p>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-6 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold"><Cpu className="h-4 w-4 text-blue-600" /> Upstash Redis</div>
                {health ? statusBadge(health.services.redis.ok, health.services.redis.configured) : <span className="text-xs text-stone-400">—</span>}
              </div>
              <p className="text-xs text-stone-500">{health ? `Latency: ${health.services.redis.latencyMs}ms` : 'Run diagnostics to check.'}</p>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-6 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold"><KeyRound className="h-4 w-4 text-blue-600" /> Firebase Admin</div>
                {health ? statusBadge(health.services.firebase.ok, health.services.firebase.configured) : <span className="text-xs text-stone-400">—</span>}
              </div>
              <p className="text-xs text-stone-500">{health ? `Latency: ${health.services.firebase.latencyMs}ms` : 'Run diagnostics to check.'}</p>
            </div>
          </div>
        </section>
      )}

      {/* USERS & ROLES */}
      {tab === 'users' && (
        <section className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400">Total Users</p>
              <p className="text-2xl font-extrabold text-stone-900">{users.length}</p>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400">Total AI Credits Available</p>
              <p className="text-2xl font-extrabold text-blue-600">{users.reduce((sum, u) => sum + (u.creditBalance || 0), 0)}</p>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400">Total AI Credits Used</p>
              <p className="text-2xl font-extrabold text-emerald-600">{users.reduce((sum, u) => sum + (u.usedThisMonth || 0), 0)}</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search by email, name, or user ID..."
                className="input-field !pl-10 !py-2.5 text-sm"
              />
            </div>
            <button
              onClick={exportUsersCsv}
              disabled={users.length === 0}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--card-bg)] px-4 py-2.5 text-sm font-semibold hover:bg-stone-50 disabled:opacity-40 min-h-[44px]"
            >
              <Download className="h-4 w-4" /> Export CSV
            </button>
          </div>

          {usersMessage && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">{usersMessage}</div>
          )}

          <div className="hidden md:block rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border)] bg-stone-50/70 text-xs uppercase text-stone-500">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Credits</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold">{u.name || 'Unnamed'}</p>
                      <p className="text-xs text-stone-500">{u.email || u.id}</p>
                      {u.providers && u.providers.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {u.providers.map((p) => (
                            <span key={p} className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-blue-700">
                              {p}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs uppercase font-bold text-stone-500">{u.source}</td>
                    <td className="px-4 py-3">
                      <select
                        value={u.role}
                        aria-label={`Role for ${u.email || u.id}`}
                        onChange={(e) => updateUser(u.id, { role: e.target.value as AdminUser['role'] })}
                        className="rounded-lg border border-[var(--border)] bg-white px-2.5 py-1.5 text-xs font-semibold"
                      >
                        <option value="user">user</option>
                        <option value="creator">creator</option>
                        <option value="admin">admin</option>
                        <option value="super_admin">super_admin</option>
                      </select>
                    </td>
                    <td className="px-4 py-3 text-xs font-mono">
                      {u.creditBalance} left ({u.usedThisMonth} used)
                    </td>
                    <td className="px-4 py-3 flex flex-wrap gap-2">
                      <button
                        onClick={() => updateUser(u.id, { grantCredits: 50 })}
                        className="inline-flex items-center gap-1 rounded-lg bg-blue-50 text-blue-700 px-2.5 py-1.5 text-xs font-bold hover:bg-blue-100"
                      >
                        <Plus className="h-3 w-3" /> 50 Credits
                      </button>
                      <button
                        onClick={() => updateUser(u.id, { suspended: !u.suspended })}
                        className={`rounded-lg px-2.5 py-1.5 text-xs font-bold ${
                          u.suspended ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {u.suspended ? 'Unsuspend' : 'Suspend'}
                      </button>
                    </td>
                  </tr>
                ))}
                {users.length === 0 && (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-stone-500">Not enough data yet — no users found.</td></tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="md:hidden space-y-3">
            {users.map((u) => (
              <div key={u.id} className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-4 space-y-3">
                <div>
                  <p className="font-bold">{u.name || 'Unnamed'}</p>
                  <p className="text-xs text-stone-500">{u.email || u.id}</p>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="uppercase font-bold text-stone-400">{u.source}</span>
                  <span className="font-mono">{u.creditBalance} credits</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <select
                    value={u.role}
                    aria-label={`Role for ${u.email || u.id}`}
                    onChange={(e) => updateUser(u.id, { role: e.target.value as AdminUser['role'] })}
                    className="rounded-lg border border-[var(--border)] bg-white px-2.5 py-2 text-xs font-semibold"
                  >
                    <option value="user">user</option>
                    <option value="creator">creator</option>
                    <option value="admin">admin</option>
                    <option value="super_admin">super_admin</option>
                  </select>
                  <button
                    onClick={() => updateUser(u.id, { grantCredits: 50 })}
                    className="rounded-lg bg-blue-50 text-blue-700 px-3 py-2 text-xs font-bold"
                  >
                    +50 Credits
                  </button>
                  <button
                    onClick={() => updateUser(u.id, { suspended: !u.suspended })}
                    className={`rounded-lg px-3 py-2 text-xs font-bold ${
                      u.suspended ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                    }`}
                  >
                    {u.suspended ? 'Unsuspend' : 'Suspend'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* FEEDBACK, BUGS & CREDIT REQUESTS */}
      {tab === 'feedback' && (
        <AdminFeedbackStudio getAuthHeaders={() => getAuthHeaders(false)} onNotify={showToast} />
      )}

      {/* BLOG STUDIO */}
      {tab === 'blog' && (
        <AdminBlogStudio getAuthHeaders={() => getAuthHeaders(false)} onNotify={showToast} />
      )}

      {/* EMAIL STUDIO */}
      {tab === 'email' && (
        <AdminEmailStudio
          getAuthHeaders={() => getAuthHeaders(false)}
          adminEmail={user?.email || ''}
          onNotify={showToast}
        />
      )}

      {/* COMMUNITY & JOBS STUDIO */}
      {tab === 'community' && (
        <AdminCommunityStudio getAuthHeaders={() => getAuthHeaders(false)} onNotify={showToast} />
      )}

      {/* SITE & CMS STUDIO */}
      {tab === 'site' && (
        <AdminSiteStudio getAuthHeaders={() => getAuthHeaders(false)} onNotify={showToast} />
      )}

      {/* FIX CENTER */}
      {tab === 'health' && (
        <section className="space-y-4">
          {!health && !loading && (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-10 text-center text-sm text-stone-500">
              Not enough data yet. Click &ldquo;Run Live Diagnostics&rdquo; to inspect services.
            </div>
          )}
          {health && health.issues.length === 0 && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-emerald-800 flex items-center gap-3">
              <CheckCircle2 className="h-6 w-6" />
              <div>
                <p className="font-bold">All checked services responded cleanly</p>
                <p className="text-xs">Last verified: {new Date(health.checkedAt).toLocaleString()}</p>
              </div>
            </div>
          )}
          {health?.issues.map((issue) => (
            <div key={issue.id} className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-bold text-base">{issue.title}</h3>
                <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${severityStyle(issue.severity)}`}>{issue.severity}</span>
              </div>
              <p className="text-xs font-semibold text-stone-500">Service: {issue.service}</p>
              <p className="text-sm text-stone-600"><span className="font-semibold">Cause:</span> {issue.cause}</p>
              <p className="text-sm text-stone-600"><span className="font-semibold">Impact:</span> {issue.impact}</p>
              <p className="text-sm text-blue-700"><span className="font-semibold">Remediation:</span> {issue.remediation}</p>
            </div>
          ))}
        </section>
      )}

      {/* AI SKILLS */}
      {tab === 'skills' && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {skills.map((skill) => {
            const isEditing = editingSkillId === skill.id;
            return (
              <div key={skill.id} className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-6 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600">{skill.category}</span>
                    <h3 className="font-bold text-lg">{skill.name}</h3>
                    <p className="text-sm text-stone-500 mt-1">{skill.description}</p>
                  </div>
                  <button
                    onClick={() => toggleSkill(skill)}
                    aria-label={`Toggle ${skill.name}`}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-bold border transition min-h-[36px] ${
                      skill.enabled ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-stone-100 text-stone-600 border-stone-200'
                    }`}
                  >
                    {skill.enabled ? 'Enabled' : 'Disabled'}
                  </button>
                </div>

                {isEditing ? (
                  <div className="space-y-3 pt-2 border-t border-stone-100">
                    <label className="block text-xs font-bold text-stone-600">System Prompt</label>
                    <textarea
                      rows={4}
                      value={skillDraft.systemPrompt}
                      onChange={(e) => setSkillDraft((d) => ({ ...d, systemPrompt: e.target.value }))}
                      className="input-field text-xs"
                    />
                    <div className="flex items-center gap-3">
                      <label className="text-xs font-bold text-stone-600">Credits / call:</label>
                      <input
                        type="number"
                        min={1}
                        max={50}
                        value={skillDraft.creditCost}
                        onChange={(e) => setSkillDraft((d) => ({ ...d, creditCost: Number(e.target.value) }))}
                        className="input-field !w-24 !py-1.5 text-xs"
                      />
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => saveSkillEdit(skill.id)} className="btn-primary !px-4 !py-2 text-xs">Save</button>
                      <button onClick={() => setEditingSkillId(null)} className="btn-outline !px-4 !py-2 text-xs">Cancel</button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap gap-2">
                      <span className="rounded-lg bg-stone-100 px-2.5 py-1 font-medium">Cost: {skill.creditCost} credits</span>
                      {skill.outputFormats.map((f) => (
                        <span key={f} className="rounded-lg bg-blue-50 text-blue-700 px-2.5 py-1 font-medium">{f}</span>
                      ))}
                    </div>
                    <button
                      onClick={() => {
                        setEditingSkillId(skill.id);
                        setSkillDraft({ systemPrompt: skill.systemPrompt, creditCost: skill.creditCost });
                      }}
                      className="btn-outline !px-3 !py-1.5 text-xs"
                    >
                      Edit Skill
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </section>
      )}

      {/* CONNECTORS */}
      {tab === 'connectors' && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(health?.connectors || []).map((c) => {
            const isEmailReady = c.id === 'email-resend' && c.detail.includes('Env key detected');
            const liveStatus =
              c.id === 'supabase' && health?.services.supabase.ok
                ? 'HEALTHY'
                : c.id === 'redis' && health?.services.redis.ok
                  ? 'HEALTHY'
                  : isEmailReady
                    ? 'CONFIGURED'
                    : c.status;
            const liveDetail =
              c.id === 'supabase' && health?.services.supabase.ok
                ? `Live ping passed (${health.services.supabase.latencyMs}ms).`
                : c.id === 'redis' && health?.services.redis.ok
                  ? `Live ping passed (${health.services.redis.latencyMs}ms).`
                  : isEmailReady
                    ? 'RESEND_API_KEY active — test delivery anytime in Email Studio.'
                    : c.detail;
            const canOAuthConnect = c.id === 'google-drive' || c.id === 'github';

            return (
              <div key={c.id} className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-6 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold">{c.name}</h3>
                    <p className="text-xs text-stone-500">{c.description}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold border ${
                    liveStatus === 'CONNECTED' || liveStatus === 'HEALTHY'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : liveStatus === 'CONFIGURED'
                        ? 'bg-blue-50 text-blue-700 border-blue-200'
                        : liveStatus === 'NOT_CONFIGURED'
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-stone-100 text-stone-600 border-stone-200'
                  }`}>{liveStatus}</span>
                </div>
                <p className="text-xs text-stone-600">{liveDetail}</p>
                {c.redirectUri && <p className="text-[11px] font-mono text-stone-500 break-all">Redirect: {c.redirectUri}</p>}
                {c.scopes && c.scopes.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {c.scopes.map((s) => (
                      <span key={s} className="rounded bg-stone-100 px-2 py-0.5 text-[10px] font-mono text-stone-600">{s}</span>
                    ))}
                  </div>
                )}
                {canOAuthConnect && c.status !== 'NOT_CONFIGURED' && (
                  <button
                    onClick={() => nextAuthSignIn(c.id === 'google-drive' ? 'google' : 'github', { callbackUrl: '/admin' })}
                    className="btn-outline !px-4 !py-2 text-xs"
                  >
                    Connect {c.id === 'google-drive' ? 'Google' : 'GitHub'}
                  </button>
                )}
              </div>
            );
          })}
        </section>
      )}

      {/* AUDIT LOGS */}
      {tab === 'audit' && (
        <section>
          <div className="hidden md:block rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border)] bg-stone-50/70 text-xs uppercase text-stone-500">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Actor</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Entity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-4 py-3 text-xs text-stone-500 whitespace-nowrap">{new Date(log.createdAt).toLocaleString()}</td>
                    <td className="px-4 py-3 text-xs">{log.actorEmail || log.actorId}</td>
                    <td className="px-4 py-3 font-mono text-xs">{log.action}</td>
                    <td className="px-4 py-3 font-mono text-xs text-stone-500">{log.entity}</td>
                  </tr>
                ))}
                {auditLogs.length === 0 && (
                  <tr><td colSpan={4} className="px-4 py-8 text-center text-stone-500">No audit entries recorded yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="md:hidden space-y-3">
            {auditLogs.map((log) => (
              <div key={log.id} className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-4 space-y-1">
                <p className="font-mono text-xs font-bold">{log.action}</p>
                <p className="text-xs text-stone-600">{log.actorEmail || log.actorId}</p>
                <p className="text-xs text-stone-500">{log.entity}</p>
                <p className="text-[11px] text-stone-400">{new Date(log.createdAt).toLocaleString()}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* SETUP & UPGRADE TIPS */}
      {tab === 'tips' && (
        <section className="space-y-4">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-6 space-y-4">
            <h2 className="font-bold text-lg">Production Launch Checklist</h2>
            <ul className="space-y-3 text-sm text-stone-600">
              <li><strong>1. Firebase Admin Env:</strong> Set <code className="bg-stone-100 px-1.5 py-0.5 rounded">FIREBASE_PROJECT_ID</code>, <code className="bg-stone-100 px-1.5 py-0.5 rounded">FIREBASE_CLIENT_EMAIL</code>, and <code className="bg-stone-100 px-1.5 py-0.5 rounded">FIREBASE_PRIVATE_KEY</code> in Vercel.</li>
              <li><strong>2. Bootstrap Super Admin:</strong> Set <code className="bg-stone-100 px-1.5 py-0.5 rounded">ADMIN_EMAILS</code> with your email so you always retain access to <code className="bg-stone-100 px-1.5 py-0.5 rounded">/admin</code>.</li>
              <li><strong>3. Firebase OAuth Authorized Domains:</strong> Add <code className="bg-stone-100 px-1.5 py-0.5 rounded">dreamssync.vercel.app</code> and enable Google &amp; GitHub providers in Firebase Authentication.</li>
              <li><strong>4. Supabase SQL Schema:</strong> Execute <code className="bg-stone-100 px-1.5 py-0.5 rounded">supabase/migrations/001_init_dreamsync.sql</code> in Supabase SQL Editor to persist profiles, audit logs, and credits with RLS.</li>
              <li><strong>5. Transactional Email:</strong> Add <code className="bg-stone-100 px-1.5 py-0.5 rounded">RESEND_API_KEY</code> to unlock automated receipts, password/support notifications, and quota alerts.</li>
            </ul>
          </div>
        </section>
      )}
    </div>
  );
}
