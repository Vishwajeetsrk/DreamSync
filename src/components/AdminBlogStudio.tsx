'use client';

import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  CheckCircle2,
  Copy,
  FilePlus2,
  Save,
  Search,
  Send,
  Share2,
  Trash2,
  Upload,
  Video,
  ExternalLink,
  AlertCircle,
  Sparkles,
  Loader2,
} from 'lucide-react';
import Link from 'next/link';
import { compressImage, formatBytes } from '@/lib/media-compress';
import {
  blocksToHtml,
  countDocumentWords,
  createBlock,
  evaluateContentHealth,
  htmlToBlocks,
  type EditorBlock,
} from '@/lib/blog-blocks';
import RichBlockEditor from '@/components/editor/RichBlockEditor';
import { ConfirmDialog } from '@/components/editor/EditorModals';

interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  contentHtml: string;
  coverImage: string;
  videoUrl: string;
  authorName: string;
  tags: string[];
  seoTitle: string;
  seoDescription: string;
  status: 'draft' | 'published';
  readMinutes: number;
  updatedAt: string;
}

interface Revision {
  id: string;
  at: string;
  label: string;
  blocks: EditorBlock[];
}

interface Props {
  getAuthHeaders: () => Promise<HeadersInit>;
  onNotify: (msg: string) => void;
}

const DRAFT_KEY = 'ds_blog_studio_autosave_v2';

const EMPTY_META = {
  id: '',
  title: '',
  slug: '',
  excerpt: '',
  coverImage: '',
  videoUrl: '',
  tagsText: '',
  seoTitle: '',
  seoDescription: '',
  status: 'draft' as 'draft' | 'published',
};

