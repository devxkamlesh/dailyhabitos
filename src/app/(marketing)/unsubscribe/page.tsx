'use client'

import { useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Mail, CheckCircle, XCircle, AlertCircle, ArrowLeft } from 'lucide-react'

export default function UnsubscribePage() {
  const searchParams = useSearchParams()
  const success = searchParams.get('success')
  const error = searchParams.get('error')
  
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (success === 'true') {
      setStatus('success')
      setMessage('You have been successfully unsubscribed from our newsletter.')
    } else if (error) {
      setStatus('error')
      setMessage(
        error === 'invalid' ? 'Invalid unsubscribe link.' :
        error === 'invalid_token' ? 'Invalid or expired token.' :
        'Failed to unsubscribe. Please try again.'
      )
    }
  }, [success, error])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !email.includes('@')) {
      setStatus('error')
      setMessage('Please enter a valid email')
      return
    }

    setStatus('loading')
    try {
      const res = await fetch('/api/newsletter/unsubscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      })
      const data = await res.json()

      if (res.ok) {
        setStatus('success')
        setMessage(data.alreadyUnsubscribed 
          ? 'This email is already unsubscribed.' 
          : 'You have been successfully unsubscribed.'
        )
      } else {
        setStatus('error')
        setMessage(data.error || 'Failed to unsubscribe')
      }
    } catch {
      setStatus('error')
      setMessage('Something went wrong')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-md">
        <div className="bg-card border border-border rounded-2xl p-8 text-center">
          {/* Icon */}
          <div className={`mx-auto w-16 h-16 rounded-full flex items-center justify-center mb-6 ${
            status === 'success' ? 'bg-green-500/10' :
            status === 'error' ? 'bg-red-500/10' :
            'bg-primary/10'
          }`}>
            {status === 'success' ? (
              <CheckCircle className="h-8 w-8 text-green-400" />
            ) : status === 'error' ? (
              <AlertCircle className="h-8 w-8 text-red-400" />
            ) : (
              <Mail className="h-8 w-8 text-primary" />
            )}
          </div>

          {/* Title */}
          <h1 className="text-2xl font-bold text-foreground mb-2">
            {status === 'success' ? 'Unsubscribed' :
             status === 'error' ? 'Error' :
             'Unsubscribe'}
          </h1>

          {/* Message or Form */}
          {status === 'success' || status === 'error' ? (
            <>
              <p className={`mb-6 ${status === 'error' ? 'text-red-400' : 'text-foreground-muted'}`}>
                {message}
              </p>
              {status === 'success' && (
                <p className="text-sm text-foreground-muted mb-6">
                  We&apos;re sorry to see you go. You can always resubscribe from our website.
                </p>
              )}
            </>
          ) : (
            <>
              <p className="text-foreground-muted mb-6">
                Enter your email address to unsubscribe from our newsletter.
              </p>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-foreground-muted" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    className="w-full pl-11 pr-4 py-3 bg-surface border border-border rounded-xl text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </div>
                <button
                  type="submit"
                  disabled={status === 'loading'}
                  className="w-full py-3 bg-red-500 text-white font-medium rounded-xl hover:bg-red-600 transition-colors disabled:opacity-50"
                >
                  {status === 'loading' ? 'Processing...' : 'Unsubscribe'}
                </button>
              </form>
            </>
          )}

          {/* Back Link */}
          <Link 
            href="/"
            className="inline-flex items-center gap-2 mt-6 text-sm text-foreground-muted hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  )
}
