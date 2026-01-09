'use client';

import { ReactNode } from 'react';
import { ErrorBoundary } from '@/components/shared/ErrorBoundary';

interface AppLayoutClientProps {
  children: ReactNode;
}

export function AppLayoutClient({ children }: AppLayoutClientProps) {
  return (
    <ErrorBoundary>
      {children}
    </ErrorBoundary>
  );
}
