'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, CheckCircle, XCircle } from 'lucide-react'

export default function CalendarCallbackPage() {
  const router = useRouter()
  const [status, setStatus] = useState<'processing' | 'success' | 'error'>('processing')
  const [message, setMessage] = useState('Processing Google Calendar authorization...')

  useEffect(() => {
    const handleCallback = () => {
      try {
        // Get the hash fragment (for implicit flow)
        const hash = window.location.hash.substring(1)
        const params = new URLSearchParams(hash)
        
        const accessToken = params.get('access_token')
        const expiresIn = params.get('expires_in')
        const error = params.get('error')

        if (error) {
          setStatus('error')
          setMessage(`Authorization failed: ${error}`)
          setTimeout(() => router.push('/calendar'), 3000)
          return
        }

        if (accessToken) {
          // Store token in localStorage
          const expiryTime = Date.now() + (parseInt(expiresIn || '3600') * 1000)
          localStorage.setItem('google_calendar_token', accessToken)
          localStorage.setItem('google_calendar_expiry', expiryTime.toString())
          
          // Fetch user email
          fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
            headers: { Authorization: `Bearer ${accessToken}` }
          })
            .then(res => res.json())
            .then(data => {
              if (data.email) {
                localStorage.setItem('google_calendar_email', data.email)
              }
              setStatus('success')
              setMessage('Successfully connected to Google Calendar!')
              setTimeout(() => router.push('/calendar'), 1500)
            })
            .catch(() => {
              setStatus('success')
              setMessage('Connected! Redirecting...')
              setTimeout(() => router.push('/calendar'), 1500)
            })
        } else {
          setStatus('error')
          setMessage('No access token received')
          setTimeout(() => router.push('/calendar'), 3000)
        }
      } catch (err) {
        setStatus('error')
        setMessage('Failed to process authorization')
        setTimeout(() => router.push('/calendar'), 3000)
      }
    }

    handleCallback()
  }, [router])

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="text-center space-y-4">
        {status === 'processing' && (
          <>
            <Loader2 className="mx-auto h-12 w-12 animate-spin text-primary" />
            <p className="text-foreground-muted">{message}</p>
          </>
        )}
        {status === 'success' && (
          <>
            <CheckCircle className="mx-auto h-12 w-12 text-accent-success" />
            <p className="text-accent-success font-medium">{message}</p>
          </>
        )}
        {status === 'error' && (
          <>
            <XCircle className="mx-auto h-12 w-12 text-accent-error" />
            <p className="text-accent-error">{message}</p>
          </>
        )}
      </div>
    </div>
  )
}
