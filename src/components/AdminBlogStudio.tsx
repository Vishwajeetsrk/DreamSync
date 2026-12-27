'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Code2,
  Eye,
  FilePlus2,
  Heading2,
  Heading3,
  Highlighter,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Redo2,
  Save,
  Search,
  Send,
  Trash2,
  Underline,
  Undo2,
  Upload,
  Video,
  ExternalLink,
  Share2,
} from 'lucide-react';
import Link from 'next/link';
import { compressImage, formatBytes } from '@/lib/media-compress';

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

interface Props {
  getAuthHeaders: () => Promise<HeadersInit>;
  onNotify: (msg: string) => void;
}

const EMPTY_FORM = {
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
  contentHtml: '<p>Start writing your article here...</p>',
};

export default function AdminBlogStudio({ getAuthHeaders, onNotify }: Props) {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [viewMode, setViewMode] = useState<'split' | 'edit' | 'preview'>('split');
  const [saving, setSaving] = useState(false);
  const editorRef = useRef<HTMLDivElement>(null);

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

  // Keep contentEditable synced when toggling back from preview mode
  useEffect(() => {
    if (viewMode !== 'preview' && editorRef.current && editorRef.current.innerHTML !== form.contentHtml) {
      editorRef.current.innerHTML = form.contentHtml;
    }
  }, [viewMode, form.id]);

  // Sync editor DOM when switching posts
  const selectPost = (post: BlogPost) => {
    setForm({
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
      contentHtml: post.contentHtml,
    });
    if (editorRef.current) {
      editorRef.current.innerHTML = post.contentHtml;
    }
  };

  const resetNew = () => {
    setForm(EMPTY_FORM);
    if (editorRef.current) {
      editorRef.current.innerHTML = EMPTY_FORM.contentHtml;
    }
  };

  const exec = (command: string, value?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, value);
    if (editorRef.current) {
      setForm((f) => ({ ...f, contentHtml: editorRef.current!.innerHTML }));
    }
  };

  const insertImage = () => {
    const url = window.prompt('Paste image URL (https://...):');
    if (url && /^https?:\/\//i.test(url.trim())) {
      exec('insertHTML', `<img src="${url.trim()}" alt="Article image" style="max-width:100%;border-radius:12px;margin:12px 0;" />`);
    }
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const result = await compressImage(file, 'hd');
      setForm((f) => ({ ...f, coverImage: result.dataUrl }));
      onNotify(`Cover image compressed (${formatBytes(result.originalBytes)} → ${formatBytes(result.compressedBytes)})`);
    } catch (err: any) {
      onNotify(err?.message || 'Failed to compress image.');
    }
  };

  const insertLinkCard = () => {
    const url = window.prompt('Paste link URL (https://... or /resume-builder):');
    if (!url) return;
    const trimmed = url.trim();
    if (!/^https?:\/\//i.test(trimmed) && !trimmed.startsWith('/')) {
      onNotify('Enter a valid https:// URL or internal /path.');
      return;
    }
    const label = window.prompt('Link Card Title:', 'Explore this DreamSync resource') || trimmed;
    const safeDesc = window.prompt('Short description (optional):', 'Click to open directly.') || '';
    exec(
      'insertHTML',
      `<a href="${trimmed}" style="display:block;text-decoration:none;border:1px solid #dbeafe;background:#f8fafc;border-radius:14px;padding:14px 16px;margin:16px 0;color:#0f172a;"><div style="font-size:11px;font-weight:700;color:#2563eb;text-transform:uppercase;letter-spacing:0.06em;">Link Preview</div><div style="font-size:15px;font-weight:800;margin-top:2px;">${label}</div>${safeDesc ? `<div style="font-size:13px;color:#475569;margin-top:2px;">${safeDesc}</div>` : ''}<div style="font-size:11px;color:#64748b;margin-top:4px;">${trimmed}</div></a><p></p>`
    );
  };

  const insertLink = () => {
    const url = window.prompt('Paste link URL (https://...):');
    if (url && /^https?:\/\//i.test(url.trim())) {
      exec('createLink', url.trim());
    }
  };

  const insertCodeBlock = () => {
    exec('insertHTML', `<pre style="background:#0f172a;color:#e2e8f0;padding:14px;border-radius:10px;overflow-x:auto;"><code>// Your code here</code></pre><p></p>`);
  };

  const insertTable = () => {
    exec(
      'insertHTML',
      `<div style="overflow-x:auto;margin:16px 0;"><table style="width:100%;border-collapse:collapse;border:1px solid #e7e5e4;font-size:14px;"><thead><tr style="background:#f5f5f4;"><th style="border:1px solid #e7e5e4;padding:10px;text-align:left;">Step</th><th style="border:1px solid #e7e5e4;padding:10px;text-align:left;">Focus</th><th style="border:1px solid #e7e5e4;padding:10px;text-align:left;">Outcome</th></tr></thead><tbody><tr><td style="border:1px solid #e7e5e4;padding:10px;">Week 1–2</td><td style="border:1px solid #e7e5e4;padding:10px;">Core Basics</td><td style="border:1px solid #e7e5e4;padding:10px;">First mini-project</td></tr><tr><td style="border:1px solid #e7e5e4;padding:10px;">Week 3–4</td><td style="border:1px solid #e7e5e4;padding:10px;">Resume &amp; ATS</td><td style="border:1px solid #e7e5e4;padding:10px;">Application ready</td></tr></tbody></table></div><p></p>`
    );
  };

  const insertCallout = () => {
    exec(
      'insertHTML',
      `<div style="background:#eff6ff;border-left:4px solid #2563eb;border-radius:10px;padding:14px 16px;margin:16px 0;"><strong>Key Takeaway:</strong> Write your highlighted tip here.</div><p></p>`
    );
  };

  const insertInfographic = () => {
    exec(
      'insertHTML',
      `<div style="background:linear-gradient(135deg,#eff6ff,#eef2ff);border:1px solid #dbeafe;border-radius:16px;padding:20px;margin:20px 0;"><p style="font-weight:800;font-size:15px;color:#1e3a8a;margin:0 0 12px;">Quick Visual Roadmap</p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px;"><div style="background:#fff;padding:10px;border-radius:12px;border:1px solid #e7e5e4;"><strong>1. Discover</strong><br/><span style="font-size:12px;color:#57534e;">Ikigai Finder</span></div><div style="background:#fff;padding:10px;border-radius:12px;border:1px solid #e7e5e4;"><strong>2. Plan</strong><br/><span style="font-size:12px;color:#57534e;">90-Day Roadmap</span></div><div style="background:#fff;padding:10px;border-radius:12px;border:1px solid #e7e5e4;"><strong>3. Build</strong><br/><span style="font-size:12px;color:#57534e;">Resume &amp; ATS</span></div><div style="background:#fff;padding:10px;border-radius:12px;border:1px solid #e7e5e4;"><strong>4. Launch</strong><br/><span style="font-size:12px;color:#57534e;">Portfolio &amp; Jobs</span></div></div></div><p></p>`
    );
  };

  const handleSave = async (status: 'draft' | 'published') => {
    if (!form.title.trim()) {
      onNotify('Please enter a post title first.');
      return;
    }
    setSaving(true);
    try {
      const headers = await getAuthHeaders();
      const html = editorRef.current ? editorRef.current.innerHTML : form.contentHtml;
      const res = await fetch('/api/blog', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({
          id: form.id || undefined,
          slug: form.slug || undefined,
          title: form.title,
          excerpt: form.excerpt,
          coverImage: form.coverImage,
          videoUrl: form.videoUrl,
          tags: form.tagsText.split(',').map((t) => t.trim()).filter(Boolean),
          seoTitle: form.seoTitle || form.title,
          seoDescription: form.seoDescription || form.excerpt,
          contentHtml: html,
          status,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.details || data.error || 'Failed to save post.');
        return;
      }
      setForm((f) => ({ ...f, id: data.post.id, slug: data.post.slug, status: data.post.status }));
      onNotify(status === 'published' ? 'Post published live!' : 'Draft saved.');
      loadPosts();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this blog post permanently?')) return;
    const headers = await getAuthHeaders();
    const res = await fetch(`/api/blog?id=${encodeURIComponent(id)}`, { method: 'DELETE', headers });
    if (res.ok) {
      onNotify('Post deleted.');
      if (form.id === id) resetNew();
      loadPosts();
    }
  };

  const plainText = form.contentHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const isDefaultPlaceholder = plainText === 'Start writing your article here...';
  const wordCount = !plainText || isDefaultPlaceholder ? 0 : plainText.split(' ').length;
  const readMinutes = Math.max(1, Math.ceil(wordCount / 200));

  const toolbarButtons = [
    { label: 'Undo', icon: Undo2, action: () => exec('undo') },
    { label: 'Redo', icon: Redo2, action: () => exec('redo') },
    { label: 'Bold', icon: Bold, action: () => exec('bold') },
    { label: 'Italic', icon: Italic, action: () => exec('italic') },
    { label: 'Underline', icon: Underline, action: () => exec('underline') },
    { label: 'Highlight', icon: Highlighter, action: () => exec('hiliteColor', '#fef08a') },
    { label: 'Align Left', icon: AlignLeft, action: () => exec('justifyLeft') },
    { label: 'Align Center', icon: AlignCenter, action: () => exec('justifyCenter') },
    { label: 'Align Right', icon: AlignRight, action: () => exec('justifyRight') },
    { label: 'Heading 2', icon: Heading2, action: () => exec('formatBlock', 'H2') },
    { label: 'Heading 3', icon: Heading3, action: () => exec('formatBlock', 'H3') },
    { label: 'Bullet List', icon: List, action: () => exec('insertUnorderedList') },
    { label: 'Numbered List', icon: ListOrdered, action: () => exec('insertOrderedList') },
    { label: 'Quote', icon: Quote, action: () => exec('formatBlock', 'BLOCKQUOTE') },
    { label: 'Code Block', icon: Code2, action: insertCodeBlock },
    { label: 'Link', icon: Link2, action: insertLink },
    { label: 'Image', icon: ImageIcon, action: insertImage },
  ];

  const blockInserters = [
    { label: '+ Table', action: insertTable },
    { label: '+ Callout', action: insertCallout },
    { label: '+ Infographic', action: insertInfographic },
    { label: '+ Link Card', action: insertLinkCard },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold">Blog Studio &amp; SEO Editor</h2>
          <p className="text-xs text-stone-500">
            {wordCount} words &middot; ~{readMinutes} min read &middot; Live Google SERP preview
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={resetNew} className="btn-outline !px-3.5 !py-2 text-xs">
            <FilePlus2 className="h-4 w-4" /> New Post
          </button>
          <button onClick={() => handleSave('draft')} disabled={saving} className="btn-outline !px-4 !py-2 text-xs">
            <Save className="h-4 w-4" /> Save Draft
          </button>
          <button onClick={() => handleSave('published')} disabled={saving} className="btn-primary !px-4 !py-2 text-xs">
            <Send className="h-4 w-4" /> Publish Live
          </button>
        </div>
      </div>

      {/* Existing posts selector */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {posts.map((p) => (
          <div
            key={p.id}
            onClick={() => selectPost(p)}
            className={`cursor-pointer rounded-2xl border p-4 space-y-2 transition hover:border-blue-300 ${
              form.id === p.id ? 'border-blue-500 bg-blue-50/40' : 'border-[var(--border)] bg-[var(--card-bg)]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                p.status === 'published' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
              }`}>{p.status}</span>
              <button
                type="button"
                aria-label={`Delete ${p.title}`}
                onClick={(e) => {
                  e.stopPropagation();
                  handleDelete(p.id);
                }}
                className="text-stone-400 hover:text-rose-600 p-1"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="font-bold text-sm line-clamp-1">{p.title}</p>
            <div className="flex items-center justify-between text-[11px] text-stone-500">
              <span>{p.readMinutes} min</span>
              {p.status === 'published' && (
                <Link href={`/blog/${p.slug}`} target="_blank" onClick={(e) => e.stopPropagation()} className="inline-flex items-center gap-1 text-blue-600 hover:underline">
                  View <ExternalLink className="h-3 w-3" />
                </Link>
              )}
            </div>
          </div>
        ))}
        {posts.length === 0 && (
          <div className="rounded-2xl border border-dashed border-stone-300 p-4 text-xs text-stone-500 sm:col-span-2 lg:col-span-4">
            No blog posts yet. Start writing below and click &ldquo;Publish Live&rdquo; — it will automatically appear at <code className="bg-stone-100 px-1 rounded">/blog</code> and in <code className="bg-stone-100 px-1 rounded">/sitemap.xml</code>.
          </div>
        )}
      </div>

      {/* Metadata fields */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-5">
        <input
          value={form.title}
          onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
          placeholder="Article Title (e.g. How to Beat ATS in 2027)"
          className="input-field md:col-span-2 font-bold text-lg"
        />
        <input
          value={form.slug}
          onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
          placeholder="Custom URL slug (auto-generated if blank)"
          className="input-field text-sm"
        />
        <input
          value={form.tagsText}
          onChange={(e) => setForm((f) => ({ ...f, tagsText: e.target.value }))}
          placeholder="Tags (comma-separated: Resume, Careers, AI)"
          className="input-field text-sm"
        />
        <div className="flex gap-2">
          <input
            value={form.coverImage}
            onChange={(e) => setForm((f) => ({ ...f, coverImage: e.target.value }))}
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
            value={form.videoUrl}
            onChange={(e) => setForm((f) => ({ ...f, videoUrl: e.target.value }))}
            placeholder="Video Embed URL (YouTube, Vimeo, or .mp4)"
            className="input-field !pl-10 text-sm"
          />
        </div>
        <textarea
          value={form.excerpt}
          onChange={(e) => setForm((f) => ({ ...f, excerpt: e.target.value }))}
          placeholder="Short summary / excerpt shown on /blog cards..."
          rows={2}
          className="input-field md:col-span-2 text-sm"
        />
      </div>

      {/* View Mode Switcher + Rich Toolbar */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-stone-50 px-3 py-2">
          <div className="flex flex-wrap items-center gap-1">
            {toolbarButtons.map((btn) => {
              const Icon = btn.icon;
              return (
                <button
                  key={btn.label}
                  type="button"
                  title={btn.label}
                  aria-label={btn.label}
                  onClick={btn.action}
                  className="rounded-lg p-2 text-stone-600 hover:bg-white hover:text-blue-600 transition min-w-[36px] min-h-[36px] flex items-center justify-center"
                >
                  <Icon className="h-4 w-4" />
                </button>
              );
            })}
            <span className="mx-1 h-5 w-px bg-stone-200" />
            {blockInserters.map((b) => (
              <button
                key={b.label}
                type="button"
                onClick={b.action}
                className="rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-bold text-stone-700 hover:border-blue-300 hover:text-blue-600 transition"
              >
                {b.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1 rounded-xl border border-stone-200 bg-white p-1 text-xs font-bold">
            {(['edit', 'split', 'preview'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setViewMode(m)}
                className={`rounded-lg px-2.5 py-1 capitalize transition ${
                  viewMode === m ? 'bg-blue-600 text-white' : 'text-stone-500 hover:text-stone-900'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className={`grid ${viewMode === 'split' ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'} divide-y lg:divide-y-0 lg:divide-x divide-[var(--border)]`}>
          {viewMode !== 'preview' && (
            <div
              ref={editorRef}
              contentEditable
              suppressContentEditableWarning
              onInput={(e) => {
                const html = e.currentTarget ? e.currentTarget.innerHTML : '';
                setForm((f) => ({ ...f, contentHtml: html }));
              }}
              className="min-h-[320px] p-5 outline-none text-sm leading-relaxed space-y-3"
              aria-label="Blog article rich text editor"
            />
          )}
          {viewMode !== 'edit' && (
            <div className="min-h-[320px] p-5 bg-stone-50/40 space-y-4">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-stone-400">
                <Eye className="h-3.5 w-3.5" /> Live Preview
              </div>
              {form.coverImage && (form.coverImage.startsWith('http') || form.coverImage.startsWith('/') || form.coverImage.startsWith('data:image/')) && (
                <img src={form.coverImage} alt="Preview cover" className="w-full max-h-56 object-cover rounded-xl" />
              )}
              <h3 className="text-2xl font-extrabold">{form.title || 'Untitled Article'}</h3>
              <div
                className="text-sm text-stone-700 leading-relaxed space-y-3 [&_h2]:text-xl [&_h2]:font-bold [&_h3]:text-lg [&_h3]:font-bold [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_blockquote]:border-l-4 [&_blockquote]:border-blue-500 [&_blockquote]:pl-4 [&_blockquote]:italic"
                dangerouslySetInnerHTML={{ __html: form.contentHtml }}
              />
            </div>
          )}
        </div>
      </div>

      {/* Live Google SERP SEO Preview */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-5 space-y-4">
        <div className="flex items-center gap-2 font-bold text-sm">
          <Search className="h-4 w-4 text-blue-600" /> Advanced SEO &amp; Google SERP Preview
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <input
            value={form.seoTitle}
            onChange={(e) => setForm((f) => ({ ...f, seoTitle: e.target.value }))}
            placeholder="SEO Meta Title (recommended: 50–60 chars)"
            className="input-field text-sm"
          />
          <input
            value={form.seoDescription}
            onChange={(e) => setForm((f) => ({ ...f, seoDescription: e.target.value }))}
            placeholder="SEO Meta Description (recommended: 120–160 chars)"
            className="input-field text-sm"
          />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl border border-stone-200 bg-white p-4 space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400 mb-1">Google Search Preview</p>
            <p className="text-xs text-emerald-700">dreamssync.vercel.app › blog › {form.slug || 'your-post-slug'}</p>
            <p className="text-lg font-medium text-blue-700 leading-snug">{form.seoTitle || form.title || 'Your Article Title | DreamSync'}</p>
            <p className="text-xs text-stone-600 line-clamp-2">{form.seoDescription || form.excerpt || 'Your meta description will appear here in Google search results.'}</p>
          </div>
          <div className="rounded-xl border border-stone-200 bg-stone-50 overflow-hidden flex flex-col">
            <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400 px-3 pt-2.5 pb-1.5 flex items-center gap-1">
              <Share2 className="h-3 w-3" /> Social / WhatsApp Link Preview
            </p>
            {form.coverImage && (form.coverImage.startsWith('http') || form.coverImage.startsWith('/') || form.coverImage.startsWith('data:image/')) && (
              <img src={form.coverImage} alt="OG preview" className="w-full h-24 object-cover bg-white" />
            )}
            <div className="p-3 bg-white border-t border-stone-100 space-y-0.5 flex-1">
              <p className="text-[10px] uppercase font-bold text-stone-400">dreamssync.vercel.app</p>
              <p className="text-sm font-extrabold text-stone-900 line-clamp-1">{form.seoTitle || form.title || 'Your Article Title | DreamSync'}</p>
              <p className="text-xs text-stone-500 line-clamp-2">{form.seoDescription || form.excerpt || 'Preview shown when shared on WhatsApp, LinkedIn, or X.'}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
