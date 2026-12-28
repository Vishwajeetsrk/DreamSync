/**
 * DreamSync Structured Block Document Model
 * Backward-compatible with existing contentHtml blog posts:
 *   - Editor manipulates typed EditorBlock[] (move, drag-drop, duplicate, undo/redo, AI actions)
 *   - Serializes cleanly to sanitized HTML via blocksToHtml() for storage & exact public rendering
 *   - Imports legacy HTML posts automatically via htmlToBlocks()
 */

export type BlockType =
  | 'paragraph'
  | 'heading'
  | 'bulletList'
  | 'orderedList'
  | 'checklist'
  | 'quote'
  | 'divider'
  | 'image'
  | 'video'
  | 'linkCard'
  | 'button'
  | 'table'
  | 'callout'
  | 'code'
  | 'infographic'
  | 'chart'
  | 'map'
  | 'embed';

export type CalloutVariant = 'info' | 'tip' | 'success' | 'warning' | 'important' | 'danger' | 'note' | 'question';
export type ChartType = 'bar' | 'horizontalBar' | 'pie' | 'donut' | 'line';
export type InfographicTemplate = 'roadmap' | 'process' | 'timeline' | 'stats' | 'comparison' | 'steps';

export interface EditorBlock {
  id: string;
  type: BlockType;
  /** Primary text / HTML (for paragraph, heading, quote, code, callout body) */
  content?: string;
  /** Styling options for text blocks */
  align?: 'left' | 'center' | 'right' | 'justify';
  fontFamily?: string;
  fontSize?: string;
  fontWeight?: string;
  lineHeight?: string;
  textColor?: string;
  bgColor?: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  /** Heading level 1..6 */
  level?: 1 | 2 | 3 | 4 | 5 | 6;
  /** Lists */
  items?: string[];
  listStyle?: 'disc' | 'circle' | 'square' | 'decimal' | 'upper-alpha' | 'lower-alpha' | 'upper-roman' | 'lower-roman';
  listStart?: number;
  checked?: boolean[];
  /** Media (Image / Video) */
  url?: string;
  alt?: string;
  caption?: string;
  width?: number; // percentage 25..100
  radius?: number; // px 0..32
  rotate?: number; // deg 0, 90, 180, 270
  border?: boolean;
  /** Link Card / Button */
  title?: string;
  description?: string;
  buttonText?: string;
  openNewTab?: boolean;
  nofollow?: boolean;
  /** Table */
  rows?: string[][];
  hasHeader?: boolean;
  striped?: boolean;
  /** Callout */
  variant?: CalloutVariant;
  /** Code */
  language?: string;
  showLineNumbers?: boolean;
  wordWrap?: boolean;
  /** Infographic */
  template?: InfographicTemplate;
  cards?: Array<{ title: string; subtitle: string; color?: string }>;
  /** Chart */
  chartType?: ChartType;
  chartData?: Array<{ label: string; value: number; color: string }>;
  showLegend?: boolean;
  /** Map */
  lat?: number;
  lng?: number;
  zoom?: number;
  mapHeight?: number;
  mapLabel?: string;
}

export const BLOCK_COLORS = [
  '#2563eb', '#059669', '#d97706', '#7c3aed', '#db2777', '#0ea5e9', '#ea580c', '#0f172a',
];

export const SAFE_FONTS = [
  { label: 'Default', value: '' },
  { label: 'Inter / Sans', value: 'Inter, system-ui, sans-serif' },
  { label: 'Arial', value: 'Arial, Helvetica, sans-serif' },
  { label: 'Georgia (Serif)', value: 'Georgia, Times New Roman, serif' },
  { label: 'Roboto', value: 'Roboto, Arial, sans-serif' },
  { label: 'Poppins', value: 'Poppins, system-ui, sans-serif' },
  { label: 'Lato', value: 'Lato, Arial, sans-serif' },
  { label: 'Monospace', value: 'ui-monospace, SFMono-Regular, Menlo, monospace' },
];

export const FONT_SIZES = [
  { label: 'XS', value: '12px' },
  { label: 'Small', value: '14px' },
  { label: 'Normal', value: '16px' },
  { label: 'Medium', value: '18px' },
  { label: 'Large', value: '20px' },
  { label: 'XL', value: '24px' },
  { label: 'XXL', value: '30px' },
];

