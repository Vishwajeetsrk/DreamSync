import { ImageResponse } from 'next/og';
import fs from 'fs';
import path from 'path';

export const runtime = 'nodejs';
export const alt = 'DreamSync — Free AI Career Guide & Resume Builder';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

function loadDataUrl(relativePath: string, mime: string): string | null {
  try {
    const filePath = path.join(process.cwd(), relativePath);
    const buffer = fs.readFileSync(filePath);
    return `data:${mime};base64,${buffer.toString('base64')}`;
  } catch {
    return null;
  }
}

export default async function OpenGraphImage() {
  const logoDataUrl = loadDataUrl('public/logo/DreamSync-logo-original.png', 'image/png');
  const previewBgUrl = loadDataUrl('public/social-preview-bg.jpg', 'image/jpeg');

  return new ImageResponse(
    (
      <div
        style={{
          width: '1200px',
          height: '630px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: 'linear-gradient(180deg, #f8fafc 0%, #eff6ff 100%)',
          fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
          position: 'relative',
          overflow: 'hidden',
          padding: '26px 40px 18px',
        }}
      >
        {/* Top Brand Bar: Official DreamSync Logo (exact 971x257 aspect ratio -> 166x44) + Conversion CTA */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
            paddingBottom: '14px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              background: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '16px',
              padding: '8px 18px',
              boxShadow: '0 6px 18px rgba(15, 23, 42, 0.06)',
            }}
          >
            {logoDataUrl ? (
              <img
                src={logoDataUrl}
                alt="DreamSync"
                width={166}
                height={44}
                style={{ width: '166px', height: '44px' }}
              />
            ) : (
              <span style={{ fontSize: '28px', fontWeight: 800, color: '#0f172a' }}>DreamSync</span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                background: '#dbeafe',
                color: '#1d4ed8',
                borderRadius: '999px',
                padding: '9px 18px',
                fontSize: '16px',
                fontWeight: 700,
              }}
            >
              100% Free for Students
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                background: '#2563eb',
                color: '#ffffff',
                borderRadius: '999px',
                padding: '10px 22px',
                fontSize: '17px',
                fontWeight: 800,
                boxShadow: '0 6px 16px rgba(37, 99, 235, 0.28)',
              }}
            >
              Start Free →
            </div>
          </div>
        </div>

        {/* Framed User Showcase Image — shifted cleanly down to hide duplicate pill */}
        <div
          style={{
            display: 'flex',
            flex: 1,
            width: '100%',
            borderRadius: '22px',
            overflow: 'hidden',
            border: '1px solid #cbd5e1',
            background: '#ffffff',
            boxShadow: '0 18px 40px rgba(15, 23, 42, 0.1)',
            position: 'relative',
          }}
        >
          {previewBgUrl ? (
            <img
              src={previewBgUrl}
              alt="DreamSync AI Career Platform Preview"
              width={1120}
              height={586}
              style={{
                width: '1120px',
                height: '586px',
                position: 'absolute',
                top: '-74px',
                left: '0px',
              }}
            />
          ) : (
            <span style={{ fontSize: '36px', fontWeight: 800, color: '#0f172a' }}>
              DreamSync — Free AI Career Guide
            </span>
          )}
        </div>

        {/* Bottom Caption Strip */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
            paddingTop: '12px',
            fontSize: '16px',
            color: '#475569',
            fontWeight: 600,
          }}
        >
          <span style={{ color: '#0f172a', fontWeight: 700 }}>dreamssync.vercel.app</span>
          <span>AI Roadmap · Resume Builder · ATS Check · Ikigai · Portfolio · Serenity AI</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
