import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { ThemeProvider } from '@/components/providers/ThemeProvider';
import { AuthProvider } from '@/components/providers/AuthProvider';
import { TrackingScripts } from '@/components/TrackingScripts';
import './globals.css';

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
  description: 'Habitos is the best free habit tracker app for 2026. Build daily habits, track goals, journal your thoughts, and stay focused with our all-in-one productivity app. No streak anxiety, just results.',
  keywords: [
    'habit tracker', 'habit tracker app', 'best habit tracker app', 'free habit tracker app',
    'daily habit tracker', 'habit tracker 2026', 'best habit tracker 2026',
    'goal tracker', 'goal setting app', 'productivity app',
    'journal app', 'daily journal', 'gratitude journal',
    'focus timer', 'pomodoro timer', 'deep work',
    'habit building', 'self improvement', 'personal development',
    'streak tracker', 'routine tracker', 'daily routine app',
  ],
  authors: [{ name: 'Habitos Team', url: 'https://dailyhabitos.online' }],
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
    description: 'Build habits that stick. Track goals, journal daily, and stay focused with the best free habit tracker app of 2026.',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Habitos - Best Habit Tracker App 2026',
        type: 'image/png',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@habitosapp',
    creator: '@habitosapp',
    title: 'Habitos - Best Free Habit Tracker App 2026',
    description: 'Build habits that stick. No streak anxiety, just results. Try free today!',
    images: ['/twitter-card.png'],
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
  verification: {
    google: 'your-google-verification-code',
  },
  category: 'productivity',
  classification: 'Habit Tracker, Productivity, Self Improvement',
  other: {
    'apple-mobile-web-app-capable': 'yes',
    'mobile-web-app-capable': 'yes',
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Habitos',
  url: 'https://dailyhabitos.online',
  description: 'Best free habit tracker app for 2026. Build daily habits, track goals, journal, and stay focused.',
  applicationCategory: 'LifestyleApplication',
  operatingSystem: 'Web, iOS, Android',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
  },
  aggregateRating: {
    '@type': 'AggregateRating',
    ratingValue: '4.9',
    ratingCount: '12847',
    bestRating: '5',
    worstRating: '1',
  },
  featureList: [
    'Daily Habit Tracking',
    'Goal Setting & Tracking',
    'Focus Timer / Pomodoro',
    'Daily Journal',
    'Analytics & Insights',
    'Gamification with XP & Levels',
    'Cross-platform Sync',
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={inter.variable}>
      <head>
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
        
        {/* Structured Data */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        
        {/* Google Funding Choices */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              window.googlefc = window.googlefc || {};
              googlefc.callbackQueue = googlefc.callbackQueue || [];
              googlefc.controlledMessagingFunction = function(message) {
                message.proceed(true);
              };
            `,
          }}
        />
      </head>
      <body className="bg-background text-foreground font-sans" suppressHydrationWarning>
        <ThemeProvider>
          <AuthProvider>{children}</AuthProvider>
        </ThemeProvider>
        
        {/* Vercel Analytics & Speed Insights */}
        <Analytics />
        <SpeedInsights />
        
        {/* Dynamic Tracking Scripts from Admin Panel */}
        <TrackingScripts />
      </body>
    </html>
  );
}
