export const dynamic = 'force-dynamic'

import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'
import { createClient as createServiceClient } from '@supabase/supabase-js'

// Generate username from name
function generateUsername(fullName: string, email: string): string {
  if (!fullName || fullName.trim() === '') {
    return email.split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g, '')
  }
  const nameParts = fullName.trim().split(/\s+/)
  if (nameParts.length >= 2) {
    return `${nameParts[0]}${nameParts[nameParts.length - 1]}`.toLowerCase().replace(/[^a-z0-9_]/g, '')
  }
  return nameParts[0].toLowerCase().replace(/[^a-z0-9_]/g, '')
}

// Ensure username is unique
async function ensureUniqueUsername(supabase: any, baseUsername: string): Promise<string> {
  let username = baseUsername.slice(0, 20)
  let attempts = 0
  while (attempts < 5) {
    const { data: existing } = await supabase
      .from('user_profile')
      .select('user_id')
      .eq('username', username)
      .single()
    if (!existing) return username
    username = `${baseUsername.slice(0, 15)}${Math.floor(Math.random() * 9999)}`
    attempts++
  }
  return `${baseUsername.slice(0, 14)}${Date.now().toString().slice(-6)}`
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const type = searchParams.get('type')
  const next = searchParams.get('next') ?? '/dashboard'
  const error = searchParams.get('error')
  const errorDescription = searchParams.get('error_description')

  // Handle errors from Supabase
  if (error) {
    console.error('Auth callback error:', error, errorDescription)
    return NextResponse.redirect(`${origin}/login?error=${error}`)
  }

  // Handle password recovery flow - redirect to reset password page
  // Recovery links use hash-based tokens, so we redirect to the page that will handle them
  if (type === 'recovery') {
    return NextResponse.redirect(`${origin}/reset-password?mode=update`)
  }

  if (code) {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)
    
    if (!error && data.user) {
      // Check if user has 2FA enabled
      try {
        const serviceClient = createServiceClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
        )

        const { data: twoFactorData } = await serviceClient
          .from('user_two_factor')
          .select('is_enabled, is_verified')
          .eq('user_id', data.user.id)
          .single()

        if (twoFactorData?.is_enabled && twoFactorData?.is_verified) {
          // User has 2FA enabled, redirect to 2FA validation page
          return NextResponse.redirect(`${origin}/auth/2fa-verify?next=${encodeURIComponent(next)}`)
        }
      } catch (twoFactorError) {
        console.error('2FA check error:', twoFactorError)
        // Continue without 2FA if check fails
      }

      // Ensure profile exists (in case trigger didn't fire)
      try {
        const serviceClient = createServiceClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
        )

        // Check if user exists in v2 schema
        const { data: existingUser } = await serviceClient
          .from('user')
          .select('id')
          .eq('id', data.user.id)
          .single()

        if (!existingUser) {
          // Get full name from OAuth metadata
          const fullName = data.user.user_metadata?.full_name || 
                          data.user.user_metadata?.name || 
                          `${data.user.user_metadata?.given_name || ''} ${data.user.user_metadata?.family_name || ''}`.trim() ||
                          data.user.email?.split('@')[0] || 'User'

          // Generate unique username
          const baseUsername = generateUsername(fullName, data.user.email || '')
          const username = await ensureUniqueUsername(serviceClient, baseUsername)

          // Create user record
          await serviceClient.from('user').insert({
            id: data.user.id,
            email: data.user.email,
            created_at: new Date().toISOString(),
          })

          // Create user_profile with all fields including onboarding
          await serviceClient.from('user_profile').insert({
            user_id: data.user.id,
            username: username,
            display_name: fullName,
            bio: null,
            avatar_url: data.user.user_metadata?.avatar_url || data.user.user_metadata?.picture || null,
            avatar_config: { style: 'adventurer', seed: username },
            timezone: 'UTC',
            social_links: {},
            privacy_level: 'public',
            show_on_leaderboard: true,
            is_public: true,
            // Initialize onboarding fields for new users
            onboarding_completed: false,
            onboarding_completed_at: null,
            tutorial_completed: false,
            tutorial_completed_at: null,
            onboarding_version: null,
          })

          // Create reward_balance
          await serviceClient.from('reward_balance').insert({
            user_id: data.user.id,
            xp: 0,
            total_xp: 0,
            coins: 100,
            gems: 0,
            level: 1,
            version: 1,
          })

          // Create user_setting
          await serviceClient.from('user_setting').insert({
            user_id: data.user.id,
            theme: 'system',
            language: 'en',
            notifications_enabled: true,
            email_notifications: true,
            sound_enabled: true,
            haptic_enabled: true,
          })
        }
      } catch (profileError) {
        console.error('Profile creation error:', profileError)
        // Continue anyway - profile might exist
      }

      return NextResponse.redirect(`${origin}${next}`)
    }
  }

  // Return the user to an error page with instructions
  return NextResponse.redirect(`${origin}/login?error=auth_failed`)
}