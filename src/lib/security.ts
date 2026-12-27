/**
 * DreamSync Security Utilities
 * - HTML escaping to prevent XSS in generated HTML portfolios
 * - Safe URL validation (blocks javascript:, data:, vbscript:)
 * - File magic bytes validation for PDF and DOCX uploads
 */

export function escapeHtml(input: unknown): string {
  const str = String(input ?? '');
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeUrl(raw: unknown, allowedProtocols: string[] = ['http:', 'https:', 'mailto:']): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed === '#') return '';
  // Allow relative paths
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return escapeHtml(trimmed);
  }
  try {
    const parsed = new URL(trimmed);
    if (!allowedProtocols.includes(parsed.protocol)) {
      return '';
    }
    return escapeHtml(parsed.toString());
  } catch {
    return '';
  }
}

export function verifyPdfMagicBytes(buffer: Buffer): boolean {
  if (buffer.length < 5) return false;
  // PDF files start with %PDF-
  return (
    buffer[0] === 0x25 && // %
    buffer[1] === 0x50 && // P
    buffer[2] === 0x44 && // D
    buffer[3] === 0x46 && // F
    buffer[4] === 0x2d    // -
  );
}

export function verifyDocxMagicBytes(buffer: Buffer): boolean {
  if (buffer.length < 4) return false;
  // DOCX files are ZIP archives starting with PK\x03\x04
  return (
    buffer[0] === 0x50 && // P
    buffer[1] === 0x4b && // K
    buffer[2] === 0x03 &&
    buffer[3] === 0x04
  );
}

export function verifyDocMagicBytes(buffer: Buffer): boolean {
  if (buffer.length < 4) return false;
  // Legacy .doc OLE compound file header: D0 CF 11 E0
  return (
    buffer[0] === 0xd0 &&
    buffer[1] === 0xcf &&
    buffer[2] === 0x11 &&
    buffer[3] === 0xe0
  );
}

export function sanitizePromptInput(input: string, maxLength: number = 6000): string {
  return input
    .replace(/\u0000/g, '')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .trim()
    .slice(0, maxLength);
}