export const CODE_LANGUAGES = [
  'javascript', 'typescript', 'jsx', 'tsx', 'python', 'html', 'css', 'json',
  'sql', 'bash', 'java', 'c', 'cpp', 'csharp', 'php', 'markdown', 'yaml', 'xml',
];

export const CALLOUT_META: Record<CalloutVariant, { label: string; bg: string; border: string; text: string }> = {
  info: { label: 'Information', bg: '#eff6ff', border: '#2563eb', text: '#1e3a8a' },
  tip: { label: 'Tip', bg: '#ecfdf5', border: '#059669', text: '#065f46' },
  success: { label: 'Success', bg: '#f0fdf4', border: '#16a34a', text: '#14532d' },
  warning: { label: 'Warning', bg: '#fffbeb', border: '#d97706', text: '#78350f' },
  important: { label: 'Important', bg: '#f5f3ff', border: '#7c3aed', text: '#4c1d95' },
  danger: { label: 'Danger', bg: '#fef2f2', border: '#dc2626', text: '#7f1d1d' },
  note: { label: 'Note', bg: '#f8fafc', border: '#64748b', text: '#1e293b' },
  question: { label: 'Question', bg: '#ecfeff', border: '#0891b2', text: '#164e63' },
};

export function makeBlockId(): string {
  return `blk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function normalizeUrl(raw: string): string {
  const t = (raw || '').trim();
  if (!t) return '';
  if (t.startsWith('/') && !t.startsWith('//')) return t;
  if (t.startsWith('#') || t.startsWith('mailto:') || t.startsWith('tel:')) return t;
  if (t.startsWith('data:image/')) return t;
  if (/^https?:\/\//i.test(t)) return t;
  if (/^www\./i.test(t) || /^[a-z0-9.-]+\.[a-z]{2,}(\/|$)/i.test(t)) {
    return `https://${t}`;
  }
  return '';
}

