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

function loadLogoDataUrl(): string | null {
  try {
    const filePath = path.join(process.cwd(), 'public', 'logo', 'DreamSync-logo-original.png');
    const buffer = fs.readFileSync(filePath);
    return `data:image/png;base64,${buffer.toString('base64')}`;
  } catch {
    return null;
  }
}

export default async function OpenGraphImage() {
  const logoDataUrl = loadLogoDataUrl();

  return new ImageResponse(
    (
      <div
        style={{
          width: '1200px',
          height: '630px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '56px 64px',
          background: 'linear-gradient(135deg, #0b1120 0%, #102a5c 52%, #1d4ed8 100%)',
          fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
          color: '#ffffff',
          position: 'relative',
        }}
      >
        {/* Soft decorative radial glow */}
        <div
          style={{
            position: 'absolute',
            top: '-120px',
            right: '-80px',
            width: '460px',
            height: '460px',
            borderRadius: '999px',
            background: 'radial-gradient(circle, rgba(16,185,129,0.28) 0%, rgba(16,185,129,0) 70%)',
            display: 'flex',
          }}
        />

        {/* Top Row: Official DreamSync Logo on clean white pill + badge */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', zIndex: 1 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              background: '#ffffff',
              borderRadius: '20px',
              padding: '12px 24px',
              boxShadow: '0 12px 32px rgba(0,0,0,0.22)',
            }}
          >
            {logoDataUrl ? (
              <img
                src={logoDataUrl}
                alt="DreamSync"
                style={{ height: '54px', width: 'auto', objectFit: 'contain' }}
              />
            ) : (
              <span style={{ fontSize: '34px', fontWeight: 800, color: '#0f172a' }}>DreamSync</span>
            )}
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              background: 'rgba(16,185,129,0.2)',
              border: '1px solid rgba(52,211,153,0.45)',
              color: '#a7f3d0',
              borderRadius: '999px',
              padding: '10px 22px',
              fontSize: '20px',
              fontWeight: 700,
              letterSpacing: '0.02em',
            }}
          >
            100% Free for Students &amp; Youth
          </div>
        </div>

        {/* Center Headline */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px', maxWidth: '940px', zIndex: 1 }}>
          <div
            style={{
              fontSize: '60px',
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: '-0.025em',
              color: '#ffffff',
            }}
          >
            Your AI Career Sanctuary.
          </div>
          <div
            style={{
              fontSize: '26px',
              fontWeight: 500,
              lineHeight: 1.38,
              color: '#dbeafe',
            }}
          >
            Build ATS-ready resumes, 90-day AI career roadmaps, web portfolios, and get private wellbeing support — all in one calm place.
          </div>

          {/* Feature Pills */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginTop: '8px' }}>
            {['AI Career Roadmap', 'Resume Builder', 'ATS Score Check', 'Ikigai Finder', 'Auto Portfolio', 'Serenity AI'].map(
              (item) => (
                <div
                  key={item}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    background: 'rgba(255,255,255,0.12)',
                    border: '1px solid rgba(255,255,255,0.22)',
                    borderRadius: '999px',
                    padding: '9px 18px',
                    fontSize: '18px',
                    fontWeight: 600,
                    color: '#f8fafc',
                  }}
                >
                  {item}
                </div>
              )
            )}
          </div>
        </div>

        {/* Bottom Footer Row */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid rgba(255,255,255,0.18)',
            paddingTop: '20px',
            fontSize: '20px',
            color: '#bfdbfe',
            fontWeight: 600,
            zIndex: 1,
          }}
        >
          <span>Dreams comes together</span>
          <span style={{ color: '#ffffff', fontWeight: 700 }}>dreamssync.vercel.app</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
