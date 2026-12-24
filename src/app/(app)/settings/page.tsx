import { Suspense } from 'react'
import { createClient } from '@/lib/db/server'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import { SettingsPageClient } from '@/components/features/settings'

// Server-side data fetching
async function getSettingsData() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  // V2: Fetch settings, profile, and deletion request in parallel
  const [settingsResult, userResult, profileResult, deletionResult] = await Promise.all([
    supabase
      .from('user_setting')
      .select('*')
      .eq('user_id', user.id)
      .single(),
    supabase
      .from('user')
      .select('id, email, created_at')
      .eq('id', user.id)
      .single(),
    supabase
      .from('user_profile')
      .select('full_name, username, avatar_url, avatar_config')
      .eq('user_id', user.id)
      .single(),
    supabase
      .from('account_deletion_requests')
      .select('*')
      .eq('user_id', user.id)
      .eq('status', 'pending')
      .maybeSingle(),
  ])

  return {
    settings: settingsResult.data || {
      theme: 'system',
      timezone: 'UTC',
      sound_effects: true,
      notification_settings: {},
    },
    accountInfo: {
      id: userResult.data?.id,
      email: user.email,
      name: profileResult.data?.full_name,
      display_name: profileResult.data?.full_name,
      avatar_url: profileResult.data?.avatar_url,
      avatar_config: profileResult.data?.avatar_config,
      created_at: userResult.data?.created_at,
    },
    deletionRequest: deletionResult.data,
  }
}

export default async function SettingsPage() {
  const data = await getSettingsData()

  if (!data) {
    return (
      <div className="flex h-64 items-center justify-center">
        <p className="text-foreground-muted">Please log in to access settings</p>
      </div>
    )
  }

  return (
    <Suspense fallback={<div className="flex h-64 items-center justify-center"><LoadingSpinner /></div>}>
      <SettingsPageClient 
        initialSettings={data.settings}
        initialAccountInfo={data.accountInfo}
        initialDeletionRequest={data.deletionRequest}
      />
    </Suspense>
  )
}
