/**
 * Admin Security Settings API
 * GET /api/admin/security/settings - Get security settings
 * PUT /api/admin/security/settings - Update security settings
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { validateAdminAuth } from '@/lib/middleware/admin-auth'

// Default security settings
const DEFAULT_SECURITY_SETTINGS = {
  password_min_length: 8,
  password_require_uppercase: true,
  password_require_numbers: true,
  password_require_symbols: false,
  session_timeout_minutes: 60,
  max_login_attempts: 5,
  lockout_duration_minutes: 15,
  two_factor_required: false,
  ip_whitelist_enabled: false,
  ip_whitelist: [] as string[],
  rate_limit_requests: 100,
  rate_limit_window_seconds: 60,
}

// Security setting keys in database
const SECURITY_KEYS = [
  'SECURITY_PASSWORD_MIN_LENGTH',
  'SECURITY_PASSWORD_REQUIRE_UPPERCASE',
  'SECURITY_PASSWORD_REQUIRE_NUMBERS',
  'SECURITY_PASSWORD_REQUIRE_SYMBOLS',
  'SECURITY_SESSION_TIMEOUT_MINUTES',
  'SECURITY_MAX_LOGIN_ATTEMPTS',
  'SECURITY_LOCKOUT_DURATION_MINUTES',
  'SECURITY_TWO_FACTOR_REQUIRED',
  'SECURITY_IP_WHITELIST_ENABLED',
  'SECURITY_IP_WHITELIST',
  'SECURITY_RATE_LIMIT_REQUESTS',
  'SECURITY_RATE_LIMIT_WINDOW_SECONDS',
]

function getServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )
}

export async function GET(request: NextRequest) {
  try {
    const authResult = await validateAdminAuth(request)
    if (!authResult.success) {
      return NextResponse.json({ success: false, error: authResult.error }, { status: authResult.status || 401 })
    }

    const supabase = getServiceClient()

    // Fetch security settings from system_setting table
    const { data: settings } = await supabase
      .from('system_setting')
      .select('key, value')
      .in('key', SECURITY_KEYS)

    // Build settings object from database values
    const securitySettings = { ...DEFAULT_SECURITY_SETTINGS }

    settings?.forEach(setting => {
      switch (setting.key) {
        case 'SECURITY_PASSWORD_MIN_LENGTH':
          securitySettings.password_min_length = parseInt(setting.value) || DEFAULT_SECURITY_SETTINGS.password_min_length
          break
        case 'SECURITY_PASSWORD_REQUIRE_UPPERCASE':
          securitySettings.password_require_uppercase = setting.value === 'true'
          break
        case 'SECURITY_PASSWORD_REQUIRE_NUMBERS':
          securitySettings.password_require_numbers = setting.value === 'true'
          break
        case 'SECURITY_PASSWORD_REQUIRE_SYMBOLS':
          securitySettings.password_require_symbols = setting.value === 'true'
          break
        case 'SECURITY_SESSION_TIMEOUT_MINUTES':
          securitySettings.session_timeout_minutes = parseInt(setting.value) || DEFAULT_SECURITY_SETTINGS.session_timeout_minutes
          break
        case 'SECURITY_MAX_LOGIN_ATTEMPTS':
          securitySettings.max_login_attempts = parseInt(setting.value) || DEFAULT_SECURITY_SETTINGS.max_login_attempts
          break
        case 'SECURITY_LOCKOUT_DURATION_MINUTES':
          securitySettings.lockout_duration_minutes = parseInt(setting.value) || DEFAULT_SECURITY_SETTINGS.lockout_duration_minutes
          break
        case 'SECURITY_TWO_FACTOR_REQUIRED':
          securitySettings.two_factor_required = setting.value === 'true'
          break
        case 'SECURITY_IP_WHITELIST_ENABLED':
          securitySettings.ip_whitelist_enabled = setting.value === 'true'
          break
        case 'SECURITY_IP_WHITELIST':
          try {
            securitySettings.ip_whitelist = JSON.parse(setting.value) || []
          } catch { securitySettings.ip_whitelist = [] }
          break
        case 'SECURITY_RATE_LIMIT_REQUESTS':
          securitySettings.rate_limit_requests = parseInt(setting.value) || DEFAULT_SECURITY_SETTINGS.rate_limit_requests
          break
        case 'SECURITY_RATE_LIMIT_WINDOW_SECONDS':
          securitySettings.rate_limit_window_seconds = parseInt(setting.value) || DEFAULT_SECURITY_SETTINGS.rate_limit_window_seconds
          break
      }
    })

    return NextResponse.json({ success: true, data: securitySettings })
  } catch (error) {
    console.error('Security settings GET error:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch security settings' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const authResult = await validateAdminAuth(request, 'super_admin')
    if (!authResult.success) {
      return NextResponse.json({ success: false, error: authResult.error }, { status: authResult.status || 401 })
    }

    const body = await request.json()
    const supabase = getServiceClient()

    // Prepare settings to upsert
    const settingsToUpsert = [
      { key: 'SECURITY_PASSWORD_MIN_LENGTH', value: String(body.password_min_length || 8), category: 'security', description: 'Minimum password length' },
      { key: 'SECURITY_PASSWORD_REQUIRE_UPPERCASE', value: String(body.password_require_uppercase ?? true), category: 'security', description: 'Require uppercase in password' },
      { key: 'SECURITY_PASSWORD_REQUIRE_NUMBERS', value: String(body.password_require_numbers ?? true), category: 'security', description: 'Require numbers in password' },
      { key: 'SECURITY_PASSWORD_REQUIRE_SYMBOLS', value: String(body.password_require_symbols ?? false), category: 'security', description: 'Require symbols in password' },
      { key: 'SECURITY_SESSION_TIMEOUT_MINUTES', value: String(body.session_timeout_minutes || 60), category: 'security', description: 'Session timeout in minutes' },
      { key: 'SECURITY_MAX_LOGIN_ATTEMPTS', value: String(body.max_login_attempts || 5), category: 'security', description: 'Max failed login attempts before lockout' },
      { key: 'SECURITY_LOCKOUT_DURATION_MINUTES', value: String(body.lockout_duration_minutes || 15), category: 'security', description: 'Account lockout duration in minutes' },
      { key: 'SECURITY_TWO_FACTOR_REQUIRED', value: String(body.two_factor_required ?? false), category: 'security', description: 'Require 2FA for all users' },
      { key: 'SECURITY_IP_WHITELIST_ENABLED', value: String(body.ip_whitelist_enabled ?? false), category: 'security', description: 'Enable IP whitelist' },
      { key: 'SECURITY_IP_WHITELIST', value: JSON.stringify(body.ip_whitelist || []), category: 'security', description: 'Allowed IP addresses' },
      { key: 'SECURITY_RATE_LIMIT_REQUESTS', value: String(body.rate_limit_requests || 100), category: 'security', description: 'Rate limit max requests' },
      { key: 'SECURITY_RATE_LIMIT_WINDOW_SECONDS', value: String(body.rate_limit_window_seconds || 60), category: 'security', description: 'Rate limit window in seconds' },
    ]

    // Upsert each setting
    for (const setting of settingsToUpsert) {
      await supabase
        .from('system_setting')
        .upsert(
          { ...setting, updated_by: authResult.context?.userId },
          { onConflict: 'key' }
        )
    }

    // Log the action
    await supabase.from('audit_log').insert({
      actor_id: authResult.context?.userId,
      actor_type: 'admin',
      action: 'update_security_settings',
      target_type: 'system_setting',
      metadata: { changes: body },
    })

    return NextResponse.json({ success: true, message: 'Security settings updated' })
  } catch (error) {
    console.error('Security settings PUT error:', error)
    return NextResponse.json({ success: false, error: 'Failed to update security settings' }, { status: 500 })
  }
}
