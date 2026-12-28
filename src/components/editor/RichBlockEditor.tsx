'use client';

import React, { useEffect, useState } from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Bold,
  Check,
  Code2,
  Copy,
  Download,
  Eye,
  GripVertical,
  History,
  Highlighter,
  Italic,
  Link2,
  Maximize2,
  Minimize2,
  Monitor,
  Palette,
  Plus,
  Redo2,
  Search,
  Smartphone,
  Sparkles,
  Strikethrough,
  Tablet,
  Trash2,
  Underline,
  Undo2,
  X,
} from 'lucide-react';
import {
  BLOCK_COLORS,
  blocksToHtml,
  CALLOUT_META,
  CODE_LANGUAGES,
  createBlock,
  FONT_SIZES,
  makeBlockId,
  SAFE_FONTS,
  type BlockType,
  type CalloutVariant,
  type ChartType,
  type EditorBlock,
} from '@/lib/blog-blocks';
import {
  AddBlockModal,
  ColorPickerModal,
  ConfirmDialog,
  ImageInsertModal,
  LinkModal,
  SymbolPickerModal,
  VideoInsertModal,
} from '@/components/editor/EditorModals';

interface Revision {
  id: string;
  at: string;
  label: string;
  blocks: EditorBlock[];
}

interface Props {
  blocks: EditorBlock[];
  onChange: (next: EditorBlock[]) => void;
  title: string;
  coverImage?: string;
  saveStatus: string;
  revisions: Revision[];
  onRestoreRevision: (blocks: EditorBlock[]) => void;
  getAuthHeaders: () => Promise<HeadersInit>;
  onNotify: (msg: string) => void;
}

