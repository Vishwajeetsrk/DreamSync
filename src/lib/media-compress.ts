export type ImagePreset = 'avatar' | 'team' | 'portfolio' | 'hd';

export const MAX_IMAGE_INPUT_BYTES = 30 * 1024 * 1024; // 30 MB raw camera/phone image auto-compressed in-browser
export const MAX_PDF_STORAGE_BYTES = 10 * 1024 * 1024; // 10 MB direct to Firebase Storage
export const MAX_PDF_FALLBACK_BYTES = 3 * 1024 * 1024; // 3 MB (~4 MB base64) safe for serverless fallback

interface PresetConfig {
  maxDim: number;
  quality: number;
  maxBytes: number;
}

const PRESETS: Record<ImagePreset, PresetConfig> = {
  avatar: { maxDim: 512, quality: 0.86, maxBytes: 350 * 1024 },
  team: { maxDim: 640, quality: 0.86, maxBytes: 450 * 1024 },
  portfolio: { maxDim: 1024, quality: 0.86, maxBytes: 800 * 1024 },
  hd: { maxDim: 1600, quality: 0.86, maxBytes: 1200 * 1024 },
};

export interface CompressedImageResult {
  dataUrl: string;
  mimeType: 'image/webp' | 'image/jpeg';
  originalBytes: number;
  compressedBytes: number;
  savedPercent: number;
  width: number;
  height: number;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function dataUrlByteSize(dataUrl: string): number {
  const base64 = dataUrl.split(',')[1] || '';
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((base64.length * 3) / 4) - padding);
}

function canEncodeWebP(canvas: HTMLCanvasElement): boolean {
  try {
    return canvas.toDataURL('image/webp', 0.8).startsWith('data:image/webp');
  } catch {
    return false;
  }
}

/**
 * Automatically compresses an image client-side using WebP (with JPEG fallback)
 * while preserving crisp visual quality and aspect ratio.
 */
export async function compressImage(
  file: File,
  preset: ImagePreset = 'hd'
): Promise<CompressedImageResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please select a valid image file (JPG, PNG, WebP).');
  }
  if (file.size > MAX_IMAGE_INPUT_BYTES) {
    throw new Error(`Image is too large (max ${formatBytes(MAX_IMAGE_INPUT_BYTES)}).`);
  }

  const cfg = PRESETS[preset];

  const dataUrlInput = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onerror = () => reject(new Error('Invalid or corrupted image file.'));
    el.onload = () => resolve(el);
    el.src = dataUrlInput;
  });

  const scale = Math.min(1, cfg.maxDim / Math.max(img.width, img.height));
  let width = Math.max(1, Math.round(img.width * scale));
  let height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Image processor unavailable in this browser.');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, width, height);

  const mimeType: 'image/webp' | 'image/jpeg' = canEncodeWebP(canvas) ? 'image/webp' : 'image/jpeg';

  // Step down quality slightly only if still above target byte budget
  let quality = cfg.quality;
  let output = canvas.toDataURL(mimeType, quality);
  let compressedBytes = dataUrlByteSize(output);

  while (compressedBytes > cfg.maxBytes && quality > 0.58) {
    quality = Math.max(0.58, Number((quality - 0.08).toFixed(2)));
    output = canvas.toDataURL(mimeType, quality);
    compressedBytes = dataUrlByteSize(output);
  }

  const savedPercent =
    file.size > 0 ? Math.max(0, Math.round((1 - compressedBytes / file.size) * 100)) : 0;

  return {
    dataUrl: output,
    mimeType,
    originalBytes: file.size,
    compressedBytes,
    savedPercent,
    width,
    height,
  };
}
