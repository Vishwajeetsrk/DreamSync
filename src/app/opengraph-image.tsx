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

  return new ImageResponse(
    (
      <div
        style={{
          width: '1200px',
          height: '630px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #f8fafc 0%, #eff6ff 50%, #dbeafe 100%)',
          fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
          position: 'relative',
          padding: '48px',
        }}
      >
        {/* Top subtle eyebrow pill */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            background: '#ffffff',
            border: '1px solid #cbd5e1',
            color: '#1d4ed8',
            borderRadius: '999px',
            padding: '10px 24px',
            fontSize: '20px',
            fontWeight: 700,
            marginBottom: '32px',
          }}
        >
          100% Free AI Career Platform
        </div>

        {/* Center Safe Zone (stays 100% crisp even when WhatsApp crops to a small square!) */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#ffffff',
            border: '2px solid #e2e8f0',
            borderRadius: '36px',
            padding: '44px 64px',
            boxShadow: '0 24px 56px rgba(15, 23, 42, 0.1)',
          }}
        >
          {logoDataUrl ? (
            <img
              src={logoDataUrl}
              alt="DreamSync"
              width={460}
              height={122}
              style={{ width: '460px', height: '122px' }}
            />
          ) : (
            <span style={{ fontSize: '64px', fontWeight: 900, color: '#0f172a' }}>DreamSync</span>
          )}

          <div
            style={{
              display: 'flex',
              fontSize: '26px',
              fontWeight: 600,
              color: '#334155',
              marginTop: '20px',
              textAlign: 'center',
            }}
          >
            AI Roadmaps · ATS Resumes · Portfolios · Wellbeing
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              background: '#2563eb',
              color: '#ffffff',
              borderRadius: '999px',
              padding: '14px 36px',
              fontSize: '24px',
              fontWeight: 800,
              marginTop: '28px',
            }}
          >
            Start Free →
          </div>
        </div>

        {/* Footer URL */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            fontSize: '20px',
            fontWeight: 700,
            color: '#475569',
            marginTop: '28px',
          }}
        >
          dreamssync.vercel.app
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
