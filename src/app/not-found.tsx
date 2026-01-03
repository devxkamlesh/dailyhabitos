'use client'

import Link from 'next/link';
import { Home, ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 p-4">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-primary mb-2">404</h1>
        <h2 className="text-2xl font-bold text-foreground mb-2">Page Not Found</h2>
        <p className="text-foreground-muted">The page you're looking for doesn't exist or has been moved.</p>
      </div>
      
      <div className="flex flex-col sm:flex-row gap-3">
        <Link 
          href="/dashboard" 
          className="flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 font-medium text-white hover:bg-primary-hover transition"
        >
          <Home size={18} />
          Go to Dashboard
        </Link>
        <button 
          onClick={() => window.history.back()}
          className="flex items-center justify-center gap-2 rounded-xl border border-border bg-card px-6 py-3 font-medium text-foreground hover:bg-card-hover transition"
        >
          <ArrowLeft size={18} />
          Go Back
        </button>
      </div>
    </div>
  );
}
