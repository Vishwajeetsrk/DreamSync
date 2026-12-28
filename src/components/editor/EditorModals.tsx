'use client';

import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlignLeft,
  BarChart3,
  CheckSquare,
  Code2,
  ExternalLink,
  Heading,
  Image as ImageIcon,
  Info,
  LayoutGrid,
  Link2,
  List,
  ListOrdered,
  MapPin,
  Minus,
  MousePointerClick,
  Quote,
  Search,
  Sparkles,
  Table2,
  Type,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { type BlockType, getEmbedInfo, isSafeUrl, normalizeUrl } from '@/lib/blog-blocks';
import { compressImage, formatBytes } from '@/lib/media-compress';

const ModalShell = ({
  title,
  onClose,
  children,
  maxWidth = 'max-w-lg',
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: string;
}) => (
  <motion.div
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    onClick={onClose}
    className="fixed inset-0 z-[10050] flex items-center justify-center bg-black/50 backdrop-blur-xs p-3 sm:p-4"
  >
    <motion.div
      initial={{ opacity: 0, scale: 0.94, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.94, y: 12 }}
      transition={{ type: 'spring', stiffness: 360, damping: 28 }}
      onClick={(e) => e.stopPropagation()}
      className={`w-full ${maxWidth} max-h-[90vh] overflow-y-auto rounded-3xl bg-white border border-stone-200 shadow-2xl p-5 sm:p-6 space-y-4`}
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base sm:text-lg font-extrabold text-stone-900">{title}</h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="rounded-xl p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      {children}
    </motion.div>
  </motion.div>
);

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  danger = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <AnimatePresence>
      {open && (
        <ModalShell title={title} onClose={onCancel} maxWidth="max-w-md">
          <p className="text-sm text-stone-600 leading-relaxed">{message}</p>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onCancel} className="rounded-xl border border-stone-200 px-4 py-2 text-xs font-bold text-stone-700 hover:bg-stone-50">
              Cancel
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className={`rounded-xl px-4 py-2 text-xs font-bold text-white ${danger ? 'bg-rose-600 hover:bg-rose-700' : 'bg-blue-600 hover:bg-blue-700'}`}
            >
              {confirmLabel}
            </button>
          </div>
        </ModalShell>
      )}
    </AnimatePresence>
  );
}

export function LinkModal({
  open,
  onClose,
  onInsert,
}: {
  open: boolean;
  onClose: () => void;
  onInsert: (data: { url: string; text: string; newTab: boolean; nofollow: boolean }) => void;
}) {
  const [url, setUrl] = useState('');
  const [text, setText] = useState('');
  const [newTab, setNewTab] = useState(true);
  const [nofollow, setNofollow] = useState(false);
  const [err, setErr] = useState('');

  const normalized = normalizeUrl(url);
  const valid = Boolean(normalized && isSafeUrl(normalized));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) {
      setErr('Enter a valid URL (e.g. google.com, https://..., /resume-builder, mailto:...)');
      return;
    }
    onInsert({ url: normalized, text: text.trim() || normalized, newTab, nofollow });
    setUrl('');
    setText('');
    setErr('');
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <ModalShell title="Insert Link" onClose={onClose}>
          <form onSubmit={submit} className="space-y-3">
            <div>
              <label className="text-[11px] font-bold uppercase text-stone-400">URL or DreamSync Route</label>
              <input
                value={url}
                onChange={(e) => { setUrl(e.target.value); setErr(''); }}
                placeholder="e.g. google.com or /resume-builder or mailto:..."
                className="input-field !py-2.5 text-sm mt-1"
                autoFocus
              />
              {url && valid && (
                <p className="text-[11px] text-emerald-700 mt-1 flex items-center gap-1">
                  <ExternalLink className="h-3 w-3" /> Will link to: <strong>{normalized}</strong>
                </p>
              )}
              {err && <p className="text-xs text-rose-600 mt-1 font-semibold">{err}</p>}
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase text-stone-400">Display Text (optional)</label>
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="e.g. Open Resume Builder"
                className="input-field !py-2.5 text-sm mt-1"
              />
            </div>
            <div className="flex flex-wrap gap-4 text-xs font-semibold text-stone-700 pt-1">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={newTab} onChange={(e) => setNewTab(e.target.checked)} className="rounded" />
                Open in new tab
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={nofollow} onChange={(e) => setNofollow(e.target.checked)} className="rounded" />
                rel=&quot;nofollow&quot;
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={onClose} className="rounded-xl border border-stone-200 px-4 py-2 text-xs font-bold">Cancel</button>
              <button type="submit" className="rounded-xl bg-blue-600 text-white px-5 py-2 text-xs font-bold hover:bg-blue-700">Insert Link</button>
            </div>
          </form>
        </ModalShell>
      )}
    </AnimatePresence>
  );
}

