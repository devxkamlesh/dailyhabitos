'use client';

import { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { ErrorBoundary } from '@/components/error/ErrorBoundary';

interface MarketingLayoutClientProps {
  children: ReactNode;
}

export function MarketingLayoutClient({ children }: MarketingLayoutClientProps) {
  const pathname = usePathname();

  return (
    <ErrorBoundary>
      {/*
        `key={pathname}` remounts this wrapper on every route change, which
        re-triggers the CSS `page-enter` animation. The animation is purely
        opacity + transform (compositor-friendly) so it stays smooth even on
        low-end laptops, and collapses to instant under prefers-reduced-motion.
      */}
      <div key={pathname} className="page-enter">
        {children}
      </div>
    </ErrorBoundary>
  );
}
