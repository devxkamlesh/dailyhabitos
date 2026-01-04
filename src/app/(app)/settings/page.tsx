import { Suspense } from 'react'
import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import { SettingsPageClient } from '@/components/features/settings'
import { calculateLevelFromXP } from '@/lib/utils/level-calculator'

// Server-side data fetching
async function getSettingsData() {
  const cookieStore = await cookies()
  
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return cookieStore.getAll() },
        setAll() {},
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  // V2: Fetch settings, profile, rewards, and deletion request in parallel
  const [settingsResult, userResult, profileResult, rewardsResult, subscriptionResult, deletionResult] = await Promise.all([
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
      .from('reward_balance')
      .select('xp, total_xp, level')
      .eq('user_id', user.id)
      .single(),
    supabase
      .from('user_subscription')
      .select('plan_key')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .single(),
    supabase
      .from('account_deletion_requests')
      .select('*')
      .eq('user_id', user.id)
      .eq('status', 'pending')
      .maybeSingle(),
  ])

  const plan = subscriptionResult.data?.plan_key || 'free'
  
  // Calculate level from XP using shared utility
  const totalXp = rewardsResult.data?.total_xp || rewardsResult.data?.xp || 0
  const levelInfo = calculateLevelFromXP(totalXp)
  
  // Server-side calculation of available export formats based on plan
  // This follows architecture rule: no plan logic in frontend
  const exportFormats = {
    csv: plan === 'pro' || plan === 'premium',
    json: plan === 'premium',
  }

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
      plan,
      created_at: userResult.data?.created_at,
      total_xp: totalXp,
      level: levelInfo.level,
    },
    deletionRequest: deletionResult.data,
    exportFormats,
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
        exportFormats={data.exportFormats}
      />
    </Suspense>
  )
}
