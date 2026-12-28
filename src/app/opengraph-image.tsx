import { ImageResponse } from 'next/og';
import fs from 'fs';
import path from 'path';

export const runtime = 'nodejs';
export const alt = 'DreamSync — AI Career Guidance, Resume Builder & ATS Checker';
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
          padding: '28px 40px 20px',
        }}
      >
        {/* Top Brand Bar: Official DreamSync Logo + Domain Pill */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
            paddingBottom: '16px',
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
              boxShadow: '0 6px 20px rgba(15, 23, 42, 0.06)',
            }}
          >
            {logoDataUrl ? (
              <img
                src={logoDataUrl}
                alt="DreamSync"
                style={{ height: '42px', width: 'auto', objectFit: 'contain' }}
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
                padding: '8px 18px',
                fontSize: '16px',
                fontWeight: 700,
              }}
            >
              100% Free AI Career Tools
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                background: '#0f172a',
                color: '#ffffff',
                borderRadius: '999px',
                padding: '8px 18px',
                fontSize: '16px',
                fontWeight: 700,
              }}
            >
              dreamssync.vercel.app
            </div>
          </div>
        </div>

        {/* Framed User Showcase Image */}
        <div
          style={{
            display: 'flex',
            flex: 1,
            width: '100%',
            borderRadius: '24px',
            overflow: 'hidden',
            border: '1px solid #cbd5e1',
            background: '#ffffff',
            boxShadow: '0 20px 44px rgba(15, 23, 42, 0.12)',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {previewBgUrl ? (
            <img
              src={previewBgUrl}
              alt="DreamSync AI Career Platform Preview"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: 'center',
              }}
            />
          ) : (
            <span style={{ fontSize: '36px', fontWeight: 800, color: '#0f172a' }}>
              DreamSync — AI Career Guidance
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
            paddingTop: '14px',
            fontSize: '16px',
            color: '#475569',
            fontWeight: 600,
          }}
        >
          <span>Dreams comes together</span>
          <span>AI Roadmap · Resume Builder · ATS Score · Ikigai · Portfolio · Serenity AI</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
