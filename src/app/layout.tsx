import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import AIAssistant from '@/components/AIAssistant';
import CookieConsent from '@/components/CookieConsent';
import { ToastProvider } from '@/components/ui/ToastProvider';
import BottomNavBar from '@/components/ui/bottom-nav-bar';
import NetworkStatusBanner from '@/components/NetworkStatusBanner';
import { AuthProvider } from '@/context/AuthContext';
import SessionWrapper from '@/components/SessionWrapper';
import { LanguageProvider } from '@/context/LanguageContext';
import { getCanonicalOrigin } from '@/lib/auth-utils';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });
const siteUrl = getCanonicalOrigin();

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#2563EB',
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'DreamSync — AI Career Guidance, Resume Builder & ATS Checker',
    template: '%s | DreamSync',
  },
  icons: {
    icon: [
      { url: '/logo/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/logo/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/logo/favicon-48x48.png', sizes: '48x48', type: 'image/png' },
      { url: '/logo/dreamsync-icon-192x192.png', sizes: '192x192', type: 'image/png' },
    ],
    shortcut: '/logo/favicon-32x32.png',
    apple: [
      { url: '/logo/dreamsync-icon-180x180.png', sizes: '180x180', type: 'image/png' },
    ],
  },
  description:
    'AI-powered career guidance, ATS resume builder, career roadmaps, Ikigai discovery, portfolio generation, and wellbeing support for Indian students and youth.',
  keywords: [
    'DreamSync',
    'AI career guidance India',
    'ATS resume checker',
    'resume builder for students',
    'career roadmap',
    'Ikigai career test',
    'portfolio generator',
  ],
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: siteUrl,
    siteName: 'DreamSync',
    title: 'DreamSync — AI Career Guidance, Resume Builder & ATS Checker',
    description:
      'Build your career step by step with AI roadmaps, ATS resume scoring, LinkedIn optimization, portfolio generation, and mental wellbeing support.',
    images: [
      {
        url: '/logo/DreamSync-logo-original.png',
        width: 1200,
        height: 630,
        alt: 'DreamSync — Dreams comes together',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'DreamSync — AI Career Guidance',
    description:
      'AI-powered career guidance, resume building, ATS checks, and custom roadmaps for Indian students.',
    images: ['/logo/DreamSync-logo-original.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-snippet': -1,
      'max-image-preview': 'large',
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'DreamSync',
    url: siteUrl,
    applicationCategory: 'EducationalApplication',
    operatingSystem: 'Web',
    description:
      'AI-powered career guidance, ATS resume builder, career roadmaps, Ikigai discovery, and wellbeing support.',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'INR',
    },
  };

  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://firebasestorage.googleapis.com" />
        <link rel="dns-prefetch" href="https://lh3.googleusercontent.com" />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('theme');if(t==='dark'){document.documentElement.classList.add('dark');}}catch(e){}})();`,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="min-h-screen bg-[var(--background)] flex flex-col font-sans text-[var(--foreground)] antialiased overflow-x-clip" suppressHydrationWarning>
        <SessionWrapper>
          <AuthProvider>
            <LanguageProvider>
              <ToastProvider>
                <NetworkStatusBanner />
                <Navbar />
                <main className="flex-1 max-w-7xl w-full mx-auto p-3 sm:p-6 lg:p-8 mt-24 pb-24 lg:pb-8">
                  {children}
                </main>
                <Footer />
                <AIAssistant />
                <BottomNavBar />
                <CookieConsent />
              </ToastProvider>
            </LanguageProvider>
          </AuthProvider>
        </SessionWrapper>
      </body>
    </html>
  );
}