export function isSafeUrl(raw: string, allowDataImage = false): boolean {
  const t = (raw || '').trim();
  if (!t) return false;
  if (t.startsWith('/') && !t.startsWith('//')) return true;
  if (t.startsWith('#') || t.startsWith('mailto:') || t.startsWith('tel:')) return true;
  if (allowDataImage && t.startsWith('data:image/')) return true;
  try {
    const u = new URL(t);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getEmbedInfo(raw: string): { type: 'iframe' | 'video'; src: string } | null {
  const t = normalizeUrl(raw);
  if (!t) return null;
  try {
    const u = new URL(t);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
    if (u.hostname.includes('youtube.com')) {
      const id = u.searchParams.get('v') || u.pathname.split('/embed/')[1]?.split('/')[0];
      if (id && /^[a-zA-Z0-9_-]{6,15}$/.test(id)) {
        return { type: 'iframe', src: `https://www.youtube-nocookie.com/embed/${id}` };
      }
    }
    if (u.hostname === 'youtu.be') {
      const id = u.pathname.replace('/', '').split('?')[0];
      if (id && /^[a-zA-Z0-9_-]{6,15}$/.test(id)) {
        return { type: 'iframe', src: `https://www.youtube-nocookie.com/embed/${id}` };
      }
    }
    if (u.hostname.includes('vimeo.com')) {
      const id = u.pathname.split('/').filter(Boolean).pop();
      if (id && /^\d+$/.test(id)) {
        return { type: 'iframe', src: `https://player.vimeo.com/video/${id}` };
      }
    }
    if (u.hostname.includes('google.com') && u.pathname.includes('/maps')) {
      return { type: 'iframe', src: u.toString() };
    }
    if (u.pathname.endsWith('.mp4') || u.pathname.endsWith('.webm')) {
      return { type: 'video', src: u.toString() };
    }
    return null;
  } catch {
    return null;
  }
}

function esc(s: unknown): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function createBlock(type: BlockType): EditorBlock {
  const id = makeBlockId();
  switch (type) {
    case 'paragraph':
      return { id, type, content: '', align: 'left' };
    case 'heading':
      return { id, type, level: 2, content: 'Section Heading', align: 'left' };
    case 'bulletList':
      return { id, type, items: ['First point', 'Second point'], listStyle: 'disc' };
    case 'orderedList':
      return { id, type, items: ['Step one', 'Step two'], listStyle: 'decimal', listStart: 1 };
    case 'checklist':
      return { id, type, items: ['Task one', 'Task two'], checked: [true, false] };
    case 'quote':
      return { id, type, content: 'Write an inspiring quote or key insight...', title: '' };
    case 'divider':
      return { id, type };
    case 'image':
      return { id, type, url: '', alt: '', caption: '', width: 100, radius: 14, align: 'center', rotate: 0, border: false };
    case 'video':
      return { id, type, url: '', caption: '', width: 100 };
    case 'embed':
      return { id, type, url: '', caption: '', width: 100 };
    case 'linkCard':
      return {
        id, type,
        url: 'https://dreamssync.vercel.app/resume-builder',
        title: 'Easy Resume Builder',
        description: 'Build an ATS-friendly resume in minutes with AI suggestions.',
        buttonText: 'Open Tool',
        openNewTab: false,
      };
    case 'button':
      return {
        id, type,
        url: '/ikigai',
        buttonText: 'Explore Ikigai Finder',
        align: 'left',
        bgColor: '#2563eb',
        textColor: '#ffffff',
        openNewTab: false,
      };
    case 'table':
      return {
        id, type,
        hasHeader: true,
        striped: true,
        rows: [
          ['Step', 'Focus', 'Outcome'],
          ['Week 1–2', 'Foundation & Basics', 'Core concepts clear'],
          ['Week 3–4', 'Hands-on Project', 'Live portfolio link'],
        ],
      };
    case 'callout':
      return { id, type, variant: 'tip', title: 'Quick Tip', content: 'Write a highlighted takeaway here.' };
    case 'code':
      return { id, type, language: 'javascript', showLineNumbers: true, wordWrap: true, content: 'console.log("Hello DreamSync!");' };
    case 'infographic':
      return {
        id, type,
        template: 'roadmap',
        title: '4-Step Career Roadmap',
        cards: [
          { title: '1. Discover', subtitle: 'Find clarity with Ikigai', color: '#2563eb' },
          { title: '2. Plan', subtitle: '90-day learning roadmap', color: '#7c3aed' },
          { title: '3. Build', subtitle: 'Resume & ATS check', color: '#059669' },
          { title: '4. Launch', subtitle: 'Portfolio & job search', color: '#d97706' },
        ],
      };
    case 'chart':
      return {
        id, type,
        chartType: 'bar',
        title: 'Top In-Demand Skills (2027)',
        showLegend: true,
        chartData: [
          { label: 'AI Tools', value: 90, color: '#2563eb' },
          { label: 'Python', value: 82, color: '#059669' },
          { label: 'React', value: 76, color: '#7c3aed' },
          { label: 'SQL', value: 70, color: '#d97706' },
        ],
      };
    case 'map':
      return { id, type, lat: 12.9716, lng: 77.5946, zoom: 12, mapHeight: 300, mapLabel: 'Bengaluru, India' };
  }
}

function renderChartSvg(block: EditorBlock): string {
  const data = (block.chartData || []).filter((d) => d && d.label);
  if (data.length === 0) return '';
  const maxVal = Math.max(1, ...data.map((d) => Number(d.value) || 0));
  const total = Math.max(1, data.reduce((s, d) => s + Math.max(0, Number(d.value) || 0), 0));
  const type = block.chartType || 'bar';

  let chartMarkup = '';

  if (type === 'bar') {
    const bars = data.map((d) => {
      const pct = Math.max(4, Math.round((Math.max(0, d.value) / maxVal) * 100));
      return `<div style="flex:1;min-width:44px;display:flex;flex-direction:column;align-items:center;gap:6px;"><span style="font-size:11px;font-weight:700;color:#334155;">${esc(d.value)}</span><div style="width:100%;max-width:56px;height:140px;display:flex;align-items:flex-end;background:#f1f5f9;border-radius:10px;overflow:hidden;"><div style="width:100%;height:${pct}%;background:${esc(d.color || '#2563eb')};border-radius:10px 10px 0 0;"></div></div><span style="font-size:11px;font-weight:600;color:#475569;text-align:center;">${esc(d.label)}</span></div>`;
    }).join('');
    chartMarkup = `<div style="display:flex;align-items:flex-end;gap:12px;overflow-x:auto;padding-top:8px;">${bars}</div>`;
  } else if (type === 'horizontalBar') {
    chartMarkup = data.map((d) => {
      const pct = Math.max(2, Math.round((Math.max(0, d.value) / maxVal) * 100));
      return `<div style="margin-bottom:10px;"><div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;color:#334155;margin-bottom:4px;"><span>${esc(d.label)}</span><span>${esc(d.value)}</span></div><div style="height:12px;background:#f1f5f9;border-radius:999px;overflow:hidden;"><div style="height:100%;width:${pct}%;background:${esc(d.color || '#2563eb')};border-radius:999px;"></div></div></div>`;
    }).join('');
  } else if (type === 'pie' || type === 'donut') {
    let acc = 0;
    const stops = data.map((d) => {
      const start = (acc / total) * 100;
      acc += Math.max(0, Number(d.value) || 0);
      const end = (acc / total) * 100;
      return `${esc(d.color || '#2563eb')} ${start.toFixed(1)}% ${end.toFixed(1)}%`;
    }).join(', ');
    const hole = type === 'donut'
      ? `<div style="position:absolute;inset:24%;border-radius:999px;background:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:14px;color:#0f172a;">${total}</div>`
      : '';
    const legend = data.map((d) => `<div style="display:flex;align-items:center;gap:6px;font-size:12px;color:#334155;"><span style="width:10px;height:10px;border-radius:3px;background:${esc(d.color || '#2563eb')};display:inline-block;"></span><strong>${esc(d.label)}</strong>: ${esc(d.value)} (${Math.round((Math.max(0, d.value) / total) * 100)}%)</div>`).join('');
    chartMarkup = `<div style="display:flex;flex-wrap:wrap;align-items:center;gap:20px;justify-content:center;"><div style="position:relative;width:150px;height:150px;border-radius:999px;background:conic-gradient(${stops});flex-shrink:0;">${hole}</div><div style="display:flex;flex-direction:column;gap:6px;">${legend}</div></div>`;
  } else {
    // SVG Line chart
    const w = 420;
    const h = 150;
    const pad = 20;
    const pts = data.map((d, idx) => {
      const x = pad + (data.length === 1 ? (w - pad * 2) / 2 : (idx / (data.length - 1)) * (w - pad * 2));
      const y = h - pad - (Math.max(0, d.value) / maxVal) * (h - pad * 2);
      return { x, y, d };
    });
    const path = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const circles = pts.map((p) => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.5" fill="${esc(p.d.color || '#2563eb')}" stroke="#fff" stroke-width="2" />`).join('');
    const labels = pts.map((p) => `<text x="${p.x.toFixed(1)}" y="${h - 4}" text-anchor="middle" font-size="10" fill="#475569">${esc(p.d.label)}</text>`).join('');
    chartMarkup = `<svg viewBox="0 0 ${w} ${h}" style="width:100%;max-height:220px;" role="img" aria-label="${esc(block.title || 'Chart')}"><polyline fill="none" stroke="#2563eb" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${path}" />${circles}${labels}</svg>`;
  }

  return `<figure style="background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:18px;margin:20px 0;">${block.title ? `<figcaption style="font-weight:800;font-size:15px;color:#0f172a;margin-bottom:12px;">${esc(block.title)}</figcaption>` : ''}${chartMarkup}</figure>`;
}

/**
 * Serializes structured EditorBlock[] into clean, sanitized, responsive HTML
 * for storage in blog_posts.content_html and exact rendering on public pages.
 */
export function blocksToHtml(blocks: EditorBlock[]): string {
  return blocks
    .map((b) => {
      const styleParts: string[] = [];
      if (b.align) styleParts.push(`text-align:${b.align}`);
      if (b.fontFamily) styleParts.push(`font-family:${b.fontFamily}`);
      if (b.fontSize) styleParts.push(`font-size:${b.fontSize}`);
      if (b.fontWeight) styleParts.push(`font-weight:${b.fontWeight}`);
      else if (b.bold) styleParts.push('font-weight:700');
      if (b.italic) styleParts.push('font-style:italic');
      const decos: string[] = [];
      if (b.underline) decos.push('underline');
      if (b.strikethrough) decos.push('line-through');
      if (decos.length) styleParts.push(`text-decoration:${decos.join(' ')}`);
      if (b.lineHeight) styleParts.push(`line-height:${b.lineHeight}`);
      if (b.textColor) styleParts.push(`color:${b.textColor}`);
      if (b.bgColor && (b.type === 'paragraph' || b.type === 'heading' || b.type === 'quote')) {
        styleParts.push(`background:${b.bgColor};padding:6px 10px;border-radius:8px`);
      }
      const styleAttr = styleParts.length ? ` style="${esc(styleParts.join(';'))}"` : '';

      switch (b.type) {
        case 'paragraph':
          return `<p${styleAttr}>${b.content || ''}</p>`;
        case 'heading': {
          const lvl = Math.min(6, Math.max(1, b.level || 2));
          return `<h${lvl}${styleAttr}>${b.content || ''}</h${lvl}>`;
        }
        case 'bulletList': {
          const items = (b.items || []).map((i) => `<li>${i}</li>`).join('');
          return `<ul style="list-style-type:${esc(b.listStyle || 'disc')};padding-left:24px;margin:12px 0;">${items}</ul>`;
        }
        case 'orderedList': {
          const items = (b.items || []).map((i) => `<li>${i}</li>`).join('');
          const start = b.listStart && b.listStart > 1 ? ` start="${b.listStart}"` : '';
          return `<ol${start} style="list-style-type:${esc(b.listStyle || 'decimal')};padding-left:24px;margin:12px 0;">${items}</ol>`;
        }
        case 'checklist': {
          const items = (b.items || [])
            .map((it, idx) => {
              const done = Boolean(b.checked?.[idx]);
              return `<li style="list-style:none;display:flex;align-items:flex-start;gap:8px;margin:6px 0;"><span style="display:inline-flex;width:18px;height:18px;border-radius:5px;border:1.5px solid ${done ? '#059669' : '#cbd5e1'};background:${done ? '#059669' : '#fff'};color:#fff;font-size:12px;align-items:center;justify-content:center;flex-shrink:0;margin-top:2px;">${done ? '✓' : ''}</span><span style="${done ? 'text-decoration:line-through;color:#64748b;' : ''}">${it}</span></li>`;
            })
            .join('');
          return `<ul style="padding-left:4px;margin:12px 0;">${items}</ul>`;
        }
        case 'quote':
          return `<blockquote style="border-left:4px solid #2563eb;background:#f8fafc;padding:14px 18px;border-radius:0 12px 12px 0;margin:18px 0;font-style:italic;color:#334155;"><p style="margin:0;">${b.content || ''}</p>${b.title ? `<cite style="display:block;margin-top:6px;font-size:12px;font-style:normal;font-weight:700;color:#64748b;">— ${esc(b.title)}</cite>` : ''}</blockquote>`;
        case 'divider':
          return `<hr style="border:0;border-top:1px solid #e2e8f0;margin:24px 0;" />`;
        case 'image': {
          if (!isSafeUrl(b.url || '', true)) return '';
          const w = Math.min(100, Math.max(20, b.width || 100));
          const rad = Math.min(32, Math.max(0, b.radius ?? 14));
          const justify = b.align === 'left' ? 'flex-start' : b.align === 'right' ? 'flex-end' : 'center';
          const border = b.border ? 'border:1px solid #cbd5e1;' : '';
          const rotate = b.rotate ? `transform:rotate(${b.rotate}deg);` : '';
          return `<figure style="margin:20px 0;display:flex;flex-direction:column;align-items:${justify};"><img src="${esc(b.url)}" alt="${esc(b.alt || b.caption || 'Article image')}" loading="lazy" style="width:${w}%;max-width:100%;height:auto;border-radius:${rad}px;${border}${rotate}" />${b.caption ? `<figcaption style="font-size:12px;color:#64748b;margin-top:6px;text-align:center;">${esc(b.caption)}</figcaption>` : ''}</figure>`;
        }
        case 'video':
        case 'embed': {
          const info = getEmbedInfo(b.url || '');
          if (!info) return '';
          if (info.type === 'video') {
            return `<figure style="margin:20px 0;"><video src="${esc(info.src)}" controls style="width:100%;border-radius:14px;"></video>${b.caption ? `<figcaption style="font-size:12px;color:#64748b;margin-top:6px;text-align:center;">${esc(b.caption)}</figcaption>` : ''}</figure>`;
          }
          return `<figure style="margin:20px 0;"><div style="position:relative;padding-bottom:56.25%;height:0;overflow:hidden;border-radius:14px;border:1px solid #e2e8f0;"><iframe src="${esc(info.src)}" title="${esc(b.caption || 'Embedded media')}" allowfullscreen loading="lazy" style="position:absolute;top:0;left:0;width:100%;height:100%;border:0;"></iframe></div>${b.caption ? `<figcaption style="font-size:12px;color:#64748b;margin-top:6px;text-align:center;">${esc(b.caption)}</figcaption>` : ''}</figure>`;
        }
        case 'linkCard': {
          const safeUrl = normalizeUrl(b.url || '');
          if (!safeUrl || !isSafeUrl(safeUrl)) return '';
          const rel = `${b.openNewTab ? 'noopener noreferrer' : ''}${b.nofollow ? ' nofollow' : ''}`.trim();
          let domain = 'dreamssync.vercel.app';
          try {
            if (safeUrl.startsWith('http')) domain = new URL(safeUrl).hostname.replace(/^www\./, '');
          } catch {
            // keep default
          }
          return `<a href="${esc(safeUrl)}"${b.openNewTab ? ' target="_blank"' : ''}${rel ? ` rel="${rel}"` : ''} style="display:block;text-decoration:none;border:1px solid #dbeafe;background:#f8fafc;border-radius:16px;padding:16px 18px;margin:18px 0;color:#0f172a;"><div style="font-size:10px;font-weight:800;color:#2563eb;text-transform:uppercase;letter-spacing:0.08em;">${esc(domain)}</div><div style="font-size:16px;font-weight:800;margin-top:3px;color:#0f172a;">${esc(b.title || safeUrl)}</div>${b.description ? `<div style="font-size:13px;color:#475569;margin-top:4px;line-height:1.5;">${esc(b.description)}</div>` : ''}${b.buttonText ? `<div style="display:inline-block;margin-top:10px;background:#2563eb;color:#fff;font-size:12px;font-weight:700;padding:6px 14px;border-radius:999px;">${esc(b.buttonText)} →</div>` : ''}</a>`;
        }
        case 'button': {
          const safeUrl = normalizeUrl(b.url || '');
          if (!safeUrl || !isSafeUrl(safeUrl)) return '';
          const justify = b.align === 'center' ? 'center' : b.align === 'right' ? 'right' : 'left';
          return `<div style="text-align:${justify};margin:16px 0;"><a href="${esc(safeUrl)}"${b.openNewTab ? ' target="_blank" rel="noopener noreferrer"' : ''} style="display:inline-block;text-decoration:none;background:${esc(b.bgColor || '#2563eb')};color:${esc(b.textColor || '#ffffff')};font-size:14px;font-weight:700;padding:10px 22px;border-radius:999px;">${esc(b.buttonText || 'Learn More')}</a></div>`;
        }
        case 'table': {
          const rows = b.rows || [];
          if (rows.length === 0) return '';
          const headRow = b.hasHeader ? rows[0] : null;
          const bodyRows = b.hasHeader ? rows.slice(1) : rows;
          const thead = headRow
            ? `<thead><tr style="background:#f1f5f9;">${headRow.map((c) => `<th style="border:1px solid #cbd5e1;padding:10px;text-align:left;font-weight:700;color:#0f172a;">${esc(c)}</th>`).join('')}</tr></thead>`
            : '';
          const tbody = bodyRows
            .map((row, ri) => `<tr style="${b.striped && ri % 2 === 1 ? 'background:#f8fafc;' : ''}">${row.map((c) => `<td style="border:1px solid #cbd5e1;padding:10px;color:#334155;">${esc(c)}</td>`).join('')}</tr>`)
            .join('');
          return `<div style="overflow-x:auto;margin:18px 0;border-radius:12px;"><table style="width:100%;border-collapse:collapse;font-size:14px;min-width:320px;">${thead}<tbody>${tbody}</tbody></table></div>`;
        }
        case 'callout': {
          const meta = CALLOUT_META[b.variant || 'info'];
          return `<div style="background:${esc(b.bgColor || meta.bg)};border-left:4px solid ${esc(meta.border)};border-radius:12px;padding:14px 18px;margin:18px 0;color:${esc(b.textColor || meta.text)};">${b.title ? `<strong style="display:block;margin-bottom:4px;font-size:14px;">${esc(b.title)}</strong>` : ''}<div style="font-size:14px;line-height:1.55;">${b.content || ''}</div></div>`;
        }
        case 'code':
          return `<div style="background:#0f172a;color:#e2e8f0;border-radius:14px;overflow:hidden;margin:18px 0;"><div style="background:#1e293b;padding:6px 14px;font-size:11px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:0.06em;">${esc(b.language || 'code')}</div><pre style="margin:0;padding:14px;overflow-x:auto;font-size:13px;line-height:1.5;${b.wordWrap ? 'white-space:pre-wrap;' : 'white-space:pre;'}"><code>${esc(b.content || '')}</code></pre></div>`;
        case 'infographic': {
          const cards = (b.cards || [])
            .map(
              (c) => `<div style="background:#ffffff;padding:14px;border-radius:12px;border:1px solid #e2e8f0;border-top:3px solid ${esc(c.color || '#2563eb')};"><strong style="display:block;font-size:14px;color:#0f172a;">${esc(c.title)}</strong><span style="font-size:12px;color:#475569;display:block;margin-top:4px;">${esc(c.subtitle)}</span></div>`
            )
            .join('');
          return `<div style="background:linear-gradient(135deg,#eff6ff,#eef2ff);border:1px solid #dbeafe;border-radius:18px;padding:20px;margin:22px 0;">${b.title ? `<p style="font-weight:800;font-size:16px;color:#1e3a8a;margin:0 0 12px;">${esc(b.title)}</p>` : ''}<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;">${cards}</div></div>`;
        }
        case 'chart':
          return renderChartSvg(b);
        case 'map': {
          const lat = Number.isFinite(b.lat) ? b.lat! : 12.9716;
          const lng = Number.isFinite(b.lng) ? b.lng! : 77.5946;
          const delta = 0.04;
          const h = Math.min(500, Math.max(200, b.mapHeight || 300));
          const bbox = `${lng - delta}%2C${lat - delta}%2C${lng + delta}%2C${lat + delta}`;
          const src = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat}%2C${lng}`;
          return `<figure style="margin:20px 0;"><div style="border-radius:14px;overflow:hidden;border:1px solid #e2e8f0;"><iframe src="${src}" title="${esc(b.mapLabel || 'Map')}" loading="lazy" style="width:100%;height:${h}px;border:0;"></iframe></div><figcaption style="font-size:11px;color:#64748b;margin-top:6px;">${esc(b.mapLabel || `${lat}, ${lng}`)} · © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors</figcaption></figure>`;
        }
        default:
          return '';
      }
    })
    .filter(Boolean)
    .join('\n');
}

/**
 * Parses legacy contentHtml into structured EditorBlock[] safely on the client.
 * Preserves existing published posts without requiring any DB migration!
 */
export function htmlToBlocks(html: string): EditorBlock[] {
  const clean = (html || '').trim();
  if (!clean) return [createBlock('paragraph')];

  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return [{ id: makeBlockId(), type: 'paragraph', content: clean }];
  }

  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(clean, 'text/html');
    const blocks: EditorBlock[] = [];

    for (const node of Array.from(doc.body.childNodes)) {
      if (node.nodeType === Node.TEXT_NODE) {
        const text = (node.textContent || '').trim();
        if (text) blocks.push({ id: makeBlockId(), type: 'paragraph', content: text });
        continue;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) continue;
      const el = node as HTMLElement;
      const tag = el.tagName.toLowerCase();

      if (/^h[1-6]$/.test(tag)) {
        blocks.push({
          id: makeBlockId(),
          type: 'heading',
          level: Number(tag[1]) as 1 | 2 | 3 | 4 | 5 | 6,
          content: el.innerHTML,
        });
      } else if (tag === 'ul') {
        const items = Array.from(el.querySelectorAll(':scope > li')).map((li) => li.innerHTML);
        if (items.length) blocks.push({ id: makeBlockId(), type: 'bulletList', items, listStyle: 'disc' });
      } else if (tag === 'ol') {
        const items = Array.from(el.querySelectorAll(':scope > li')).map((li) => li.innerHTML);
        if (items.length) blocks.push({ id: makeBlockId(), type: 'orderedList', items, listStyle: 'decimal', listStart: 1 });
      } else if (tag === 'blockquote') {
        blocks.push({ id: makeBlockId(), type: 'quote', content: el.textContent || '' });
      } else if (tag === 'hr') {
        blocks.push({ id: makeBlockId(), type: 'divider' });
      } else if (tag === 'img') {
        blocks.push({
          id: makeBlockId(),
          type: 'image',
          url: el.getAttribute('src') || '',
          alt: el.getAttribute('alt') || '',
          width: 100,
          radius: 14,
          align: 'center',
        });
      } else if (tag === 'pre') {
        blocks.push({
          id: makeBlockId(),
          type: 'code',
          language: 'javascript',
          content: el.textContent || '',
          showLineNumbers: true,
          wordWrap: true,
        });
      } else if (tag === 'table' || el.querySelector('table')) {
        const table = tag === 'table' ? el : el.querySelector('table')!;
        const rows = Array.from(table.querySelectorAll('tr')).map((tr) =>
          Array.from(tr.querySelectorAll('th, td')).map((cell) => (cell.textContent || '').trim())
        );
        if (rows.length) blocks.push({ id: makeBlockId(), type: 'table', rows, hasHeader: Boolean(table.querySelector('thead')), striped: true });
      } else if (tag === 'div' && el.style.borderLeft) {
        blocks.push({
          id: makeBlockId(),
          type: 'callout',
          variant: 'info',
          title: el.querySelector('strong')?.textContent?.replace(/:$/, '') || 'Note',
          content: el.textContent || '',
        });
      } else {
        const inner = el.innerHTML?.trim();
        if (inner) blocks.push({ id: makeBlockId(), type: 'paragraph', content: el.outerHTML.startsWith('<p') ? inner : el.outerHTML });
      }
    }

    return blocks.length > 0 ? blocks : [createBlock('paragraph')];
  } catch {
    return [{ id: makeBlockId(), type: 'paragraph', content: clean }];
  }
}

export interface ContentHealthResult {
  score: number;
  checks: Array<{ label: string; ok: boolean; hint?: string }>;
}

/**
 * Evaluates real publishing readiness across title, SEO metadata, headings,
 * image alt text, URL safety, and word count.
 */
export function evaluateContentHealth(meta: {
  title: string;
  excerpt: string;
  seoTitle: string;
  seoDescription: string;
}, blocks: EditorBlock[]): ContentHealthResult {
  const words = countDocumentWords(blocks);
  const hasTitle = meta.title.trim().length >= 5;
  const hasSeoTitle = (meta.seoTitle || meta.title).trim().length >= 10 && (meta.seoTitle || meta.title).trim().length <= 70;
  const descLen = (meta.seoDescription || meta.excerpt).trim().length;
  const hasMetaDesc = descLen >= 40 && descLen <= 170;
  const hasWords = words >= 100;
  const hasHeading = blocks.some((b) => b.type === 'heading' && (b.content || '').trim().length > 0);
  const images = blocks.filter((b) => b.type === 'image' && b.url);
  const allImagesHaveAlt = images.every((img) => Boolean((img.alt || '').trim()));
  const linkBlocks = blocks.filter((b) => b.type === 'linkCard' || b.type === 'button');
  const allLinksValid = linkBlocks.every((lb) => isSafeUrl(normalizeUrl(lb.url || '')));

  const checks = [
    { label: 'Clear article title', ok: hasTitle, hint: hasTitle ? undefined : 'Use at least 5 characters' },
    { label: 'SEO title length (10–70 chars)', ok: hasSeoTitle, hint: hasSeoTitle ? undefined : 'Keep concise for Google SERP' },
    { label: 'Meta description (40–170 chars)', ok: hasMetaDesc, hint: hasMetaDesc ? undefined : `Currently ${descLen} chars` },
    { label: 'Substantial content (100+ words)', ok: hasWords, hint: hasWords ? undefined : `Currently ${words} words` },
    { label: 'Structured heading (H1–H6)', ok: hasHeading, hint: hasHeading ? undefined : 'Add at least one Heading block' },
    { label: 'Image alt text (a11y & SEO)', ok: allImagesHaveAlt, hint: allImagesHaveAlt ? undefined : 'Add alt text to every image' },
    { label: 'All link URLs valid & safe', ok: allLinksValid, hint: allLinksValid ? undefined : 'Fix invalid link card or button URL' },
  ];

  const passed = checks.filter((c) => c.ok).length;
  const score = Math.round((passed / checks.length) * 100);
  return { score, checks };
}

export function countDocumentWords(blocks: EditorBlock[]): number {
  const text = blocks
    .map((b) => {
      if (b.type === 'table') return (b.rows || []).flat().join(' ');
      if (b.type === 'bulletList' || b.type === 'orderedList' || b.type === 'checklist') return (b.items || []).join(' ');
      if (b.type === 'infographic') return [b.title || '', ...(b.cards || []).map((c) => `${c.title} ${c.subtitle}`)].join(' ');
      return [b.title || '', b.description || '', b.content || '', b.caption || ''].join(' ');
    })
    .join(' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return text ? text.split(' ').length : 0;
}