export default function RichBlockEditor({
  blocks,
  onChange,
  title,
  coverImage,
  saveStatus,
  revisions,
  onRestoreRevision,
  getAuthHeaders,
  onNotify,
}: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(blocks[0]?.id || null);
  const [history, setHistory] = useState<EditorBlock[][]>([]);
  const [future, setFuture] = useState<EditorBlock[][]>([]);
  const [viewMode, setViewMode] = useState<'edit' | 'preview'>('edit');
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [insertAt, setInsertAt] = useState<number>(blocks.length);
  const [showAddBlock, setShowAddBlock] = useState(false);
  const [showLink, setShowLink] = useState(false);
  const [showImage, setShowImage] = useState(false);
  const [showVideo, setShowVideo] = useState(false);
  const [showSymbols, setShowSymbols] = useState(false);
  const [colorTarget, setColorTarget] = useState<'text' | 'bg' | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [showAi, setShowAi] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiPreview, setAiPreview] = useState<{
    summary: string;
    riskLevel: string;
    mode: string;
    suggestedBlocks: any[];
    issues: string[];
  } | null>(null);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [expandedCodeId, setExpandedCodeId] = useState<string | null>(null);
  const [showCmd, setShowCmd] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');

  const selectedBlock = blocks.find((b) => b.id === selectedId) || null;

  const commit = (next: EditorBlock[]) => {
    setHistory((h) => [...h.slice(-29), blocks]);
    setFuture([]);
    onChange(next);
  };

  const undo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setFuture((f) => [blocks, ...f.slice(0, 29)]);
    onChange(prev);
  };

  const redo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setHistory((h) => [...h.slice(-29), blocks]);
    onChange(next);
  };

  // Keyboard Undo / Redo + Command Palette (Ctrl/Cmd + K)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowCmd((v) => !v);
        setCmdQuery('');
      } else if (e.key === 'Escape') {
        setShowCmd(false);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        if (history.length > 0 && document.activeElement?.tagName !== 'TEXTAREA' && document.activeElement?.tagName !== 'INPUT') {
          e.preventDefault();
          undo();
        }
      } else if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))) {
        if (future.length > 0 && document.activeElement?.tagName !== 'TEXTAREA' && document.activeElement?.tagName !== 'INPUT') {
          e.preventDefault();
          redo();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const updateBlock = (id: string, patch: Partial<EditorBlock>) => {
    onChange(blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  };

  const addBlockAt = (type: BlockType, index: number) => {
    const nb = createBlock(type);
    const next = [...blocks.slice(0, index), nb, ...blocks.slice(index)];
    commit(next);
    setSelectedId(nb.id);
    if (type === 'image') setShowImage(true);
    if (type === 'video' || type === 'embed') setShowVideo(true);
  };

  const moveBlock = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= blocks.length) return;
    const next = [...blocks];
    [next[idx], next[target]] = [next[target], next[idx]];
    commit(next);
  };

  const duplicateBlock = (idx: number) => {
    const copy: EditorBlock = JSON.parse(JSON.stringify(blocks[idx]));
    copy.id = makeBlockId();
    const next = [...blocks.slice(0, idx + 1), copy, ...blocks.slice(idx + 1)];
    commit(next);
    setSelectedId(copy.id);
  };

  const removeBlock = (id: string) => {
    const next = blocks.filter((b) => b.id !== id);
    commit(next.length > 0 ? next : [createBlock('paragraph')]);
    setDeleteTargetId(null);
  };

  const applyInlineFormat = (cmd: 'bold' | 'italic' | 'underline' | 'strikeThrough') => {
    // If the user has an active selection inside a contentEditable, format it inline
    const sel = typeof window !== 'undefined' ? window.getSelection() : null;
    const activeEl = typeof document !== 'undefined' ? (document.activeElement as HTMLElement | null) : null;
    if (sel && sel.toString().length > 0 && activeEl?.isContentEditable) {
      try {
        document.execCommand(cmd, false);
        return;
      } catch {
        // Fall through to block-level toggle
      }
    }

    // Block-level toggle works reliably on Paragraph, Heading, and Quote blocks!
    if (!selectedBlock) return;
    if (cmd === 'bold') {
      const nextBold = !selectedBlock.bold;
      updateBlock(selectedBlock.id, { bold: nextBold, fontWeight: nextBold ? '700' : '' });
    } else if (cmd === 'italic') {
      updateBlock(selectedBlock.id, { italic: !selectedBlock.italic });
    } else if (cmd === 'underline') {
      updateBlock(selectedBlock.id, { underline: !selectedBlock.underline });
    } else if (cmd === 'strikeThrough') {
      updateBlock(selectedBlock.id, { strikethrough: !selectedBlock.strikethrough });
    }
  };

  const getTextDecoration = (b: EditorBlock) => {
    const parts: string[] = [];
    if (b.underline) parts.push('underline');
    if (b.strikethrough) parts.push('line-through');
    return parts.length ? parts.join(' ') : undefined;
  };

  const handleDropReorder = (toIdx: number) => {
    if (dragIdx === null || dragIdx === toIdx) return;
    const next = [...blocks];
    const [moved] = next.splice(dragIdx, 1);
    next.splice(toIdx, 0, moved);
    commit(next);
    setDragIdx(null);
  };

  const runAiEditor = async (instructionText?: string) => {
    const promptText = (instructionText ?? aiPrompt).trim();
    if (!promptText) return;
    setAiBusy(true);
    setAiPreview(null);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/blog/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ instruction: promptText, blocks }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        onNotify(data.error || 'AI Editor unavailable right now.');
        return;
      }
      setAiPreview(data);
    } finally {
      setAiBusy(false);
    }
  };

  const applyAiSuggestions = () => {
    if (!aiPreview?.suggestedBlocks?.length) {
      setAiPreview(null);
      return;
    }
    const added: EditorBlock[] = aiPreview.suggestedBlocks.map((raw) => ({
      ...createBlock((raw.type || 'paragraph') as BlockType),
      ...raw,
      id: makeBlockId(),
    }));
    commit([...blocks, ...added]);
    setAiPreview(null);
    setAiPrompt('');
    onNotify(`Inserted ${added.length} AI block${added.length > 1 ? 's' : ''}!`);
  };

  const previewHtml = blocksToHtml(blocks);

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-white overflow-hidden">
      {/* Top Toolbar (Responsive Mobile + Desktop) */}
      <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-stone-50/95 backdrop-blur-xs px-2.5 sm:px-3 py-2">
        <div className="flex items-center gap-1 overflow-x-auto max-w-full pb-0.5 sm:pb-0">
          <button type="button" onClick={undo} disabled={history.length === 0} title="Undo" aria-label="Undo" className="rounded-lg p-2 text-stone-600 hover:bg-white disabled:opacity-30 min-w-[36px] min-h-[36px] flex items-center justify-center">
            <Undo2 className="h-4 w-4" />
          </button>
          <button type="button" onClick={redo} disabled={future.length === 0} title="Redo" aria-label="Redo" className="rounded-lg p-2 text-stone-600 hover:bg-white disabled:opacity-30 min-w-[36px] min-h-[36px] flex items-center justify-center">
            <Redo2 className="h-4 w-4" />
          </button>
          <span className="h-5 w-px bg-stone-200 mx-0.5 shrink-0" />
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyInlineFormat('bold')}
            title="Bold"
            aria-label="Bold"
            aria-pressed={Boolean(selectedBlock?.bold)}
            className={`rounded-lg p-2 min-w-[36px] min-h-[36px] flex items-center justify-center transition ${selectedBlock?.bold ? 'bg-blue-100 text-blue-700' : 'text-stone-600 hover:bg-white'}`}
          ><Bold className="h-4 w-4" /></button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyInlineFormat('italic')}
            title="Italic"
            aria-label="Italic"
            aria-pressed={Boolean(selectedBlock?.italic)}
            className={`rounded-lg p-2 min-w-[36px] min-h-[36px] flex items-center justify-center transition ${selectedBlock?.italic ? 'bg-blue-100 text-blue-700' : 'text-stone-600 hover:bg-white'}`}
          ><Italic className="h-4 w-4" /></button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyInlineFormat('underline')}
            title="Underline"
            aria-label="Underline"
            aria-pressed={Boolean(selectedBlock?.underline)}
            className={`rounded-lg p-2 min-w-[36px] min-h-[36px] flex items-center justify-center transition ${selectedBlock?.underline ? 'bg-blue-100 text-blue-700' : 'text-stone-600 hover:bg-white'}`}
          ><Underline className="h-4 w-4" /></button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyInlineFormat('strikeThrough')}
            title="Strikethrough"
            aria-label="Strikethrough"
            aria-pressed={Boolean(selectedBlock?.strikethrough)}
            className={`hidden sm:flex rounded-lg p-2 min-w-[36px] min-h-[36px] items-center justify-center transition ${selectedBlock?.strikethrough ? 'bg-blue-100 text-blue-700' : 'text-stone-600 hover:bg-white'}`}
          ><Strikethrough className="h-4 w-4" /></button>
          <button type="button" onClick={() => setColorTarget('text')} title="Text Color" aria-label="Text Color" className="rounded-lg p-2 text-stone-600 hover:bg-white min-w-[36px] min-h-[36px] flex items-center justify-center"><Palette className="h-4 w-4" /></button>
          <button type="button" onClick={() => setColorTarget('bg')} title="Highlight Color" aria-label="Highlight Color" className="rounded-lg p-2 text-stone-600 hover:bg-white min-w-[36px] min-h-[36px] flex items-center justify-center"><Highlighter className="h-4 w-4" /></button>
          <button type="button" onClick={() => setShowLink(true)} title="Insert Link" aria-label="Insert Link" className="rounded-lg p-2 text-stone-600 hover:bg-white min-w-[36px] min-h-[36px] flex items-center justify-center"><Link2 className="h-4 w-4" /></button>
          <button type="button" onClick={() => setShowSymbols(true)} title="Insert Symbol" aria-label="Insert Symbol" className="rounded-lg px-2 py-1.5 text-xs font-extrabold text-stone-700 hover:bg-white min-h-[36px]">₹Ω</button>
          <span className="h-5 w-px bg-stone-200 mx-0.5 shrink-0" />
          <button
            type="button"
            onClick={() => { setInsertAt(blocks.length); setShowAddBlock(true); }}
            className="inline-flex items-center gap-1 rounded-xl bg-blue-600 text-white px-3 py-1.5 text-xs font-bold hover:bg-blue-700 shrink-0 min-h-[36px]"
          >
            <Plus className="h-3.5 w-3.5" /> Add Block
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="hidden md:inline text-[11px] font-semibold text-stone-400 mr-1">{saveStatus}</span>
          <button
            type="button"
            onClick={() => setShowAi((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-bold min-h-[36px] ${showAi ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white border-indigo-200 text-indigo-700 hover:bg-indigo-50'}`}
          >
            <Sparkles className="h-3.5 w-3.5" /> <span className="hidden sm:inline">AI Editor</span>
          </button>
          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            title="Revision History"
            aria-label="Revision History"
            className={`rounded-xl border p-2 min-h-[36px] ${showHistory ? 'bg-stone-900 text-white border-stone-900' : 'bg-white border-stone-200 text-stone-600'}`}
          >
            <History className="h-4 w-4" />
          </button>
          <div className="flex rounded-xl border border-stone-200 bg-white p-0.5 text-xs font-bold">
            <button type="button" onClick={() => setViewMode('edit')} className={`rounded-lg px-2.5 py-1 ${viewMode === 'edit' ? 'bg-blue-600 text-white' : 'text-stone-500'}`}>Edit</button>
            <button type="button" onClick={() => setViewMode('preview')} className={`rounded-lg px-2.5 py-1 inline-flex items-center gap-1 ${viewMode === 'preview' ? 'bg-blue-600 text-white' : 'text-stone-500'}`}><Eye className="h-3 w-3" /> Preview</button>
          </div>
        </div>
      </div>

      {/* Selected Block Text Style Bar */}
      {viewMode === 'edit' && selectedBlock && (selectedBlock.type === 'paragraph' || selectedBlock.type === 'heading' || selectedBlock.type === 'quote') && (
        <div className="flex flex-wrap items-center gap-2 border-b border-stone-100 bg-white px-3 py-1.5 text-xs">
          {selectedBlock.type === 'heading' && (
            <select
              value={selectedBlock.level || 2}
              onChange={(e) => updateBlock(selectedBlock.id, { level: Number(e.target.value) as 1 | 2 | 3 | 4 | 5 | 6 })}
              className="rounded-lg border border-stone-200 px-2 py-1 text-xs font-bold"
            >
              {[1, 2, 3, 4, 5, 6].map((lvl) => (
                <option key={lvl} value={lvl}>H{lvl}</option>
              ))}
            </select>
          )}
          <select
            value={selectedBlock.fontFamily || ''}
            onChange={(e) => updateBlock(selectedBlock.id, { fontFamily: e.target.value })}
            className="rounded-lg border border-stone-200 px-2 py-1 text-xs"
          >
            {SAFE_FONTS.map((f) => <option key={f.label} value={f.value}>{f.label}</option>)}
          </select>
          <select
            value={selectedBlock.fontSize || '16px'}
            onChange={(e) => updateBlock(selectedBlock.id, { fontSize: e.target.value })}
            className="rounded-lg border border-stone-200 px-2 py-1 text-xs"
            title="Font Size"
          >
            {FONT_SIZES.map((s) => <option key={s.label} value={s.value}>{s.label}</option>)}
          </select>
          <select
            value={selectedBlock.fontWeight || ''}
            onChange={(e) => updateBlock(selectedBlock.id, { fontWeight: e.target.value })}
            className="rounded-lg border border-stone-200 px-2 py-1 text-xs"
            title="Font Weight"
          >
            <option value="">Weight</option>
            <option value="400">Regular</option>
            <option value="500">Medium</option>
            <option value="600">Semi Bold</option>
            <option value="700">Bold</option>
            <option value="800">Extra Bold</option>
          </select>
          <select
            value={selectedBlock.lineHeight || ''}
            onChange={(e) => updateBlock(selectedBlock.id, { lineHeight: e.target.value })}
            className="rounded-lg border border-stone-200 px-2 py-1 text-xs"
            title="Line Height"
          >
            <option value="">Line Ht</option>
            <option value="1.3">Tight</option>
            <option value="1.5">Normal</option>
            <option value="1.75">Relaxed</option>
            <option value="2">Loose</option>
          </select>
          <div className="flex items-center gap-0.5 border border-stone-200 rounded-lg p-0.5">
            {(['left', 'center', 'right', 'justify'] as const).map((a) => {
              const Icon = a === 'left' ? AlignLeft : a === 'center' ? AlignCenter : a === 'right' ? AlignRight : AlignJustify;
              return (
                <button
                  key={a}
                  type="button"
                  onClick={() => updateBlock(selectedBlock.id, { align: a })}
                  title={`Align ${a}`}
                  className={`p-1 rounded ${selectedBlock.align === a ? 'bg-blue-50 text-blue-600' : 'text-stone-500'}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => updateBlock(selectedBlock.id, { fontFamily: '', fontSize: '', fontWeight: '', lineHeight: '', textColor: '', bgColor: '', align: 'left', bold: false, italic: false, underline: false, strikethrough: false })}
            className="text-[11px] font-bold text-stone-400 hover:text-stone-700"
          >
            Clear Style
          </button>
        </div>
      )}

      {/* AI Editor Drawer */}
      {showAi && (
        <div className="border-b border-indigo-100 bg-indigo-50/60 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-extrabold text-indigo-900 flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-indigo-600" /> DreamSync AI Editor (Permission-Gated)
            </p>
            <button type="button" onClick={() => setShowAi(false)} aria-label="Close AI"><X className="h-4 w-4 text-indigo-500" /></button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[
              'Add a 4-step career roadmap infographic',
              'Add a comparison table for skills',
              'Add a helpful tip callout',
              'Create a bar chart of top 2027 skills',
              'Analyze SEO, headings & missing alt text',
            ].map((quick) => (
              <button
                key={quick}
                type="button"
                onClick={() => { setAiPrompt(quick); runAiEditor(quick); }}
                className="rounded-full bg-white border border-indigo-200 px-3 py-1 text-[11px] font-bold text-indigo-700 hover:bg-indigo-100"
              >
                {quick}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && runAiEditor()}
              placeholder="Ask AI to create a block, table, chart, or audit SEO..."
              className="flex-1 rounded-xl border border-indigo-200 bg-white px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
            />
            <button
              type="button"
              disabled={aiBusy || !aiPrompt.trim()}
              onClick={() => runAiEditor()}
              className="rounded-xl bg-indigo-600 text-white px-4 py-2 text-xs font-bold hover:bg-indigo-700 disabled:opacity-50"
            >
              {aiBusy ? 'Thinking...' : 'Run'}
            </button>
          </div>
          {aiPreview && (
            <div className="rounded-2xl bg-white border border-indigo-200 p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-stone-900">{aiPreview.summary}</p>
                <span className="rounded-full bg-indigo-50 text-indigo-700 px-2 py-0.5 text-[10px] font-extrabold uppercase">
                  {aiPreview.riskLevel} risk
                </span>
              </div>
              {aiPreview.issues?.length > 0 && (
                <ul className="list-disc pl-5 text-xs text-stone-600 space-y-0.5">
                  {aiPreview.issues.map((it, i) => <li key={i}>{it}</li>)}
                </ul>
              )}
              {aiPreview.suggestedBlocks?.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-100">
                  <span className="text-[11px] font-semibold text-stone-500">
                    Proposed blocks: {aiPreview.suggestedBlocks.map((b) => b.type).join(', ')}
                  </span>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setAiPreview(null)} className="rounded-lg border border-stone-200 px-3 py-1 text-xs font-bold">Cancel</button>
                    <button type="button" onClick={applyAiSuggestions} className="rounded-lg bg-emerald-600 text-white px-3 py-1 text-xs font-bold inline-flex items-center gap-1">
                      <Check className="h-3.5 w-3.5" /> Apply
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Revision History Drawer */}
      {showHistory && (
        <div className="border-b border-stone-200 bg-stone-50 p-4 space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-extrabold text-stone-800">Revision History ({revisions.length})</p>
            <button type="button" onClick={() => setShowHistory(false)}><X className="h-4 w-4 text-stone-400" /></button>
          </div>
          {revisions.length === 0 ? (
            <p className="text-xs text-stone-500">No snapshots yet. Autosave creates versions as you edit.</p>
          ) : (
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {revisions.map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-2 rounded-xl bg-white border border-stone-200 px-3 py-2 text-xs">
                  <span><strong>{r.label}</strong> · {new Date(r.at).toLocaleTimeString()} ({r.blocks.length} blocks)</span>
                  <button type="button" onClick={() => { onRestoreRevision(r.blocks); setShowHistory(false); }} className="font-bold text-blue-600 hover:underline">Restore</button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Main Workspace */}
      {viewMode === 'preview' ? (
        <div className="p-4 sm:p-6 bg-stone-100/70 space-y-4">
          <div className="flex items-center justify-center gap-1.5">
            {([
              { id: 'desktop', icon: Monitor, label: 'Desktop' },
              { id: 'tablet', icon: Tablet, label: 'Tablet' },
              { id: 'mobile', icon: Smartphone, label: 'Mobile' },
            ] as const).map((d) => {
              const Icon = d.icon;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setPreviewDevice(d.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold ${previewDevice === d.id ? 'bg-stone-900 text-white' : 'bg-white border border-stone-200 text-stone-600'}`}
                >
                  <Icon className="h-3.5 w-3.5" /> {d.label}
                </button>
              );
            })}
          </div>
          <div
            className={`mx-auto rounded-3xl border border-stone-200 bg-white p-5 sm:p-8 shadow-sm transition-all ${
              previewDevice === 'mobile' ? 'max-w-[390px]' : previewDevice === 'tablet' ? 'max-w-[768px]' : 'max-w-3xl'
            }`}
          >
            {coverImage && (coverImage.startsWith('http') || coverImage.startsWith('/') || coverImage.startsWith('data:image/')) && !coverImage.includes('DreamSynclogo') && (
              <img src={coverImage} alt={title || 'Cover'} className="w-full max-h-72 object-cover rounded-2xl mb-5" />
            )}
            <h1 className="text-2xl sm:text-4xl font-extrabold text-stone-900 mb-5">{title || 'Untitled Article'}</h1>
            <div
              className="text-base text-stone-700 leading-relaxed space-y-4 [&_h1]:text-3xl [&_h1]:font-extrabold [&_h2]:text-2xl [&_h2]:font-extrabold [&_h3]:text-xl [&_h3]:font-bold [&_a]:text-blue-600 [&_a]:underline"
              dangerouslySetInnerHTML={{ __html: previewHtml }}
            />
          </div>
        </div>
      ) : (
        <div className="p-3 sm:p-5 space-y-3 min-h-[380px] bg-stone-50/30">
          {blocks.map((block, idx) => {
            const isSelected = block.id === selectedId;
            return (
              <div
                key={block.id}
                draggable
                onDragStart={() => setDragIdx(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDropReorder(idx)}
                onClick={() => setSelectedId(block.id)}
                className={`group relative rounded-2xl border bg-white p-3 sm:p-4 transition ${
                  isSelected ? 'border-blue-400 ring-2 ring-blue-500/15 shadow-xs' : 'border-stone-200 hover:border-stone-300'
                }`}
              >
                {/* Block Controls Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2 border-b border-stone-100">
                  <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-stone-400">
                    <GripVertical className="h-3.5 w-3.5 cursor-grab text-stone-300" />
                    <span>{block.type}</span>
                    {block.type === 'heading' && <span>H{block.level || 2}</span>}
                  </div>
                  <div className="flex items-center gap-0.5">
                    <button type="button" onClick={(e) => { e.stopPropagation(); moveBlock(idx, -1); }} disabled={idx === 0} aria-label="Move up" className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-100 disabled:opacity-25"><ArrowUp className="h-3.5 w-3.5" /></button>
                    <button type="button" onClick={(e) => { e.stopPropagation(); moveBlock(idx, 1); }} disabled={idx === blocks.length - 1} aria-label="Move down" className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-100 disabled:opacity-25"><ArrowDown className="h-3.5 w-3.5" /></button>
                    <button type="button" onClick={(e) => { e.stopPropagation(); duplicateBlock(idx); }} aria-label="Duplicate block" className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-100"><Copy className="h-3.5 w-3.5" /></button>
                    <button type="button" onClick={(e) => { e.stopPropagation(); setInsertAt(idx + 1); setShowAddBlock(true); }} aria-label="Insert block below" title="Add block below" className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50"><Plus className="h-3.5 w-3.5" /></button>
                    <button type="button" onClick={(e) => { e.stopPropagation(); setDeleteTargetId(block.id); }} aria-label="Delete block" className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                </div>

                {/* Block Body Editors */}
                {block.type === 'paragraph' && (
                  <textarea
                    value={(block.content || '').replace(/<[^>]+>/g, '')}
                    onChange={(e) => updateBlock(block.id, { content: e.target.value })}
                    rows={Math.max(2, Math.ceil(((block.content || '').length) / 85))}
                    placeholder="Write paragraph text here..."
                    style={{
                      textAlign: block.align || 'left',
                      fontFamily: block.fontFamily || undefined,
                      fontSize: block.fontSize || undefined,
                      fontWeight: block.fontWeight || (block.bold ? '700' : undefined),
                      fontStyle: block.italic ? 'italic' : undefined,
                      textDecoration: getTextDecoration(block),
                      lineHeight: block.lineHeight || undefined,
                      color: block.textColor || undefined,
                      background: block.bgColor || undefined,
                    }}
                    className="w-full resize-y rounded-xl p-2 text-sm text-stone-800 outline-none focus:bg-stone-50"
                  />
                )}

                {block.type === 'heading' && (
                  <input
                    value={(block.content || '').replace(/<[^>]+>/g, '')}
                    onChange={(e) => updateBlock(block.id, { content: e.target.value })}
                    placeholder={`Heading H${block.level || 2}...`}
                    style={{
                      textAlign: block.align || 'left',
                      fontFamily: block.fontFamily || undefined,
                      fontSize: block.fontSize || undefined,
                      fontWeight: block.fontWeight || (block.bold === false ? '600' : undefined),
                      fontStyle: block.italic ? 'italic' : undefined,
                      textDecoration: getTextDecoration(block),
                      lineHeight: block.lineHeight || undefined,
                      color: block.textColor || undefined,
                      background: block.bgColor || undefined,
                    }}
                    className={`w-full rounded-xl p-2 font-extrabold text-stone-900 outline-none focus:bg-stone-50 ${
                      block.level === 1 ? 'text-2xl' : block.level === 2 ? 'text-xl' : block.level === 3 ? 'text-lg' : 'text-base'
                    }`}
                  />
                )}

                {(block.type === 'bulletList' || block.type === 'orderedList' || block.type === 'checklist') && (
                  <div className="space-y-2">
                    {block.type !== 'checklist' && (
                      <div className="flex flex-wrap gap-2 items-center text-[11px]">
                        <select
                          value={block.listStyle || (block.type === 'bulletList' ? 'disc' : 'decimal')}
                          onChange={(e) => updateBlock(block.id, { listStyle: e.target.value as EditorBlock['listStyle'] })}
                          className="rounded-lg border border-stone-200 px-2 py-1"
                        >
                          {block.type === 'bulletList' ? (
                            <>
                              <option value="disc">• Disc</option>
                              <option value="circle">○ Circle</option>
                              <option value="square">▪ Square</option>
                            </>
                          ) : (
                            <>
                              <option value="decimal">1, 2, 3</option>
                              <option value="upper-alpha">A, B, C</option>
                              <option value="lower-alpha">a, b, c</option>
                              <option value="upper-roman">I, II, III</option>
                              <option value="lower-roman">i, ii, iii</option>
                            </>
                          )}
                        </select>
                        {block.type === 'orderedList' && (
                          <input
                            type="number"
                            min={1}
                            value={block.listStart || 1}
                            onChange={(e) => updateBlock(block.id, { listStart: Number(e.target.value) || 1 })}
                            className="w-20 rounded-lg border border-stone-200 px-2 py-1"
                            title="Start number"
                          />
                        )}
                      </div>
                    )}
                    {(block.items || []).map((item, ii) => (
                      <div key={ii} className="flex items-center gap-2">
                        {block.type === 'checklist' ? (
                          <input
                            type="checkbox"
                            checked={Boolean(block.checked?.[ii])}
                            onChange={(e) => {
                              const nextChecked = [...(block.checked || [])];
                              nextChecked[ii] = e.target.checked;
                              updateBlock(block.id, { checked: nextChecked });
                            }}
                          />
                        ) : (
                          <span className="text-xs font-bold text-stone-400 w-5 text-center">
                            {block.type === 'bulletList' ? '•' : `${(block.listStart || 1) + ii}.`}
                          </span>
                        )}
                        <input
                          value={item}
                          onChange={(e) => {
                            const nextItems = [...(block.items || [])];
                            nextItems[ii] = e.target.value;
                            updateBlock(block.id, { items: nextItems });
                          }}
                          className="flex-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => updateBlock(block.id, {
                            items: (block.items || []).filter((_, x) => x !== ii),
                            checked: (block.checked || []).filter((_, x) => x !== ii),
                          })}
                          className="p-1 text-rose-500 hover:bg-rose-50 rounded"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => updateBlock(block.id, { items: [...(block.items || []), 'New item'], checked: [...(block.checked || []), false] })}
                      className="text-xs font-bold text-blue-600 hover:underline inline-flex items-center gap-1"
                    >
                      <Plus className="h-3 w-3" /> Add Item
                    </button>
                  </div>
                )}

                {block.type === 'quote' && (
                  <div className="space-y-2 border-l-4 border-blue-500 pl-3">
                    <textarea
                      value={block.content || ''}
                      onChange={(e) => updateBlock(block.id, { content: e.target.value })}
                      rows={2}
                      placeholder="Quote text..."
                      className="w-full rounded-lg border border-stone-200 p-2 text-sm italic"
                    />
                    <input
                      value={block.title || ''}
                      onChange={(e) => updateBlock(block.id, { title: e.target.value })}
                      placeholder="Author / Source (optional)"
                      className="w-full rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                )}

                {block.type === 'divider' && <hr className="border-t border-stone-200 my-2" />}

                {block.type === 'image' && (
                  <div className="space-y-3">
                    {block.url ? (
                      <div className={`flex ${block.align === 'left' ? 'justify-start' : block.align === 'right' ? 'justify-end' : 'justify-center'}`}>
                        <img
                          src={block.url}
                          alt={block.alt || 'Article image'}
                          style={{
                            width: `${block.width || 100}%`,
                            borderRadius: `${block.radius ?? 14}px`,
                            transform: block.rotate ? `rotate(${block.rotate}deg)` : undefined,
                          }}
                          className={`max-h-72 object-contain ${block.border ? 'border border-stone-300' : ''}`}
                        />
                      </div>
                    ) : (
                      <button type="button" onClick={() => { setSelectedId(block.id); setShowImage(true); }} className="w-full rounded-xl border-2 border-dashed border-stone-300 p-6 text-xs font-bold text-blue-600 hover:border-blue-400">
                        + Upload or Insert Image
                      </button>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <input value={block.alt || ''} onChange={(e) => updateBlock(block.id, { alt: e.target.value })} placeholder="Alt text (SEO/a11y)" className="rounded-lg border border-stone-200 px-2.5 py-1.5" />
                      <input value={block.caption || ''} onChange={(e) => updateBlock(block.id, { caption: e.target.value })} placeholder="Caption (optional)" className="rounded-lg border border-stone-200 px-2.5 py-1.5" />
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-stone-600">
                      <label className="flex items-center gap-1.5">Width: {block.width || 100}%
                        <input type="range" min={25} max={100} value={block.width || 100} onChange={(e) => updateBlock(block.id, { width: Number(e.target.value) })} />
                      </label>
                      <label className="flex items-center gap-1.5">Radius: {block.radius ?? 14}px
                        <input type="range" min={0} max={32} value={block.radius ?? 14} onChange={(e) => updateBlock(block.id, { radius: Number(e.target.value) })} />
                      </label>
                      <button type="button" onClick={() => updateBlock(block.id, { rotate: ((block.rotate || 0) + 90) % 360 })} className="rounded-lg border border-stone-200 px-2 py-1">Rotate 90°</button>
                      <button type="button" onClick={() => updateBlock(block.id, { border: !block.border })} className={`rounded-lg border px-2 py-1 ${block.border ? 'bg-blue-50 border-blue-300 text-blue-700' : 'border-stone-200'}`}>Border</button>
                      <button type="button" onClick={() => { setSelectedId(block.id); setShowImage(true); }} className="rounded-lg bg-stone-100 px-2.5 py-1 font-bold">Replace</button>
                    </div>
                  </div>
                )}

                {(block.type === 'video' || block.type === 'embed') && (
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <input value={block.url || ''} onChange={(e) => updateBlock(block.id, { url: e.target.value })} placeholder="YouTube, Vimeo, Google Maps, or .mp4 URL" className="flex-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs" />
                      <button type="button" onClick={() => { setSelectedId(block.id); setShowVideo(true); }} className="rounded-lg bg-blue-50 text-blue-700 px-3 py-1.5 text-xs font-bold">Pick / Verify</button>
                    </div>
                    <input value={block.caption || ''} onChange={(e) => updateBlock(block.id, { caption: e.target.value })} placeholder="Caption (optional)" className="w-full rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs" />
                  </div>
                )}

                {block.type === 'linkCard' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <input value={block.url || ''} onChange={(e) => updateBlock(block.id, { url: e.target.value })} placeholder="https://... or /resume-builder" className="rounded-lg border border-stone-200 px-2.5 py-1.5" />
                    <input value={block.title || ''} onChange={(e) => updateBlock(block.id, { title: e.target.value })} placeholder="Card title" className="rounded-lg border border-stone-200 px-2.5 py-1.5 font-bold" />
                    <input value={block.description || ''} onChange={(e) => updateBlock(block.id, { description: e.target.value })} placeholder="Short description" className="rounded-lg border border-stone-200 px-2.5 py-1.5 sm:col-span-2" />
                    <input value={block.buttonText || ''} onChange={(e) => updateBlock(block.id, { buttonText: e.target.value })} placeholder="Button text (optional)" className="rounded-lg border border-stone-200 px-2.5 py-1.5" />
                    <label className="inline-flex items-center gap-2 font-semibold text-stone-600"><input type="checkbox" checked={Boolean(block.openNewTab)} onChange={(e) => updateBlock(block.id, { openNewTab: e.target.checked })} /> Open in new tab</label>
                  </div>
                )}

                {block.type === 'button' && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                    <input value={block.buttonText || ''} onChange={(e) => updateBlock(block.id, { buttonText: e.target.value })} placeholder="Button label" className="rounded-lg border border-stone-200 px-2.5 py-1.5 font-bold" />
                    <input value={block.url || ''} onChange={(e) => updateBlock(block.id, { url: e.target.value })} placeholder="/ikigai or https://..." className="rounded-lg border border-stone-200 px-2.5 py-1.5" />
                    <select value={block.align || 'left'} onChange={(e) => updateBlock(block.id, { align: e.target.value as 'left' | 'center' | 'right' })} className="rounded-lg border border-stone-200 px-2.5 py-1.5">
                      <option value="left">Align Left</option>
                      <option value="center">Align Center</option>
                      <option value="right">Align Right</option>
                    </select>
                  </div>
                )}

                {block.type === 'callout' && (
                  <div className="space-y-2 rounded-xl p-3" style={{ background: CALLOUT_META[block.variant || 'info'].bg, borderLeft: `4px solid ${CALLOUT_META[block.variant || 'info'].border}` }}>
                    <div className="flex flex-wrap gap-2">
                      <select value={block.variant || 'info'} onChange={(e) => updateBlock(block.id, { variant: e.target.value as CalloutVariant })} className="rounded-lg border border-stone-200 bg-white px-2 py-1 text-xs font-bold">
                        {(Object.keys(CALLOUT_META) as CalloutVariant[]).map((v) => <option key={v} value={v}>{CALLOUT_META[v].label}</option>)}
                      </select>
                      <input value={block.title || ''} onChange={(e) => updateBlock(block.id, { title: e.target.value })} placeholder="Callout title" className="flex-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs font-bold" />
                    </div>
                    <textarea value={block.content || ''} onChange={(e) => updateBlock(block.id, { content: e.target.value })} rows={2} placeholder="Callout message..." className="w-full rounded-lg border border-stone-200 bg-white p-2 text-xs" />
                  </div>
                )}

                {block.type === 'table' && (
                  <div className="space-y-2">
                    <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
                      <button type="button" onClick={() => updateBlock(block.id, { rows: [...(block.rows || []), new Array((block.rows?.[0]?.length || 3)).fill('')] })} className="rounded-lg bg-blue-50 text-blue-700 px-2.5 py-1">+ Row</button>
                      <button type="button" onClick={() => updateBlock(block.id, { rows: (block.rows || []).map((r) => [...r, '']) })} className="rounded-lg bg-blue-50 text-blue-700 px-2.5 py-1">+ Column</button>
                      <button type="button" onClick={() => (block.rows?.length || 0) > 1 && updateBlock(block.id, { rows: (block.rows || []).slice(0, -1) })} className="rounded-lg bg-stone-100 text-stone-700 px-2.5 py-1">− Row</button>
                      <button type="button" onClick={() => (block.rows?.[0]?.length || 0) > 1 && updateBlock(block.id, { rows: (block.rows || []).map((r) => r.slice(0, -1)) })} className="rounded-lg bg-stone-100 text-stone-700 px-2.5 py-1">− Column</button>
                      <label className="inline-flex items-center gap-1 ml-2 text-stone-600"><input type="checkbox" checked={Boolean(block.hasHeader)} onChange={(e) => updateBlock(block.id, { hasHeader: e.target.checked })} /> Header</label>
                      <label className="inline-flex items-center gap-1 text-stone-600"><input type="checkbox" checked={Boolean(block.striped)} onChange={(e) => updateBlock(block.id, { striped: e.target.checked })} /> Striped</label>
                    </div>
                    <div className="overflow-x-auto rounded-xl border border-stone-200">
                      <table className="w-full text-xs border-collapse min-w-[340px]">
                        <tbody>
                          {(block.rows || []).map((row, ri) => (
                            <tr key={ri} className={block.hasHeader && ri === 0 ? 'bg-stone-100 font-bold' : block.striped && ri % 2 === 1 ? 'bg-stone-50' : ''}>
                              {row.map((cell, ci) => (
                                <td key={ci} className="border border-stone-200 p-1">
                                  <input
                                    value={cell}
                                    onChange={(e) => {
                                      const nextRows = (block.rows || []).map((r, x) => (x === ri ? r.map((c, y) => (y === ci ? e.target.value : c)) : r));
                                      updateBlock(block.id, { rows: nextRows });
                                    }}
                                    className="w-full bg-transparent px-1.5 py-1 outline-none"
                                  />
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {block.type === 'code' && (
                  <div className={`${expandedCodeId === block.id ? 'fixed inset-4 z-[10060] shadow-2xl' : ''} rounded-xl bg-slate-900 text-slate-100 overflow-hidden flex flex-col`}>
                    <div className="flex items-center justify-between bg-slate-800 px-3 py-1.5 text-xs">
                      <select value={block.language || 'javascript'} onChange={(e) => updateBlock(block.id, { language: e.target.value })} className="rounded bg-slate-700 text-slate-100 px-2 py-0.5 text-xs">
                        {CODE_LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
                      </select>
                      <div className="flex items-center gap-2">
                        <button type="button" onClick={() => { navigator.clipboard.writeText(block.content || ''); onNotify('Code copied!'); }} className="inline-flex items-center gap-1 text-slate-300 hover:text-white"><Copy className="h-3.5 w-3.5" /> Copy</button>
                        <button
                          type="button"
                          onClick={() => {
                            const blob = new Blob([block.content || ''], { type: 'text/plain;charset=utf-8' });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = `snippet.${block.language || 'txt'}`;
                            a.click();
                            URL.revokeObjectURL(url);
                            onNotify('Code downloaded!');
                          }}
                          className="inline-flex items-center gap-1 text-slate-300 hover:text-white"
                        >
                          <Download className="h-3.5 w-3.5" /> Download
                        </button>
                        <button type="button" onClick={() => setExpandedCodeId(expandedCodeId === block.id ? null : block.id)} className="text-slate-300 hover:text-white">
                          {expandedCodeId === block.id ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                    </div>
                    <textarea
                      value={block.content || ''}
                      onChange={(e) => updateBlock(block.id, { content: e.target.value })}
                      rows={expandedCodeId === block.id ? 24 : 6}
                      spellCheck={false}
                      className="w-full flex-1 bg-slate-900 p-3 font-mono text-xs text-slate-100 outline-none resize-y"
                    />
                  </div>
                )}

                {block.type === 'infographic' && (
                  <div className="space-y-3 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 p-3 border border-blue-100">
                    <input value={block.title || ''} onChange={(e) => updateBlock(block.id, { title: e.target.value })} placeholder="Infographic title" className="w-full rounded-lg border border-blue-200 bg-white px-2.5 py-1.5 text-xs font-extrabold" />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {(block.cards || []).map((c, ci) => (
                        <div key={ci} className="rounded-xl bg-white border border-stone-200 p-2.5 space-y-1.5" style={{ borderTop: `3px solid ${c.color || '#2563eb'}` }}>
                          <div className="flex items-center gap-1.5">
                            <input value={c.title} onChange={(e) => {
                              const next = [...(block.cards || [])]; next[ci] = { ...c, title: e.target.value };
                              updateBlock(block.id, { cards: next });
                            }} className="flex-1 text-xs font-bold border border-stone-200 rounded px-2 py-1" />
                            <input type="color" value={c.color || '#2563eb'} onChange={(e) => {
                              const next = [...(block.cards || [])]; next[ci] = { ...c, color: e.target.value };
                              updateBlock(block.id, { cards: next });
                            }} className="h-6 w-6 rounded cursor-pointer" />
                            <button type="button" onClick={() => updateBlock(block.id, { cards: (block.cards || []).filter((_, x) => x !== ci) })} className="text-rose-500"><X className="h-3.5 w-3.5" /></button>
                          </div>
                          <input value={c.subtitle} onChange={(e) => {
                            const next = [...(block.cards || [])]; next[ci] = { ...c, subtitle: e.target.value };
                            updateBlock(block.id, { cards: next });
                          }} className="w-full text-xs border border-stone-200 rounded px-2 py-1" />
                        </div>
                      ))}
                    </div>
                    <button type="button" onClick={() => updateBlock(block.id, { cards: [...(block.cards || []), { title: 'New Step', subtitle: 'Description', color: BLOCK_COLORS[(block.cards?.length || 0) % BLOCK_COLORS.length] }] })} className="text-xs font-bold text-blue-700 hover:underline inline-flex items-center gap-1"><Plus className="h-3 w-3" /> Add Card</button>
                  </div>
                )}

                {block.type === 'chart' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <input value={block.title || ''} onChange={(e) => updateBlock(block.id, { title: e.target.value })} placeholder="Chart title" className="rounded-lg border border-stone-200 px-2.5 py-1.5 font-bold" />
                      <select value={block.chartType || 'bar'} onChange={(e) => updateBlock(block.id, { chartType: e.target.value as ChartType })} className="rounded-lg border border-stone-200 px-2.5 py-1.5">
                        <option value="bar">Bar Chart</option>
                        <option value="horizontalBar">Horizontal Bar</option>
                        <option value="pie">Pie Chart</option>
                        <option value="donut">Donut Chart</option>
                        <option value="line">Line Chart</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      {(block.chartData || []).map((d, di) => (
                        <div key={di} className="flex items-center gap-2 text-xs">
                          <input type="color" value={d.color || '#2563eb'} onChange={(e) => {
                            const next = [...(block.chartData || [])]; next[di] = { ...d, color: e.target.value };
                            updateBlock(block.id, { chartData: next });
                          }} className="h-7 w-7 rounded cursor-pointer shrink-0" />
                          <input value={d.label} onChange={(e) => {
                            const next = [...(block.chartData || [])]; next[di] = { ...d, label: e.target.value };
                            updateBlock(block.id, { chartData: next });
                          }} placeholder="Label" className="flex-1 rounded-lg border border-stone-200 px-2 py-1" />
                          <input type="number" value={d.value} onChange={(e) => {
                            const next = [...(block.chartData || [])]; next[di] = { ...d, value: Number(e.target.value) || 0 };
                            updateBlock(block.id, { chartData: next });
                          }} placeholder="Value" className="w-24 rounded-lg border border-stone-200 px-2 py-1" />
                          <button type="button" onClick={() => updateBlock(block.id, { chartData: (block.chartData || []).filter((_, x) => x !== di) })} className="text-rose-500 p-1"><X className="h-3.5 w-3.5" /></button>
                        </div>
                      ))}
                      <button type="button" onClick={() => updateBlock(block.id, { chartData: [...(block.chartData || []), { label: 'New', value: 50, color: BLOCK_COLORS[(block.chartData?.length || 0) % BLOCK_COLORS.length] }] })} className="text-xs font-bold text-blue-600 hover:underline inline-flex items-center gap-1"><Plus className="h-3 w-3" /> Add Data Point</button>
                    </div>
                  </div>
                )}

                {block.type === 'map' && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                    <input value={block.mapLabel || ''} onChange={(e) => updateBlock(block.id, { mapLabel: e.target.value })} placeholder="Location label (e.g. Bengaluru)" className="rounded-lg border border-stone-200 px-2.5 py-1.5 sm:col-span-3 font-bold" />
                    <input type="number" step="0.0001" value={block.lat ?? 12.9716} onChange={(e) => updateBlock(block.id, { lat: Number(e.target.value) })} placeholder="Latitude" className="rounded-lg border border-stone-200 px-2.5 py-1.5" />
                    <input type="number" step="0.0001" value={block.lng ?? 77.5946} onChange={(e) => updateBlock(block.id, { lng: Number(e.target.value) })} placeholder="Longitude" className="rounded-lg border border-stone-200 px-2.5 py-1.5" />
                    <input type="number" min={200} max={500} value={block.mapHeight ?? 300} onChange={(e) => updateBlock(block.id, { mapHeight: Number(e.target.value) })} placeholder="Height (px)" className="rounded-lg border border-stone-200 px-2.5 py-1.5" />
                    <p className="text-[10px] text-stone-400 sm:col-span-3">Uses OpenStreetMap (free, zero API key required) with attribution.</p>
                  </div>
                )}
              </div>
            );
          })}

          <button
            type="button"
            onClick={() => { setInsertAt(blocks.length); setShowAddBlock(true); }}
            className="w-full rounded-2xl border-2 border-dashed border-stone-300 bg-white py-3 text-xs font-bold text-stone-500 hover:border-blue-400 hover:text-blue-600 transition flex items-center justify-center gap-1.5"
          >
            <Plus className="h-4 w-4" /> Add Block
          </button>
        </div>
      )}

      {/* In-App Modals (ZERO browser prompt/alert/confirm!) */}
      <AddBlockModal open={showAddBlock} onClose={() => setShowAddBlock(false)} onAdd={(type) => addBlockAt(type, insertAt)} />
      <LinkModal
        open={showLink}
        onClose={() => setShowLink(false)}
        onInsert={({ url, text, newTab, nofollow }) => {
          const nb = createBlock('linkCard');
          nb.url = url;
          nb.title = text;
          nb.openNewTab = newTab;
          nb.nofollow = nofollow;
          nb.description = '';
          nb.buttonText = 'Open Link';
          const next = [...blocks, nb];
          commit(next);
          setSelectedId(nb.id);
        }}
      />
      <ImageInsertModal
        open={showImage}
        onClose={() => setShowImage(false)}
        onInsert={({ url, alt, caption }) => {
          if (selectedBlock?.type === 'image') {
            updateBlock(selectedBlock.id, { url, alt, caption });
          } else {
            const nb = createBlock('image');
            nb.url = url;
            nb.alt = alt;
            nb.caption = caption;
            commit([...blocks, nb]);
            setSelectedId(nb.id);
          }
        }}
      />
      <VideoInsertModal
        open={showVideo}
        onClose={() => setShowVideo(false)}
        onInsert={({ url, caption }) => {
          if (selectedBlock && (selectedBlock.type === 'video' || selectedBlock.type === 'embed')) {
            updateBlock(selectedBlock.id, { url, caption });
          } else {
            const nb = createBlock('video');
            nb.url = url;
            nb.caption = caption;
            commit([...blocks, nb]);
            setSelectedId(nb.id);
          }
        }}
      />
      <SymbolPickerModal
        open={showSymbols}
        onClose={() => setShowSymbols(false)}
        onSelect={(sym) => {
          if (selectedBlock && (selectedBlock.type === 'paragraph' || selectedBlock.type === 'heading' || selectedBlock.type === 'quote')) {
            updateBlock(selectedBlock.id, { content: `${selectedBlock.content || ''}${sym}` });
          } else {
            navigator.clipboard.writeText(sym).catch(() => {});
            onNotify(`Symbol "${sym}" copied — paste into any field.`);
          }
        }}
      />
      <ColorPickerModal
        open={colorTarget !== null}
        title={colorTarget === 'bg' ? 'Highlight / Background Color' : 'Text Color'}
        onClose={() => setColorTarget(null)}
        onSelect={(color) => {
          if (!selectedBlock) return;
          if (colorTarget === 'text') updateBlock(selectedBlock.id, { textColor: color });
          if (colorTarget === 'bg') updateBlock(selectedBlock.id, { bgColor: color });
        }}
      />
      <ConfirmDialog
        open={Boolean(deleteTargetId)}
        title="Delete Block?"
        message="This block will be removed from the draft. You can still Undo right after."
        confirmLabel="Delete"
        danger
        onConfirm={() => deleteTargetId && removeBlock(deleteTargetId)}
        onCancel={() => setDeleteTargetId(null)}
      />

      {/* Command Palette (Ctrl/Cmd + K) */}
      {showCmd && (
        <div onClick={() => setShowCmd(false)} className="fixed inset-0 z-[10070] bg-black/45 backdrop-blur-xs flex items-start justify-center pt-20 p-4">
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-2xl bg-white border border-stone-200 shadow-2xl overflow-hidden">
            <div className="flex items-center gap-2 border-b border-stone-100 px-3 py-2.5">
              <Search className="h-4 w-4 text-stone-400" />
              <input
                autoFocus
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder="Type a command (e.g. table, chart, preview, ai)..."
                className="flex-1 text-sm outline-none"
              />
              <button type="button" onClick={() => setShowCmd(false)} className="text-[10px] font-bold text-stone-400 border border-stone-200 rounded px-1.5 py-0.5">ESC</button>
            </div>
            <div className="max-h-72 overflow-y-auto p-1.5">
              {[
                { label: 'Insert Table', run: () => addBlockAt('table', blocks.length) },
                { label: 'Insert Chart / Graph', run: () => addBlockAt('chart', blocks.length) },
                { label: 'Insert Infographic', run: () => addBlockAt('infographic', blocks.length) },
                { label: 'Insert Callout Box', run: () => addBlockAt('callout', blocks.length) },
                { label: 'Insert Image', run: () => { addBlockAt('image', blocks.length); } },
                { label: 'Insert Code Block', run: () => addBlockAt('code', blocks.length) },
                { label: 'Insert Map (OpenStreetMap)', run: () => addBlockAt('map', blocks.length) },
                { label: 'Insert Link Card', run: () => setShowLink(true) },
                { label: 'Open Symbol Picker', run: () => setShowSymbols(true) },
                { label: 'Open AI Editor', run: () => setShowAi(true) },
                { label: 'Switch to Mobile Preview', run: () => { setViewMode('preview'); setPreviewDevice('mobile'); } },
                { label: 'Switch to Desktop Preview', run: () => { setViewMode('preview'); setPreviewDevice('desktop'); } },
                { label: 'Open Revision History', run: () => setShowHistory(true) },
                { label: 'Undo Last Change', run: undo },
                { label: 'Redo Change', run: redo },
              ]
                .filter((item) => item.label.toLowerCase().includes(cmdQuery.trim().toLowerCase()))
                .map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => { item.run(); setShowCmd(false); }}
                    className="w-full text-left rounded-xl px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-blue-50 hover:text-blue-700 transition"
                  >
                    {item.label}
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
