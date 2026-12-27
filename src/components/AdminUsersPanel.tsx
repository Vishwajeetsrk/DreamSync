'use client';

import React, { useMemo, useState } from 'react';
import {
  Copy,
  Download,
  GitMerge,
  KeyRound,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';

export interface AdminUserItem {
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

interface Props {
  users: AdminUserItem[];
  userSearch: string;
  setUserSearch: (val: string) => void;
  usersMessage: string | null;
  exportUsersCsv: () => void;
  updateUser: (
    userId: string,
    payload: {
      name?: string;
      email?: string;
      role?: AdminUserItem['role'];
      suspended?: boolean;
      grantCredits?: number;
    }
  ) => Promise<void>;
  getAuthHeaders: () => Promise<HeadersInit>;
  onReload: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export default function AdminUsersPanel({
  users,
  userSearch,
  setUserSearch,
  usersMessage,
  exportUsersCsv,
  updateUser,
  getAuthHeaders,
  onReload,
  onNotify,
}: Props) {
  const [showAdd, setShowAdd] = useState(false);
  const [addEmail, setAddEmail] = useState('');
  const [addName, setAddName] = useState('');
  const [addRole, setAddRole] = useState<AdminUserItem['role']>('user');
  const [addPassword, setAddPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [generatedLink, setGeneratedLink] = useState<{ label: string; link: string } | null>(null);

  // Edit modal
  const [editing, setEditing] = useState<AdminUserItem | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editRole, setEditRole] = useState<AdminUserItem['role']>('user');
  const [editCredits, setEditCredits] = useState('');

  // Merge modal
  const [mergingSource, setMergingSource] = useState<AdminUserItem | null>(null);
  const [mergeTargetId, setMergeTargetId] = useState('');

  // Reset Password modal
  const [resetUser, setResetUser] = useState<AdminUserItem | null>(null);
  const [newPassword, setNewPassword] = useState('');

  // Delete 2-step confirm
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Auto-detect likely duplicate accounts (e.g. "vishwajeet" vs "VishwaJeet" / "vishwajeet srk", "Anand" vs "Anand Biniya")
  const duplicateSuggestions = useMemo(() => {
    const suggestions: Array<{ primary: AdminUserItem; secondary: AdminUserItem; reason: string }> = [];
    const seen = new Set<string>();
    const norm = (s: string | null) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

    for (const a of users) {
      if (!a.email) continue; // Prefer accounts with email as primary
      const na = norm(a.name);
      if (na.length < 4) continue;
      for (const b of users) {
        if (a.id === b.id) continue;
        const pairKey = [a.id, b.id].sort().join(':');
        if (seen.has(pairKey)) continue;
        const nb = norm(b.name);
        if (!nb || nb === 'unnamed') continue;
        const nameMatch = na === nb || na.includes(nb) || nb.includes(na);
        if (nameMatch && !b.email) {
          seen.add(pairKey);
          suggestions.push({
            primary: a,
            secondary: b,
            reason: `Similar name (${a.name} ↔ ${b.name}) and secondary has no email`,
          });
        }
      }
    }
    return suggestions;
  }, [users]);

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addEmail.trim()) return;
    setBusy(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({
          action: 'create',
          email: addEmail.trim(),
          name: addName.trim() || undefined,
          role: addRole,
          password: addPassword.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return onNotify(data.error || 'Failed to add user.');
      setAddEmail('');
      setAddName('');
      setAddPassword('');
      setAddRole('user');
      setShowAdd(false);
      if (data.resetLink) {
        setGeneratedLink({ label: `Set-password link for ${data.user.email}`, link: data.resetLink });
      }
      onNotify(`User ${data.user.email} added!`);
      await onReload();
    } finally {
      setBusy(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    try {
      const payload: {
        name?: string;
        email?: string;
        role?: AdminUserItem['role'];
        grantCredits?: number;
      } = {
        name: editName.trim() || undefined,
        email: editEmail.trim() || undefined,
        role: editRole,
      };
      const addCred = parseInt(editCredits, 10);
      if (!Number.isNaN(addCred) && addCred > 0) {
        payload.grantCredits = addCred;
      }
      await updateUser(editing.id, payload);
      setEditing(null);
      setEditCredits('');
      await onReload();
    } finally {
      setBusy(false);
    }
  };

  const handleMerge = async (primaryUserId: string, secondaryUserId: string) => {
    setBusy(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ action: 'merge', primaryUserId, secondaryUserId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return onNotify(data.error || 'Merge failed.');
      setMergingSource(null);
      setMergeTargetId('');
      onNotify('Users merged successfully!');
      await onReload();
    } finally {
      setBusy(false);
    }
  };

  const handleResetPassword = async (mode: 'link' | 'set') => {
    if (!resetUser) return;
    if (mode === 'set' && newPassword.trim().length < 6) {
      return onNotify('New password must be at least 6 characters.');
    }
    setBusy(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({
          action: 'reset_password',
          userId: resetUser.id,
          email: resetUser.email,
          newPassword: mode === 'set' ? newPassword.trim() : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return onNotify(data.error || 'Password reset failed.');
      if (data.resetLink) {
        setGeneratedLink({
          label: `Password reset link for ${data.email || resetUser.name}`,
          link: data.resetLink,
        });
        onNotify('Password reset link generated!');
      } else {
        onNotify('Password updated directly!');
      }
      setResetUser(null);
      setNewPassword('');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (userId: string) => {
    if (confirmDeleteId !== userId) {
      setConfirmDeleteId(userId);
      setTimeout(() => setConfirmDeleteId((curr) => (curr === userId ? null : curr)), 4000);
      return;
    }
    setBusy(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`/api/admin/users?userId=${encodeURIComponent(userId)}`, {
        method: 'DELETE',
        headers,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return onNotify(data.error || 'Delete failed.');
      setConfirmDeleteId(null);
      onNotify('User deleted.');
      await onReload();
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-4">
      {/* KPI Totals */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400">Total Users</p>
          <p className="text-2xl font-extrabold text-stone-900">{users.length}</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400">Total AI Credits Available</p>
          <p className="text-2xl font-extrabold text-blue-600">
            {users.reduce((sum, u) => sum + (u.creditBalance || 0), 0)}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400">Total AI Credits Used</p>
          <p className="text-2xl font-extrabold text-emerald-600">
            {users.reduce((sum, u) => sum + (u.usedThisMonth || 0), 0)}
          </p>
        </div>
      </div>

      {/* Generated Reset / Invite Link Banner */}
      {generatedLink && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <p className="text-xs font-extrabold text-emerald-800">{generatedLink.label}</p>
            <p className="text-xs font-mono text-emerald-700 truncate">{generatedLink.link}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => {
                navigator.clipboard.writeText(generatedLink.link);
                onNotify('Link copied to clipboard!');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 text-white px-3 py-2 text-xs font-bold hover:bg-emerald-700"
            >
              <Copy className="h-3.5 w-3.5" /> Copy Link
            </button>
            <button onClick={() => setGeneratedLink(null)} className="p-2 text-emerald-700" aria-label="Dismiss">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Duplicate Suggestions */}
      {duplicateSuggestions.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 space-y-2.5">
          <p className="text-xs font-extrabold uppercase tracking-wider text-amber-800 flex items-center gap-1.5">
            <GitMerge className="h-4 w-4" /> Possible Duplicate Accounts Detected ({duplicateSuggestions.length})
          </p>
          <div className="space-y-2">
            {duplicateSuggestions.map((s) => (
              <div
                key={`${s.primary.id}:${s.secondary.id}`}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl bg-white border border-amber-100 px-3 py-2 text-xs"
              >
                <span className="text-stone-700">
                  Merge <strong>{s.secondary.name || s.secondary.id}</strong> ({s.secondary.providers?.join(', ') || s.secondary.id}) → into{' '}
                  <strong>{s.primary.name}</strong> ({s.primary.email})
                </span>
                <button
                  disabled={busy}
                  onClick={() => handleMerge(s.primary.id, s.secondary.id)}
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-600 text-white px-3 py-1.5 text-xs font-bold hover:bg-amber-700 shrink-0 disabled:opacity-50"
                >
                  <GitMerge className="h-3 w-3" /> Merge Now
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Toolbar */}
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
        <div className="flex gap-2">
          <button
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 text-white px-4 py-2.5 text-sm font-semibold hover:bg-blue-700 min-h-[44px]"
          >
            <UserPlus className="h-4 w-4" /> Add User
          </button>
          <button
            onClick={exportUsersCsv}
            disabled={users.length === 0}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--card-bg)] px-4 py-2.5 text-sm font-semibold hover:bg-stone-50 disabled:opacity-40 min-h-[44px]"
          >
            <Download className="h-4 w-4" /> Export CSV
          </button>
        </div>
      </div>

      {/* Add User Form (ONLY EMAIL REQUIRED) */}
      {showAdd && (
        <form
          onSubmit={handleAddUser}
          className="rounded-2xl border border-blue-200 bg-blue-50/40 p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-stone-900">Add New User (Only Email Required)</h3>
            <button type="button" onClick={() => setShowAdd(false)} aria-label="Close">
              <X className="h-4 w-4 text-stone-500" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="email"
              required
              value={addEmail}
              onChange={(e) => setAddEmail(e.target.value)}
              placeholder="Email address (required)"
              className="input-field !py-2 text-sm bg-white"
            />
            <input
              type="text"
              value={addName}
              onChange={(e) => setAddName(e.target.value)}
              placeholder="Name (optional)"
              className="input-field !py-2 text-sm bg-white"
            />
            <select
              value={addRole}
              onChange={(e) => setAddRole(e.target.value as AdminUserItem['role'])}
              className="input-field !py-2 text-sm bg-white"
            >
              <option value="user">user</option>
              <option value="creator">creator</option>
              <option value="admin">admin</option>
              <option value="super_admin">super_admin</option>
            </select>
            <input
              type="password"
              value={addPassword}
              onChange={(e) => setAddPassword(e.target.value)}
              placeholder="Password (optional)"
              autoComplete="new-password"
              className="input-field !py-2 text-sm bg-white"
            />
          </div>
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <p className="text-[11px] text-stone-500">
              Leave password blank to generate a secure invite / set-password link automatically.
            </p>
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl bg-blue-600 text-white px-5 py-2 text-xs font-bold hover:bg-blue-700 disabled:opacity-50"
            >
              {busy ? 'Creating...' : 'Create User'}
            </button>
          </div>
        </form>
      )}

      {usersMessage && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">{usersMessage}</div>
      )}

      {/* Desktop Table */}
      <div className="hidden md:block rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[var(--border)] bg-stone-50/70 text-xs uppercase text-stone-500">
            <tr>
              <th className="px-4 py-3">User</th>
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
                  <div className="flex flex-wrap gap-1 mt-1">
                    {u.providers?.map((p) => (
                      <span key={p} className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-blue-700">
                        {p}
                      </span>
                    ))}
                    {u.suspended && (
                      <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                        Suspended
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <select
                    value={u.role}
                    aria-label={`Role for ${u.email || u.id}`}
                    onChange={(e) => updateUser(u.id, { role: e.target.value as AdminUserItem['role'] })}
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
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      onClick={() => {
                        setEditing(u);
                        setEditName(u.name || '');
                        setEditEmail(u.email || '');
                        setEditRole(u.role);
                        setEditCredits('');
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-stone-100 text-stone-700 px-2.5 py-1.5 text-xs font-bold hover:bg-stone-200"
                    >
                      <Pencil className="h-3 w-3" /> Edit
                    </button>
                    <button
                      onClick={() => {
                        setMergingSource(u);
                        setMergeTargetId('');
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-amber-50 text-amber-700 px-2.5 py-1.5 text-xs font-bold hover:bg-amber-100"
                    >
                      <GitMerge className="h-3 w-3" /> Merge
                    </button>
                    <button
                      onClick={() => {
                        setResetUser(u);
                        setNewPassword('');
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 text-indigo-700 px-2.5 py-1.5 text-xs font-bold hover:bg-indigo-100"
                    >
                      <KeyRound className="h-3 w-3" /> Reset PW
                    </button>
                    <button
                      onClick={() => updateUser(u.id, { grantCredits: 50 })}
                      className="inline-flex items-center gap-1 rounded-lg bg-blue-50 text-blue-700 px-2.5 py-1.5 text-xs font-bold hover:bg-blue-100"
                    >
                      <Plus className="h-3 w-3" /> 50
                    </button>
                    <button
                      onClick={() => updateUser(u.id, { suspended: !u.suspended })}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-bold ${
                        u.suspended ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {u.suspended ? 'Unsuspend' : 'Suspend'}
                    </button>
                    <button
                      onClick={() => handleDelete(u.id)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold ${
                        confirmDeleteId === u.id
                          ? 'bg-rose-600 text-white animate-pulse'
                          : 'bg-rose-50 text-rose-600 hover:bg-rose-100'
                      }`}
                      aria-label="Delete user"
                    >
                      <Trash2 className="h-3 w-3" />
                      {confirmDeleteId === u.id ? 'Confirm' : ''}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-stone-500">
                  Not enough data yet — no users found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className="md:hidden space-y-3">
        {users.map((u) => (
          <div key={u.id} className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-4 space-y-3">
            <div>
              <p className="font-bold">{u.name || 'Unnamed'}</p>
              <p className="text-xs text-stone-500 break-all">{u.email || u.id}</p>
              <div className="flex flex-wrap gap-1 mt-1">
                {u.providers?.map((p) => (
                  <span key={p} className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-blue-700">
                    {p}
                  </span>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between text-xs font-mono">
              <span>{u.creditBalance} left ({u.usedThisMonth} used)</span>
              <span className="uppercase font-sans font-bold text-stone-400">{u.role}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={() => {
                  setEditing(u);
                  setEditName(u.name || '');
                  setEditEmail(u.email || '');
                  setEditRole(u.role);
                  setEditCredits('');
                }}
                className="rounded-lg bg-stone-100 text-stone-700 px-3 py-1.5 text-xs font-bold"
              >
                Edit
              </button>
              <button
                onClick={() => {
                  setMergingSource(u);
                  setMergeTargetId('');
                }}
                className="rounded-lg bg-amber-50 text-amber-700 px-3 py-1.5 text-xs font-bold"
              >
                Merge
              </button>
              <button
                onClick={() => {
                  setResetUser(u);
                  setNewPassword('');
                }}
                className="rounded-lg bg-indigo-50 text-indigo-700 px-3 py-1.5 text-xs font-bold"
              >
                Reset PW
              </button>
              <button
                onClick={() => updateUser(u.id, { grantCredits: 50 })}
                className="rounded-lg bg-blue-50 text-blue-700 px-3 py-1.5 text-xs font-bold"
              >
                +50
              </button>
              <button
                onClick={() => updateUser(u.id, { suspended: !u.suspended })}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                  u.suspended ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                }`}
              >
                {u.suspended ? 'Unsuspend' : 'Suspend'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form onSubmit={handleSaveEdit} className="w-full max-w-md rounded-3xl bg-white p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold">Edit User</h3>
              <button type="button" onClick={() => setEditing(null)}><X className="h-5 w-5 text-stone-400" /></button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-[11px] font-bold uppercase text-stone-400">Name</label>
                <input value={editName} onChange={(e) => setEditName(e.target.value)} className="input-field !py-2 text-sm mt-1" />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-stone-400">Email</label>
                <input type="email" value={editEmail} onChange={(e) => setEditEmail(e.target.value)} className="input-field !py-2 text-sm mt-1" />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-stone-400">Role</label>
                <select value={editRole} onChange={(e) => setEditRole(e.target.value as AdminUserItem['role'])} className="input-field !py-2 text-sm mt-1 bg-white">
                  <option value="user">user</option>
                  <option value="creator">creator</option>
                  <option value="admin">admin</option>
                  <option value="super_admin">super_admin</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-stone-400">Grant Extra AI Credits (optional)</label>
                <input type="number" min={1} max={10000} value={editCredits} onChange={(e) => setEditCredits(e.target.value)} placeholder="e.g. 100" className="input-field !py-2 text-sm mt-1" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditing(null)} className="rounded-xl border border-stone-200 px-4 py-2 text-xs font-bold">Cancel</button>
              <button type="submit" disabled={busy} className="rounded-xl bg-blue-600 text-white px-5 py-2 text-xs font-bold hover:bg-blue-700 disabled:opacity-50">
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Merge Modal */}
      {mergingSource && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold">Merge Duplicate User</h3>
              <button type="button" onClick={() => setMergingSource(null)}><X className="h-5 w-5 text-stone-400" /></button>
            </div>
            <p className="text-xs text-stone-600">
              Move providers &amp; merge <strong>{mergingSource.name || mergingSource.id}</strong> ({mergingSource.email || mergingSource.id}) into the primary account below, then remove the duplicate row.
            </p>
            <div>
              <label className="text-[11px] font-bold uppercase text-stone-400">Select Primary Account (keep)</label>
              <select
                value={mergeTargetId}
                onChange={(e) => setMergeTargetId(e.target.value)}
                className="input-field !py-2 text-sm mt-1 bg-white"
              >
                <option value="">Choose primary account...</option>
                {users
                  .filter((u) => u.id !== mergingSource.id)
                  .map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name || 'Unnamed'} — {u.email || u.id} ({u.role})
                    </option>
                  ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setMergingSource(null)} className="rounded-xl border border-stone-200 px-4 py-2 text-xs font-bold">Cancel</button>
              <button
                type="button"
                disabled={busy || !mergeTargetId}
                onClick={() => handleMerge(mergeTargetId, mergingSource.id)}
                className="rounded-xl bg-amber-600 text-white px-5 py-2 text-xs font-bold hover:bg-amber-700 disabled:opacity-50"
              >
                Merge Accounts
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetUser && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold">Reset Password</h3>
              <button type="button" onClick={() => setResetUser(null)}><X className="h-5 w-5 text-stone-400" /></button>
            </div>
            <p className="text-xs text-stone-600">
              Account: <strong>{resetUser.name || 'Unnamed'}</strong> ({resetUser.email || resetUser.id})
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleResetPassword('link')}
              className="w-full rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 px-4 py-2.5 text-xs font-bold hover:bg-indigo-100 disabled:opacity-50"
            >
              Generate Password Reset Link
            </button>
            <div className="border-t border-stone-100 pt-3 space-y-2">
              <label className="text-[11px] font-bold uppercase text-stone-400">Or Set New Password Directly</label>
              <input
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 6 characters"
                className="input-field !py-2 text-sm"
              />
              <button
                type="button"
                disabled={busy || newPassword.trim().length < 6}
                onClick={() => handleResetPassword('set')}
                className="w-full rounded-xl bg-blue-600 text-white px-4 py-2.5 text-xs font-bold hover:bg-blue-700 disabled:opacity-50"
              >
                Set Password Now
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
