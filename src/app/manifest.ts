import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'DreamSync',
    short_name: 'DreamSync',
    description: 'Dreams comes together — AI-powered career guidance, resume builder, ATS checker, and community for Indian students and youth.',
    start_url: '/',
    display: 'standalone',
    background_color: '#FFFFFF',
    theme_color: '#2563EB',
    icons: [
      {
        src: '/logo/dreamsync-icon-192x192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/logo/dreamsync-icon-512x512.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  };
}
