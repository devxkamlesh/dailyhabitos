'use client'

import { useEffect } from 'react'
import { useAuth } from '@/components/providers/AuthProvider'
import { startWorker, watchPhone } from '@/lib/phone'

/** Shows nothing. Listens for the browser's offer to install the app, and starts the background script after logging in. */
export function PhoneSetup() {
  const { user } = useAuth()
  const accountId = user?.id
  useEffect(watchPhone, [])
  useEffect(() => {
    if (accountId) void startWorker(accountId)
  }, [accountId])
  return null
}
