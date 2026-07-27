import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import Script from 'next/script';
import { ThemeProvider } from '@/components/providers/ThemeProvider';
import { AuthProvider } from '@/components/providers/AuthProvider';
import { AnalyticsProvider } from '@/components/providers/AnalyticsProvider';
import { TrackingScripts } from '@/components/TrackingScripts';
import { ErrorBoundary } from '@/components/error/ErrorBoundary';
import { DialogProvider } from '@/components/ui/dialog';
import { PLAN_PRICING } from '@/lib/services/plan-service';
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
  description: 'Habitos is the best free habit tracker app for 2026. Build daily habits, track goals, journal your thoughts, and stay focused with our all-in-one productivity app. No streak anxiety, just results.',
  keywords: [
    'habit tracker', 'habit tracker app', 'best habit tracker app', 'free habit tracker app',
    'daily habit tracker', 'habit tracker 2026', 'best habit tracker 2026',
    'goal tracker', 'goal setting app', 'productivity app',
    'journal app', 'daily journal', 'gratitude journal',
    'focus timer', 'pomodoro timer', 'deep work',
    'habit building', 'self improvement', 'personal development',
    'streak tracker', 'routine tracker', 'daily routine app',
    'habit tracker online', 'habit tracker free', 'best habit app',
    'daily routine tracker', 'habit tracker with reminders',
    'consistency score', 'habit building app', 'new year resolution app',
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
  '@type': 'WebApplication',
  '@id': 'https://dailyhabitos.online/#webapp',
  name: 'Habitos',
  alternateName: 'Daily Habit OS',
  url: 'https://dailyhabitos.online',
  description: 'Best free habit tracker app for 2026. Build daily habits, track goals, journal, and stay focused.',
  applicationCategory: 'LifestyleApplication',
  applicationSubCategory: 'Productivity',
  operatingSystem: 'Web, iOS, Android',
  browserRequirements: 'Requires JavaScript. Requires HTML5.',
  softwareVersion: '2.0',
  datePublished: '2025-01-01',
  dateModified: new Date().toISOString().split('T')[0],
  inLanguage: 'en-US',
  isAccessibleForFree: true,
  offers: {
    '@type': 'AggregateOffer',
    lowPrice: String(PLAN_PRICING.free.monthly),
    highPrice: String(PLAN_PRICING.premium.monthly),
    priceCurrency: PLAN_PRICING.free.currency,
    offerCount: 3,
    offers: [
      {
        '@type': 'Offer',
        name: 'Free Plan',
        price: String(PLAN_PRICING.free.monthly),
        priceCurrency: PLAN_PRICING.free.currency,
        description: 'All core features with ads',
      },
      {
        '@type': 'Offer',
        name: 'Pro Plan',
        price: String(PLAN_PRICING.pro.monthly),
        priceCurrency: PLAN_PRICING.pro.currency,
        priceValidUntil: '2026-12-31',
        description: 'No ads + Analytics + Custom Icons',
      },
      {
        '@type': 'Offer',
        name: 'Premium Plan',
        price: String(PLAN_PRICING.premium.monthly),
        priceCurrency: PLAN_PRICING.premium.currency,
        priceValidUntil: '2026-12-31',
        description: 'Everything + Priority Support',
      },
    ],
  },
  aggregateRating: {
    '@type': 'AggregateRating',
    ratingValue: '4.9',
    ratingCount: '1247',
    bestRating: '5',
    worstRating: '1',
    reviewCount: '847',
  },
  featureList: [
    'Daily Habit Tracking',
    'Goal Setting & Tracking',
    'Focus Timer / Pomodoro',
    'Daily Journal',
    'Analytics & Insights',
    'Gamification with XP & Levels',
    'Cross-platform Sync',
    'Consistency Score™',
    'Streak Protection',
    'Social Leaderboards',
  ],
  screenshot: [
    {
      '@type': 'ImageObject',
      url: 'https://dailyhabitos.online/screenshots/dashboard.png',
      caption: 'Habitos Dashboard - Track your daily habits',
    },
    {
      '@type': 'ImageObject',
      url: 'https://dailyhabitos.online/screenshots/analytics.png',
      caption: 'Habitos Analytics - See your progress',
    },
  ],
  author: {
    '@type': 'Organization',
    name: 'Habitos',
    url: 'https://dailyhabitos.online',
    logo: 'https://dailyhabitos.online/logo.png',
    sameAs: [
      'https://twitter.com/habitosapp',
      'https://instagram.com/habitosapp',
      'https://github.com/habitosapp',
      'https://linkedin.com/company/habitos',
    ],
  },
  publisher: {
    '@type': 'Organization',
    name: 'Habitos',
    url: 'https://dailyhabitos.online',
  },
};

// Organization Schema
const organizationSchema = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': 'https://dailyhabitos.online/#organization',
  name: 'Habitos',
  alternateName: 'Daily Habit OS',
  url: 'https://dailyhabitos.online',
  logo: {
    '@type': 'ImageObject',
    url: 'https://dailyhabitos.online/logo.png',
    width: 512,
    height: 512,
  },
  description: 'Building the best habit tracker app to help millions build lasting habits.',
  email: 'hello@dailyhabitos.online',
  foundingDate: '2024',
  sameAs: [
    'https://twitter.com/habitosapp',
    'https://instagram.com/habitosapp',
    'https://github.com/habitosapp',
    'https://linkedin.com/company/habitos',
  ],
  contactPoint: {
    '@type': 'ContactPoint',
    contactType: 'customer support',
    email: 'support@dailyhabitos.online',
    availableLanguage: 'English',
  },
};

// Website Schema for Sitelinks Search Box
const websiteSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': 'https://dailyhabitos.online/#website',
  name: 'Habitos',
  url: 'https://dailyhabitos.online',
  description: 'Best free habit tracker app for 2026',
  publisher: {
    '@id': 'https://dailyhabitos.online/#organization',
  },
  potentialAction: {
    '@type': 'SearchAction',
    target: {
      '@type': 'EntryPoint',
      urlTemplate: 'https://dailyhabitos.online/blog?q={search_term_string}',
    },
    'query-input': 'required name=search_term_string',
  },
};

// FAQ Schema for rich snippets
const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is Habitos really free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Yes! Habitos offers a generous free plan with unlimited habits, goals, journal entries, and focus sessions. Premium adds advanced analytics and team features.',
      },
    },
    {
      '@type': 'Question',
      name: 'How is Habitos different from other habit trackers?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: "Habitos doesn't punish you for missing days. We focus on consistency rates, not streaks. Plus, we include goal tracking, journaling, and focus timer—all in one app.",
      },
    },
    {
      '@type': 'Question',
      name: 'Can I use Habitos for goal tracking?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Absolutely! Set SMART goals, break them into milestones, and track progress with beautiful visualizations. Perfect for New Year resolutions or quarterly goals.',
      },
    },
    {
      '@type': 'Question',
      name: 'Is my data private and secure?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Absolutely. We use industry-standard encryption and never sell your data. Your habits and journal entries are completely private.',
      },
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
        
        {/* Structured Data - WebApplication */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        
        {/* Structured Data - Organization */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }} />
        
        {/* Structured Data - Website with Search */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }} />
        
        {/* Structured Data - FAQ */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
        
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
