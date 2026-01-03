'use client'

import { useEffect, useCallback, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: any) => void
          prompt: (callback?: (notification: any) => void) => void
          renderButton: (element: HTMLElement, config: any) => void
          cancel: () => void
          disableAutoSelect: () => void
        }
      }
    }
  }
}

interface GoogleOneTapProps {
  onSuccess?: () => void
  onError?: (error: string) => void
}

export function GoogleOneTap({ onSuccess, onError }: GoogleOneTapProps) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [scriptLoaded, setScriptLoaded] = useState(false)

  const handleCredentialResponse = useCallback(async (response: any) => {
    if (!response.credential) {
      onError?.('No credential received')
      return
    }

    setIsLoading(true)

    try {
      const supabase = createClient()
      
      // Sign in with the ID token from Google One Tap
      const { data, error } = await supabase.auth.signInWithIdToken({
        provider: 'google',
        token: response.credential,
      })

      if (error) {
        console.error('Supabase auth error:', error)
        onError?.(error.message)
        setIsLoading(false)
        return
      }

      if (data.user) {
        onSuccess?.()
        router.push('/dashboard')
        router.refresh()
      }
    } catch (err) {
      console.error('Google One Tap error:', err)
      onError?.('Failed to sign in with Google')
      setIsLoading(false)
    }
  }, [router, onSuccess, onError])

  useEffect(() => {
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID

    if (!clientId) {
      console.warn('Google Client ID not configured')
      return
    }

    // Check if script already loaded
    if (window.google?.accounts?.id) {
      setScriptLoaded(true)
      initializeOneTap(clientId)
      return
    }

    // Load Google Identity Services script
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.defer = true
    
    script.onload = () => {
      setScriptLoaded(true)
      initializeOneTap(clientId)
    }

    script.onerror = () => {
      console.error('Failed to load Google Identity Services')
      onError?.('Failed to load Google sign-in')
    }

    document.body.appendChild(script)

    function initializeOneTap(clientId: string) {
      if (!window.google) return

      try {
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: handleCredentialResponse,
          auto_select: false,
          cancel_on_tap_outside: true,
          context: 'signup',
          // Use 'redirect' mode on localhost to avoid FedCM issues
          ux_mode: 'popup',
          // Disable FedCM to use legacy popup mode
          use_fedcm_for_prompt: false,
        })

        // Show the One Tap prompt after a short delay
        setTimeout(() => {
          window.google?.accounts.id.prompt((notification: any) => {
            if (notification.isNotDisplayed()) {
              const reason = notification.getNotDisplayedReason()
              console.log('One Tap not displayed:', reason)
              // Common reasons: browser_not_supported, invalid_client, opt_out_or_no_session
              if (reason === 'opt_out_or_no_session' || reason === 'user_cancel') {
                // User has opted out or no Google session - this is normal
              }
            }
            if (notification.isSkippedMoment()) {
              console.log('One Tap skipped:', notification.getSkippedReason())
            }
            if (notification.isDismissedMoment()) {
              console.log('One Tap dismissed:', notification.getDismissedReason())
            }
          })
        }, 1000)
      } catch (err) {
        console.error('Failed to initialize Google One Tap:', err)
      }
    }

    return () => {
      // Cleanup
      if (window.google?.accounts?.id) {
        try {
          window.google.accounts.id.cancel()
        } catch (e) {
          // Ignore cleanup errors
        }
      }
    }
  }, [handleCredentialResponse, onError])

  if (isLoading) {
    return (
      <div className="fixed top-4 right-4 z-50 bg-card border border-border rounded-xl p-4 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="w-5 h-5 border-2 border-primary/20 border-t-primary rounded-full animate-spin" />
          <span className="text-sm text-foreground">Signing in...</span>
        </div>
      </div>
    )
  }

  return null
}
