'use client'

import { Ban, Mail, ArrowLeft } from 'lucide-react'
import Link from 'next/link'

export default function BannedPage() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="max-w-md w-full text-center">
        <div className="mb-6">
          <div className="mx-auto w-20 h-20 rounded-full bg-red-500/20 flex items-center justify-center">
            <Ban className="h-10 w-10 text-red-500" />
          </div>
        </div>
        
        <h1 className="text-2xl font-bold text-foreground mb-2">
          Account Suspended
        </h1>
        
        <p className="text-foreground-muted mb-6">
          Your account has been suspended due to a violation of our terms of service. 
          If you believe this is a mistake, please contact our support team.
        </p>

        <div className="space-y-3">
          <a
            href="mailto:support@dailyhabitos.online"
            className="flex items-center justify-center gap-2 w-full py-3 px-4 rounded-lg bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-colors"
          >
            <Mail className="h-4 w-4" />
            Contact Support
          </a>
          
          <Link
            href="/"
            className="flex items-center justify-center gap-2 w-full py-3 px-4 rounded-lg border border-border text-foreground hover:bg-card-hover transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
        </div>

        <p className="mt-8 text-sm text-foreground-muted">
          Reference: Your account ID has been logged for support purposes.
        </p>
      </div>
    </div>
  )
}
