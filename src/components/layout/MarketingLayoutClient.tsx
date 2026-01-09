'use client';

import { ReactNode } from 'react';
import { ErrorBoundary } from '@/components/shared/ErrorBoundary';

interface MarketingLayoutClientProps {
  children: ReactNode;
}

export function MarketingLayoutClient({ children }: MarketingLayoutClientProps) {
  return (
    <ErrorBoundary>
      {children}
    </ErrorBoundary>
  );
}