export function ImageInsertModal({
  open,
  onClose,
  onInsert,
}: {
  open: boolean;
  onClose: () => void;
  onInsert: (data: { url: string; alt: string; caption: string }) => void;
}) {
  const [tab, setTab] = useState<'upload' | 'url'>('upload');
  const [url, setUrl] = useState('');
  const [alt, setAlt] = useState('');
  const [caption, setCaption] = useState('');
  const [meta, setMeta] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setErr('');
    try {
      const res = await compressImage(file, 'portfolio');
      setUrl(res.dataUrl);
      setMeta(`${formatBytes(res.originalBytes)} → ${formatBytes(res.compressedBytes)} (${res.savedPercent}% smaller)`);
      if (!alt) setAlt(file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '));
    } catch (e: any) {
      setErr(e?.message || 'Failed to compress image.');
    } finally {
      setBusy(false);
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalUrl = tab === 'url' ? normalizeUrl(url) : url;
    if (!finalUrl || !isSafeUrl(finalUrl, true)) {
      setErr('Please upload an image or enter a valid https:// image URL.');
      return;
    }
    onInsert({ url: finalUrl, alt: alt.trim() || 'Article image', caption: caption.trim() });
    setUrl('');
    setAlt('');
    setCaption('');
    setMeta('');
    setErr('');
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <ModalShell title="Insert Image" onClose={onClose}>
          <div className="flex gap-1 rounded-xl bg-stone-100 p-1 text-xs font-bold">
            <button type="button" onClick={() => setTab('upload')} className={`flex-1 rounded-lg py-1.5 ${tab === 'upload' ? 'bg-white shadow-xs text-stone-900' : 'text-stone-500'}`}>
              Upload File
            </button>
            <button type="button" onClick={() => setTab('url')} className={`flex-1 rounded-lg py-1.5 ${tab === 'url' ? 'bg-white shadow-xs text-stone-900' : 'text-stone-500'}`}>
              Image URL
            </button>
          </div>
          <form onSubmit={submit} className="space-y-3">
            {tab === 'upload' ? (
              <label className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-stone-300 bg-stone-50 p-6 cursor-pointer hover:border-blue-400 transition text-center">
                <Upload className="h-6 w-6 text-blue-600" />
                <span className="text-xs font-bold text-stone-700">{busy ? 'Compressing...' : 'Click or tap to pick image (up to 15 MB)'}</span>
                <span className="text-[11px] text-stone-400">Auto-compressed WebP/JPEG preserving crisp quality</span>
                <input type="file" hidden accept="image/*" onChange={(e) => handleFile(e.target.files?.[0])} />
              </label>
            ) : (
              <input
                value={url}
                onChange={(e) => { setUrl(e.target.value); setErr(''); }}
                placeholder="Paste https://... image URL"
                className="input-field !py-2.5 text-sm"
              />
            )}

            {url && isSafeUrl(url, true) && (
              <div className="rounded-2xl border border-stone-200 overflow-hidden bg-stone-50">
                <img src={url} alt={alt || 'Preview'} className="w-full max-h-44 object-contain" />
                {meta && <p className="text-[11px] font-bold text-emerald-700 px-3 py-1.5 bg-white border-t border-stone-100">{meta}</p>}
              </div>
            )}

            <input
              value={alt}
              onChange={(e) => setAlt(e.target.value)}
              placeholder="Alt text (accessibility & SEO)"
              className="input-field !py-2 text-sm"
            />
            <input
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Caption (optional)"
              className="input-field !py-2 text-sm"
            />
            {err && <p className="text-xs text-rose-600 font-semibold">{err}</p>}
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={onClose} className="rounded-xl border border-stone-200 px-4 py-2 text-xs font-bold">Cancel</button>
              <button type="submit" disabled={busy} className="rounded-xl bg-blue-600 text-white px-5 py-2 text-xs font-bold hover:bg-blue-700 disabled:opacity-50">Insert Image</button>
            </div>
          </form>
        </ModalShell>
      )}
    </AnimatePresence>
  );
}

