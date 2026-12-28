import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export interface GifItem {
  id: string;
  title: string;
  url: string;
  previewUrl: string;
}

/**
 * Proxies live GIF search via GIPHY_API_KEY or TENOR_API_KEY when configured.
 * Returns { configured: false, gifs: [] } honestly if no API key is set (zero fake results).
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get('q') || '').trim().slice(0, 80);

  const giphyKey = process.env.GIPHY_API_KEY;
  if (giphyKey) {
    try {
      const endpoint = q
        ? `https://api.giphy.com/v1/gifs/search?api_key=${encodeURIComponent(giphyKey)}&q=${encodeURIComponent(q)}&limit=18&rating=pg`
        : `https://api.giphy.com/v1/gifs/trending?api_key=${encodeURIComponent(giphyKey)}&limit=18&rating=pg`;
      const res = await fetch(endpoint, { next: { revalidate: 300 }, signal: AbortSignal.timeout(5000) });
      if (!res.ok) return NextResponse.json({ configured: true, provider: 'giphy', gifs: [] });
      const data = await res.json();
      const gifs: GifItem[] = (data.data || [])
        .map((g: any) => ({
          id: String(g.id),
          title: String(g.title || 'GIF'),
          url: g.images?.downsized_medium?.url || g.images?.original?.url || '',
          previewUrl: g.images?.fixed_width_small?.url || g.images?.fixed_width?.url || '',
        }))
        .filter((g: GifItem) => g.url.startsWith('https://'));
      return NextResponse.json({ configured: true, provider: 'giphy', gifs });
    } catch {
      return NextResponse.json({ configured: true, provider: 'giphy', gifs: [] });
    }
  }

  const tenorKey = process.env.TENOR_API_KEY;
  if (tenorKey) {
    try {
      const endpoint = q
        ? `https://tenor.googleapis.com/v2/search?key=${encodeURIComponent(tenorKey)}&q=${encodeURIComponent(q)}&limit=18&contentfilter=medium`
        : `https://tenor.googleapis.com/v2/featured?key=${encodeURIComponent(tenorKey)}&limit=18&contentfilter=medium`;
      const res = await fetch(endpoint, { next: { revalidate: 300 }, signal: AbortSignal.timeout(5000) });
      if (!res.ok) return NextResponse.json({ configured: true, provider: 'tenor', gifs: [] });
      const data = await res.json();
      const gifs: GifItem[] = (data.results || [])
        .map((g: any) => ({
          id: String(g.id),
          title: String(g.content_description || 'GIF'),
          url: g.media_formats?.gif?.url || g.media_formats?.tinygif?.url || '',
          previewUrl: g.media_formats?.tinygif?.url || g.media_formats?.gif?.url || '',
        }))
        .filter((g: GifItem) => g.url.startsWith('https://'));
      return NextResponse.json({ configured: true, provider: 'tenor', gifs });
    } catch {
      return NextResponse.json({ configured: true, provider: 'tenor', gifs: [] });
    }
  }

  return NextResponse.json({
    configured: false,
    provider: null,
    gifs: [],
    message: 'Set GIPHY_API_KEY or TENOR_API_KEY in Vercel to enable live GIF search, or paste any Giphy/Tenor GIF URL.',
  });
}
