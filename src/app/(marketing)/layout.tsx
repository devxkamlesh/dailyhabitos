import type { Metadata } from 'next';
import { Footer } from '@/components/layout/Footer';
import { MarketingHeader } from '@/components/layout/MarketingHeader';
import { BreadcrumbSchema } from '@/components/seo/BreadcrumbSchema';
import { MarketingLayoutClient } from '@/components/layout/MarketingLayoutClient';

export const metadata: Metadata = {
  title: {
    default: 'Habitos - Best Free Habit Tracker App 2026',
    template: '%s | Habitos',
  },
  description: 'Build better habits with Habitos, the best free habit tracker app of 2026. Track daily habits, set goals, journal, and stay focused.',
};

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <BreadcrumbSchema />
      <MarketingHeader />
      <main className="flex-1">
        <MarketingLayoutClient>{children}</MarketingLayoutClient>
      </main>
      <Footer />
    </div>
  );
}