export function VideoInsertModal({
  open,
  onClose,
  onInsert,
}: {
  open: boolean;
  onClose: () => void;
  onInsert: (data: { url: string; caption: string }) => void;
}) {
  const [url, setUrl] = useState('');
  const [caption, setCaption] = useState('');
  const [err, setErr] = useState('');

  const info = getEmbedInfo(url);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!info) {
      setErr('Only safe YouTube, Vimeo, Google Maps, or direct .mp4/.webm URLs are supported.');
      return;
    }
    onInsert({ url: url.trim(), caption: caption.trim() });
    setUrl('');
    setCaption('');
    setErr('');
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <ModalShell title="Insert Video / Trusted Embed" onClose={onClose}>
          <form onSubmit={submit} className="space-y-3">
            <input
              value={url}
              onChange={(e) => { setUrl(e.target.value); setErr(''); }}
              placeholder="YouTube, Vimeo, Google Maps, or .mp4 URL"
              className="input-field !py-2.5 text-sm"
              autoFocus
            />
            {info && (
              <p className="text-[11px] font-bold text-emerald-700">Verified safe embed ({info.type}).</p>
            )}
            <input
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Caption (optional)"
              className="input-field !py-2 text-sm"
            />
            {err && <p className="text-xs text-rose-600 font-semibold">{err}</p>}
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={onClose} className="rounded-xl border border-stone-200 px-4 py-2 text-xs font-bold">Cancel</button>
              <button type="submit" className="rounded-xl bg-blue-600 text-white px-5 py-2 text-xs font-bold hover:bg-blue-700">Insert Media</button>
            </div>
          </form>
        </ModalShell>
      )}
    </AnimatePresence>
  );
}

const SYMBOL_GROUPS: Array<{ label: string; items: string[] }> = [
  { label: 'Currency', items: ['₹', '$', '€', '£', '¥', '¢', '₩', '₽', '₺'] },
  { label: 'Math', items: ['+', '-', '×', '÷', '±', '=', '≠', '<', '>', '≤', '≥', '√', 'π', '∆', '∞', '%', '°', '∑'] },
  { label: 'Legal', items: ['©', '®', '™', '§', '¶', '†', '‡', '•', '·', '…', '—', '–'] },
  { label: 'Arrows', items: ['→', '←', '↑', '↓', '↔', '↗', '↘', '⇒', '⇐', '✓', '✔', '✕', '✗', '★', '☆'] },
  { label: 'Punctuation & Tech', items: ['@', '&', '#', '^', '~', '`', '|', '\\', '/', '[', ']', '{', '}', '«', '»', '“', '”'] },
];

