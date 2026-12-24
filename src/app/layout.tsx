import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import Script from 'next/script';
import { ThemeProvider } from '@/components/providers/ThemeProvider';
import { AuthProvider } from '@/components/providers/AuthProvider';
import { AnalyticsProvider } from '@/components/providers/AnalyticsProvider';
import { TrackingScripts } from '@/components/TrackingScripts';
import { ErrorBoundary } from '@/components/error/ErrorBoundary';
import { DialogProvider } from '@/components/ui/dialog';
import './globals.css';

/**
 * Google Analytics 4 Measurement ID
 * This is safe to hardcode - it's a public tracking ID that:
 * - Can only SEND data to your GA account (not read)
 * - Is visible in page source anyway
 * - Is required to be public for client-side tracking
 * @see https://support.google.com/analytics/answer/9539598
 */
const GA_MEASUREMENT_ID = 'G-HKVXQT8XRY';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#6366f1' },
    { media: '(prefers-color-scheme: dark)', color: '#6366f1' },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL('https://dailyhabitos.online'),
  title: {
    default: 'Habitos - Best Free Habit Tracker App 2026 | Build Daily Habits',
    template: '%s | Habitos',
  },
  description: 'Habitos is a free habit tracker with a focus timer and a journal. It counts every day you show up, so one missed day does not erase your progress.',
  keywords: [
    'habit tracker', 'habit tracker app', 'best habit tracker app', 'free habit tracker app',
    'daily habit tracker', 'habit tracker 2026', 'best habit tracker 2026',
    'productivity app',
    'journal app', 'daily journal', 'gratitude journal',
    'focus timer', 'pomodoro timer', 'deep work',
    'habit building', 'self improvement', 'personal development',
    'streak tracker', 'routine tracker', 'daily routine app',
    'habit tracker online', 'habit tracker free', 'best habit app',
    'daily routine tracker',
    'consistency score', 'habit building app', 'new year resolution app',
  ],
  authors: [{ name: 'Kamlesh Choudhary', url: 'https://dailyhabitos.online/about' }],
  creator: 'Habitos',
  publisher: 'Habitos',
  formatDetection: { email: false, address: false, telephone: false },
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Habitos',
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://dailyhabitos.online',
    siteName: 'Habitos',
    title: 'Habitos - Best Free Habit Tracker App 2026',
    description: 'Miss a day. Keep the year. A free habit tracker with a focus timer and a journal.',
    images: [
      {
        url: '/og',
        width: 1200,
        height: 630,
        alt: 'Habitos - Best Habit Tracker App 2026',
        type: 'image/png',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Habitos - Best Free Habit Tracker App 2026',
    description: 'Miss a day. Keep the year. A free habit tracker with a focus timer and a journal.',
    images: ['/og'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  // Google Search Console verification: add your real verification code here once
  // you've verified ownership in GSC. Example:
  // verification: { google: 'abc123yourrealcode' },
  category: 'productivity',
  classification: 'Habit Tracker, Productivity, Self Improvement',
  alternates: {
    canonical: 'https://dailyhabitos.online',
    types: {
      'application/rss+xml': 'https://dailyhabitos.online/feed.xml',
      'application/atom+xml': 'https://dailyhabitos.online/atom.xml',
    },
  },
  other: {
    'apple-mobile-web-app-capable': 'yes',
    'mobile-web-app-capable': 'yes',
    'msapplication-TileImage': '/ms-icon-144x144.png',
    'msapplication-config': '/browserconfig.xml',
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': 'https://dailyhabitos.online/#organization',
      name: 'Habitos',
      url: 'https://dailyhabitos.online',
      logo: 'https://dailyhabitos.online/logo.png',
      email: 'hello@dailyhabitos.online',
      foundingDate: '2026-01-08',
      founder: { '@type': 'Person', name: 'Kamlesh Choudhary' },
    },
    {
      '@type': 'WebSite',
      '@id': 'https://dailyhabitos.online/#website',
      name: 'Habitos',
      url: 'https://dailyhabitos.online',
      publisher: { '@id': 'https://dailyhabitos.online/#organization' },
    },
    {
      '@type': 'WebApplication',
      '@id': 'https://dailyhabitos.online/#webapp',
      name: 'Habitos',
      url: 'https://dailyhabitos.online',
      description: 'A free habit tracker with a focus timer and a journal.',
      applicationCategory: 'LifestyleApplication',
      operatingSystem: 'Any',
      browserRequirements: 'Requires JavaScript.',
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
      featureList: ['Habit tracking', 'Focus timer', 'Journal', 'Streaks and badges', 'Insights'],
      publisher: { '@id': 'https://dailyhabitos.online/#organization' },
    },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={inter.variable}>
      <head>
        {/* Google Analytics - Direct in head for immediate detection */}
        <Script
          src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', '${GA_MEASUREMENT_ID}');
          `}
        </Script>
        
        {/* Favicon */}
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="icon" href="/favicon.ico" sizes="32x32" />
        <link rel="icon" href="/favicon-96x96.png" sizes="96x96" type="image/png" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        
        {/* PWA Meta Tags */}
        <link rel="manifest" href="/manifest.json" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Habitos" />
        <meta name="application-name" content="Habitos" />
        <meta name="msapplication-TileColor" content="#6366f1" />
        
        {/* RSS & Atom Feeds */}
        <link rel="alternate" type="application/rss+xml" title="Habitos Blog RSS Feed" href="/feed.xml" />
        <link rel="alternate" type="application/atom+xml" title="Habitos Blog Atom Feed" href="/atom.xml" />
        
        {/* Preconnect for performance */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://www.googletagmanager.com" />
        <link rel="dns-prefetch" href="https://www.google-analytics.com" />
        
        {/* Structured data */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </head>
      <body className="bg-background text-foreground font-sans" suppressHydrationWarning>
        <ErrorBoundary showDetails={process.env.NODE_ENV === 'development'}>
          <ThemeProvider>
            <AuthProvider>
              <AnalyticsProvider>
                <DialogProvider>
                  {children}
                </DialogProvider>
              </AnalyticsProvider>
            </AuthProvider>
          </ThemeProvider>
        </ErrorBoundary>
        
        {/* Vercel Analytics and Speed Insights were removed with the move to the
            VPS. Both only report when the app runs on Vercel's edge, so off it
            they shipped script tags that collected nothing. Google Analytics
            above and AnalyticsProvider cover this instead. */}

        {/* Dynamic Tracking Scripts from Admin Panel */}
        <TrackingScripts />
      </body>
    </html>
  );
}
