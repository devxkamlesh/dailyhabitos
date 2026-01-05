'use client';

import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { Logo } from '@/components/shared/Logo';
import { BreadcrumbSchema } from '@/components/seo/BreadcrumbSchema';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <BreadcrumbSchema />
      <header className="flex h-16 items-center justify-between border-b border-border px-6">
        <Logo href="/" size="md" />
        <ThemeToggle />
      </header>
      <div className="flex flex-1 items-center justify-center p-4">
        <div className="w-full max-w-md rounded-lg border border-border bg-card p-8 shadow-lg">
          {children}
        </div>
      </div>
    </div>
  );
}