export function SymbolPickerModal({
  open,
  onClose,
  onSelect,
}: {
  open: boolean;
  onClose: () => void;
  onSelect: (sym: string) => void;
}) {
  const [q, setQ] = useState('');
  const filteredGroups = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return SYMBOL_GROUPS;
    return SYMBOL_GROUPS.filter((g) => g.label.toLowerCase().includes(query) || g.items.some((i) => i.includes(query)));
  }, [q]);

  return (
    <AnimatePresence>
      {open && (
        <ModalShell title="Symbol & Special Character Picker" onClose={onClose} maxWidth="max-w-md">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search category (currency, math, legal, arrows...)"
              className="input-field !pl-9 !py-2 text-xs"
            />
          </div>
          <div className="space-y-3 max-h-72 overflow-y-auto">
            {filteredGroups.map((g) => (
              <div key={g.label} className="space-y-1.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">{g.label}</p>
                <div className="flex flex-wrap gap-1.5">
                  {g.items.map((sym) => (
                    <button
                      key={sym}
                      type="button"
                      onClick={() => { onSelect(sym); onClose(); }}
                      className="h-9 w-9 rounded-xl border border-stone-200 bg-stone-50 hover:bg-blue-50 hover:border-blue-300 text-sm font-bold text-stone-800"
                    >
                      {sym}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </ModalShell>
      )}
    </AnimatePresence>
  );
}

const PRESET_COLORS = [
  '#0f172a', '#334155', '#64748b', '#94a3b8', '#ffffff',
  '#2563eb', '#1d4ed8', '#0ea5e9', '#059669', '#16a34a',
  '#d97706', '#ea580c', '#dc2626', '#db2777', '#7c3aed',
  '#fef08a', '#dbeafe', '#dcfce7', '#ffedd5', '#fee2e2',
];

export function ColorPickerModal({
  open,
  title,
  onClose,
  onSelect,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  onSelect: (color: string) => void;
}) {
  const [custom, setCustom] = useState('#2563eb');
  return (
    <AnimatePresence>
      {open && (
        <ModalShell title={title} onClose={onClose} maxWidth="max-w-xs">
          <div className="grid grid-cols-5 gap-2">
            {PRESET_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                title={c}
                onClick={() => { onSelect(c); onClose(); }}
                style={{ background: c }}
                className="h-9 w-full rounded-xl border border-stone-200 hover:scale-105 transition"
              />
            ))}
          </div>
          <div className="flex items-center gap-2 pt-2 border-t border-stone-100">
            <input type="color" value={custom} onChange={(e) => setCustom(e.target.value)} className="h-9 w-12 rounded-lg cursor-pointer" />
            <input value={custom} onChange={(e) => setCustom(e.target.value)} className="input-field !py-1.5 text-xs font-mono flex-1" />
            <button type="button" onClick={() => { onSelect(custom); onClose(); }} className="rounded-xl bg-blue-600 text-white px-3 py-1.5 text-xs font-bold">Apply</button>
          </div>
          <button
            type="button"
            onClick={() => { onSelect(''); onClose(); }}
            className="w-full rounded-xl border border-stone-200 py-1.5 text-xs font-bold text-stone-600 hover:bg-stone-50"
          >
            Reset / Transparent
          </button>
        </ModalShell>
      )}
    </AnimatePresence>
  );
}

const BLOCK_CATALOG: Array<{ group: string; type: BlockType; label: string; desc: string; icon: React.ComponentType<{ className?: string }> }> = [
  { group: 'Basic', type: 'paragraph', label: 'Paragraph', desc: 'Normal body text', icon: Type },
  { group: 'Basic', type: 'heading', label: 'Heading (H1–H6)', desc: 'Section title', icon: Heading },
  { group: 'Basic', type: 'quote', label: 'Quote', desc: 'Pull quote with author', icon: Quote },
  { group: 'Basic', type: 'divider', label: 'Divider', desc: 'Horizontal separator line', icon: Minus },
  { group: 'Lists', type: 'bulletList', label: 'Bullet List', desc: 'Disc, circle, or square', icon: List },
  { group: 'Lists', type: 'orderedList', label: 'Numbered List', desc: '1,2,3 / A,B,C / I,II,III', icon: ListOrdered },
  { group: 'Lists', type: 'checklist', label: 'Checklist', desc: 'Interactive task list', icon: CheckSquare },
  { group: 'Media', type: 'image', label: 'Image', desc: 'Upload or paste URL', icon: ImageIcon },
  { group: 'Media', type: 'video', label: 'Video / Embed', desc: 'YouTube, Vimeo, or MP4', icon: Video },
  { group: 'Interactive', type: 'linkCard', label: 'Link Card', desc: 'Rich clickable preview card', icon: Link2 },
  { group: 'Interactive', type: 'button', label: 'CTA Button', desc: 'Styled action button', icon: MousePointerClick },
  { group: 'Data & Visual', type: 'table', label: 'Table', desc: 'Rows, columns, header', icon: Table2 },
  { group: 'Data & Visual', type: 'chart', label: 'Chart / Graph', desc: 'Bar, Pie, Donut, Line', icon: BarChart3 },
  { group: 'Data & Visual', type: 'callout', label: 'Callout Box', desc: 'Tip, Warning, Info, Note', icon: Info },
  { group: 'Data & Visual', type: 'infographic', label: 'Infographic', desc: 'Roadmap / Process cards', icon: LayoutGrid },
  { group: 'Code & Map', type: 'code', label: 'Code Block', desc: 'Language & copy button', icon: Code2 },
  { group: 'Code & Map', type: 'map', label: 'Map (OSM)', desc: 'OpenStreetMap location pin', icon: MapPin },
  { group: 'Code & Map', type: 'embed', label: 'Trusted Embed', desc: 'Allowlisted iframe URL', icon: AlignLeft },
];

export function AddBlockModal({
  open,
  onClose,
  onAdd,
}: {
  open: boolean;
  onClose: () => void;
  onAdd: (type: BlockType) => void;
}) {
  const [q, setQ] = useState('');
  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return BLOCK_CATALOG;
    return BLOCK_CATALOG.filter(
      (b) => b.label.toLowerCase().includes(query) || b.desc.toLowerCase().includes(query) || b.group.toLowerCase().includes(query)
    );
  }, [q]);

  const groups = Array.from(new Set(filtered.map((f) => f.group)));

  return (
    <AnimatePresence>
      {open && (
        <ModalShell title="Add Block" onClose={onClose} maxWidth="max-w-xl">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search blocks (table, chart, map, infographic, video...)"
              className="input-field !pl-9 !py-2.5 text-sm"
              autoFocus
            />
          </div>
          <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
            {groups.map((grp) => (
              <div key={grp} className="space-y-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">{grp}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {filtered
                    .filter((b) => b.group === grp)
                    .map((b) => {
                      const Icon = b.icon;
                      return (
                        <button
                          key={b.type}
                          type="button"
                          onClick={() => { onAdd(b.type); setQ(''); onClose(); }}
                          className="flex items-start gap-3 rounded-2xl border border-stone-200 bg-white p-3 text-left hover:border-blue-400 hover:bg-blue-50/40 transition"
                        >
                          <div className="rounded-xl bg-blue-50 text-blue-600 p-2 shrink-0">
                            <Icon className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="text-xs font-extrabold text-stone-900">{b.label}</p>
                            <p className="text-[11px] text-stone-500">{b.desc}</p>
                          </div>
                        </button>
                      );
                    })}
                </div>
              </div>
            ))}
          </div>
        </ModalShell>
      )}
    </AnimatePresence>
  );
}

export function AiEditorIcon() {
  return <Sparkles className="h-4 w-4" />;
}