export default function AdminBlogStudio({ getAuthHeaders, onNotify }: Props) {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [meta, setMeta] = useState(EMPTY_META);
  const [blocks, setBlocks] = useState<EditorBlock[]>([createBlock('paragraph')]);
  const [revisions, setRevisions] = useState<Revision[]>([]);
  const [saving, setSaving] = useState(false);
  const [aiFixing, setAiFixing] = useState(false);
  const [saveStatus, setSaveStatus] = useState('Saved');
  const [deletePostId, setDeletePostId] = useState<string | null>(null);
  const autosaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleAiAutoFix = async () => {
    setAiFixing(true);
    try {
      const topic = meta.title.trim() || 'How to Build a Strong Career & ATS Resume in 2026–2027';
      const nextTitle = meta.title.trim().length >= 5 ? meta.title.trim() : topic;
      const nextSeoTitle =
        meta.seoTitle.trim().length >= 10 && meta.seoTitle.trim().length <= 70
          ? meta.seoTitle.trim()
          : `${nextTitle.slice(0, 52)} | DreamSync`;
      const nextSeoDesc =
        meta.seoDescription.trim().length >= 40 && meta.seoDescription.trim().length <= 170
          ? meta.seoDescription.trim()
          : `Practical step-by-step guide on ${nextTitle.slice(0, 70)} for Indian students and freshers using DreamSync free AI career tools.`;
      const nextExcerpt = meta.excerpt.trim().length >= 20 ? meta.excerpt.trim() : nextSeoDesc;
      const nextTags = meta.tagsText.trim() ? meta.tagsText : 'Career Guide, Students, 2026–2027, DreamSync';

      let nextBlocks = blocks.map((b) =>
        b.type === 'image' && !b.alt?.trim()
          ? { ...b, alt: `${nextTitle} illustration` }
          : b
      );

      const hasHeading = nextBlocks.some((b) => b.type === 'heading');
      const currentWords = countDocumentWords(nextBlocks);
      if (!hasHeading || currentWords < 100) {
        const headers = await getAuthHeaders();
        const res = await fetch('/api/blog/ai', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...headers },
          body: JSON.stringify({
            instruction: `Upgrade this article titled "${nextTitle}" with a clear H2 heading, 2 practical paragraphs (150+ words total), and actionable bullet points tailored for Indian students in 2026–2027.`,
            blocks: nextBlocks,
          }),
        });
        if (res.ok) {
          const data = await res.json().catch(() => ({}));
          if (Array.isArray(data.suggestedBlocks) && data.suggestedBlocks.length > 0) {
            const added: EditorBlock[] = data.suggestedBlocks.map((raw: any) => ({
              ...createBlock((raw.type || 'paragraph') as EditorBlock['type']),
              ...raw,
              id: `blk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            }));
            nextBlocks = [...nextBlocks.filter((b) => (b.content || '').trim().length > 0), ...added];
          }
        }
        if (!nextBlocks.some((b) => b.type === 'heading')) {
          nextBlocks = [
            { ...createBlock('heading'), level: 2, content: `Step-by-Step Guide: ${nextTitle}` },
            ...nextBlocks,
          ];
        }
      }

      setMeta((m) => ({
        ...m,
        title: nextTitle,
        seoTitle: nextSeoTitle,
        seoDescription: nextSeoDesc,
        excerpt: nextExcerpt,
        tagsText: nextTags,
      }));
      setBlocks(nextBlocks);
      setSaveStatus('Unsaved changes — AI upgraded!');
      onNotify('AI Auto-Fixed title, SEO metadata, headings, and image alt text! Review and save.');
    } catch {
      onNotify('AI Auto-Fix encountered an issue. Please try again.');
    } finally {
      setAiFixing(false);
    }
  };

  const loadPosts = useCallback(async () => {
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/blog?all=1', { headers });
      if (res.ok) {
        const data = await res.json();
        setPosts(data.posts || []);
      }
    } catch {
      // handled silently
    }
  }, [getAuthHeaders]);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  // Debounced local autosave & offline recovery
  useEffect(() => {
    if (!meta.title && blocks.length === 1 && !blocks[0].content) return;
    setSaveStatus(typeof navigator !== 'undefined' && !navigator.onLine ? 'Offline — saving locally' : 'Saving...');
    if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    autosaveTimer.current = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify({ meta, blocks, savedAt: Date.now() }));
        setSaveStatus(typeof navigator !== 'undefined' && !navigator.onLine ? 'Offline — saved locally' : 'Saved locally');
      } catch {
        setSaveStatus('Unsaved changes');
      }
    }, 900);
    return () => {
      if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    };
  }, [meta, blocks]);

  const selectPost = (post: BlogPost) => {
    setMeta({
      id: post.id,
      title: post.title,
      slug: post.slug,
      excerpt: post.excerpt,
      coverImage: post.coverImage,
      videoUrl: post.videoUrl,
      tagsText: post.tags.join(', '),
      seoTitle: post.seoTitle,
      seoDescription: post.seoDescription,
      status: post.status,
    });
    const parsed = htmlToBlocks(post.contentHtml);
    setBlocks(parsed);
    setRevisions([{ id: `rev_${Date.now()}`, at: post.updatedAt, label: 'Loaded version', blocks: parsed }]);
    setSaveStatus('Saved');
  };

  const resetNew = () => {
    setMeta(EMPTY_META);
    setBlocks([createBlock('paragraph')]);
    setRevisions([]);
    setSaveStatus('Ready');
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      // ignore
    }
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const result = await compressImage(file, 'hd');
      setMeta((m) => ({ ...m, coverImage: result.dataUrl }));
      onNotify(`Cover image compressed (${formatBytes(result.originalBytes)} → ${formatBytes(result.compressedBytes)})`);
    } catch (err: any) {
      onNotify(err?.message || 'Failed to compress cover image.');
    }
  };

  const handleSave = async (status: 'draft' | 'published') => {
    if (!meta.title.trim()) {
      onNotify('Please enter an article title before saving.');
      return;
    }
    const contentHtml = blocksToHtml(blocks);
    if (!contentHtml || contentHtml.replace(/<[^>]+>/g, '').trim().length < 5) {
      onNotify('Please add some content to the article before saving.');
      return;
    }
    setSaving(true);
    setSaveStatus('Saving...');
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/blog', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({
          id: meta.id || undefined,
          slug: meta.slug || undefined,
          title: meta.title.trim(),
          excerpt: meta.excerpt,
          coverImage: meta.coverImage,
          videoUrl: meta.videoUrl,
          tags: meta.tagsText.split(',').map((t) => t.trim()).filter(Boolean),
          seoTitle: meta.seoTitle || meta.title.trim(),
          seoDescription: meta.seoDescription || meta.excerpt,
          contentHtml,
          status,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSaveStatus('Unsaved changes');
        onNotify(data.details || data.error || 'Failed to save post.');
        return;
      }
      setMeta((m) => ({ ...m, id: data.post.id, slug: data.post.slug, status: data.post.status }));
      setRevisions((r) => [
        { id: `rev_${Date.now()}`, at: new Date().toISOString(), label: status === 'published' ? 'Published' : 'Saved Draft', blocks: JSON.parse(JSON.stringify(blocks)) },
        ...r.slice(0, 14),
      ]);
      setSaveStatus(status === 'published' ? 'Published live' : 'Draft saved');
      onNotify(status === 'published' ? 'Post published live!' : 'Draft saved.');
      loadPosts();
    } catch {
      setSaveStatus('Offline — saved locally');
      onNotify('Could not reach server. Your draft is safely saved locally.');
    } finally {
      setSaving(false);
    }
  };

  const confirmDeletePost = async () => {
    if (!deletePostId) return;
    const id = deletePostId;
    setDeletePostId(null);
    const headers = await getAuthHeaders();
    const res = await fetch(`/api/blog?id=${encodeURIComponent(id)}`, { method: 'DELETE', headers });
    if (res.ok) {
      onNotify('Post deleted.');
      if (meta.id === id) resetNew();
      loadPosts();
    }
  };

  // Keyboard shortcut: Ctrl/Cmd + S to Save Draft
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (!saving && meta.title.trim()) {
          handleSave('draft');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const duplicatePost = (post: BlogPost) => {
    setMeta({
      id: '',
      title: `${post.title} (Copy)`,
      slug: '',
      excerpt: post.excerpt,
      coverImage: post.coverImage,
      videoUrl: post.videoUrl,
      tagsText: post.tags.join(', '),
      seoTitle: post.seoTitle,
      seoDescription: post.seoDescription,
      status: 'draft',
    });
    const parsed = htmlToBlocks(post.contentHtml);
    setBlocks(parsed);
    setSaveStatus('Unsaved copy');
    onNotify('Duplicated into a new draft — click "Save Draft" or "Publish Live".');
  };

  const wordCount = countDocumentWords(blocks);
  const readMinutes = Math.max(1, Math.ceil(wordCount / 200));
  const health = evaluateContentHealth(meta, blocks);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold">Blog Studio &amp; SEO Editor</h2>
          <p className="text-xs text-stone-500">
            {wordCount} words &middot; ~{readMinutes} min read &middot; {blocks.length} blocks &middot; {saveStatus}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={resetNew} className="btn-outline !px-3.5 !py-2 text-xs">
            <FilePlus2 className="h-4 w-4" /> New Post
          </button>
          <button type="button" onClick={() => handleSave('draft')} disabled={saving} className="btn-outline !px-4 !py-2 text-xs">
            <Save className="h-4 w-4" /> Save Draft
          </button>
          <button type="button" onClick={() => handleSave('published')} disabled={saving} className="btn-primary !px-4 !py-2 text-xs">
            <Send className="h-4 w-4" /> Publish Live
          </button>
        </div>
      </div>

      {/* Existing Posts List */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {posts.map((p) => (
          <div
            key={p.id}
            onClick={() => selectPost(p)}
            className={`cursor-pointer rounded-2xl border p-4 transition ${
              meta.id === p.id ? 'border-blue-500 bg-blue-50/40' : 'border-[var(--border)] bg-[var(--card-bg)] hover:border-blue-200'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${p.status === 'published' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                {p.status}
              </span>
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  aria-label="Duplicate post"
                  title="Duplicate into new draft"
                  onClick={(e) => { e.stopPropagation(); duplicatePost(p); }}
                  className="text-stone-400 hover:text-blue-600 p-1"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Delete post"
                  onClick={(e) => { e.stopPropagation(); setDeletePostId(p.id); }}
                  className="text-stone-400 hover:text-rose-600 p-1"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <p className="mt-2 font-bold text-sm line-clamp-1">{p.title}</p>
            <div className="mt-1 flex items-center justify-between text-[11px] text-stone-400">
              <span>{p.readMinutes} min read</span>
              {p.status === 'published' && (
                <Link href={`/blog/${p.slug}`} target="_blank" onClick={(e) => e.stopPropagation()} className="inline-flex items-center gap-1 text-blue-600 hover:underline">
                  View <ExternalLink className="h-3 w-3" />
                </Link>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Metadata Fields */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-5">
        <input
          value={meta.title}
          onChange={(e) => setMeta((m) => ({ ...m, title: e.target.value }))}
          placeholder="Article Title (e.g. How to Beat ATS in 2027)"
          className="input-field md:col-span-2 font-bold text-lg"
        />
        <input
          value={meta.slug}
          onChange={(e) => setMeta((m) => ({ ...m, slug: e.target.value }))}
          placeholder="Custom URL slug (auto-generated if blank)"
          className="input-field text-sm"
        />
        <input
          value={meta.tagsText}
          onChange={(e) => setMeta((m) => ({ ...m, tagsText: e.target.value }))}
          placeholder="Tags (comma-separated: Resume, Careers, 2027)"
          className="input-field text-sm"
        />
        <div className="flex gap-2">
          <input
            value={meta.coverImage}
            onChange={(e) => setMeta((m) => ({ ...m, coverImage: e.target.value }))}
            placeholder="Cover Image URL (https://... or upload)"
            className="input-field text-sm flex-1"
          />
          <label className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-bold text-stone-700 hover:bg-stone-50 cursor-pointer shrink-0">
            <Upload className="h-4 w-4 text-blue-600" /> Upload
            <input type="file" hidden accept="image/*" onChange={handleCoverUpload} />
          </label>
        </div>
        <div className="relative">
          <Video className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
          <input
            value={meta.videoUrl}
            onChange={(e) => setMeta((m) => ({ ...m, videoUrl: e.target.value }))}
            placeholder="Featured Video URL (YouTube, Vimeo, or .mp4)"
            className="input-field !pl-10 text-sm"
          />
        </div>
        <textarea
          value={meta.excerpt}
          onChange={(e) => setMeta((m) => ({ ...m, excerpt: e.target.value }))}
          placeholder="Short summary / excerpt shown on /blog cards..."
          rows={2}
          className="input-field md:col-span-2 text-sm"
        />
      </div>

      {/* Professional Block Editor */}
      <RichBlockEditor
        blocks={blocks}
        onChange={setBlocks}
        title={meta.title}
        coverImage={meta.coverImage}
        saveStatus={saveStatus}
        revisions={revisions}
        onRestoreRevision={(restored) => {
          setBlocks(restored);
          onNotify('Revision restored!');
        }}
        getAuthHeaders={getAuthHeaders}
        onNotify={onNotify}
      />

      {/* Live Content Health Check (Pre-Publish QA) */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-extrabold text-stone-900">Content Health &amp; Publish Readiness</p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleAiAutoFix}
              disabled={aiFixing}
              className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 text-white px-3.5 py-1 text-xs font-bold hover:bg-blue-700 disabled:opacity-60 transition"
            >
              {aiFixing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              {aiFixing ? 'Fixing SEO & Content...' : 'AI Auto-Fix SEO'}
            </button>
            <span
              className={`rounded-full px-3 py-1 text-xs font-extrabold ${
                health.score >= 85
                  ? 'bg-emerald-50 text-emerald-700'
                  : health.score >= 60
                    ? 'bg-blue-50 text-blue-700'
                    : 'bg-amber-50 text-amber-800'
              }`}
            >
              {health.score}/100 Content Health
            </span>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {health.checks.map((c) => (
            <div
              key={c.label}
              className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-xs ${
                c.ok ? 'border-emerald-200 bg-emerald-50/50 text-emerald-800' : 'border-amber-200 bg-amber-50/50 text-amber-900'
              }`}
            >
              {c.ok ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              )}
              <div>
                <p className="font-bold">{c.label}</p>
                {c.hint && <p className="text-[11px] opacity-80">{c.hint}</p>}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Live Google SERP & Social / WhatsApp Link Previews */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-5 space-y-4">
        <div className="flex items-center gap-2 font-bold text-sm">
          <Search className="h-4 w-4 text-blue-600" /> Advanced SEO &amp; Link Previews
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <input
            value={meta.seoTitle}
            onChange={(e) => setMeta((m) => ({ ...m, seoTitle: e.target.value }))}
            placeholder="SEO Meta Title (recommended: 50–60 chars)"
            className="input-field text-sm"
          />
          <input
            value={meta.seoDescription}
            onChange={(e) => setMeta((m) => ({ ...m, seoDescription: e.target.value }))}
            placeholder="SEO Meta Description (recommended: 120–160 chars)"
            className="input-field text-sm"
          />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl border border-stone-200 bg-white p-4 space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400 mb-1">Google Search Preview</p>
            <p className="text-xs text-emerald-700">dreamssync.vercel.app › blog › {meta.slug || 'your-post-slug'}</p>
            <p className="text-lg font-medium text-blue-700 leading-snug">{meta.seoTitle || meta.title || 'Your Article Title | DreamSync'}</p>
            <p className="text-xs text-stone-600 line-clamp-2">{meta.seoDescription || meta.excerpt || 'Your meta description will appear here in Google search results.'}</p>
          </div>
          <div className="rounded-xl border border-stone-200 bg-stone-50 overflow-hidden flex flex-col">
            <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400 px-3 pt-2.5 pb-1.5 flex items-center gap-1">
              <Share2 className="h-3 w-3" /> Social / WhatsApp Link Preview
            </p>
            {meta.coverImage && (meta.coverImage.startsWith('http') || meta.coverImage.startsWith('/') || meta.coverImage.startsWith('data:image/')) && (
              <img src={meta.coverImage} alt="OG preview" className="w-full h-24 object-cover bg-white" />
            )}
            <div className="p-3 bg-white border-t border-stone-100 space-y-0.5 flex-1">
              <p className="text-[10px] uppercase font-bold text-stone-400">dreamssync.vercel.app</p>
              <p className="text-sm font-extrabold text-stone-900 line-clamp-1">{meta.seoTitle || meta.title || 'Your Article Title | DreamSync'}</p>
              <p className="text-xs text-stone-500 line-clamp-2">{meta.seoDescription || meta.excerpt || 'Preview shown when shared on WhatsApp, LinkedIn, or X.'}</p>
            </div>
          </div>
        </div>
      </div>

      {/* In-App Delete Confirmation (no browser confirm!) */}
      <ConfirmDialog
        open={Boolean(deletePostId)}
        title="Delete Blog Post?"
        message="This will permanently delete the article from DreamSync and remove it from /blog and sitemap.xml."
        confirmLabel="Delete Post"
        danger
        onConfirm={confirmDeletePost}
        onCancel={() => setDeletePostId(null)}
      />
    </div>
  );
}
