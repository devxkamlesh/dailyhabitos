/**
 * Email System Verification Test
 * Tests the automated email system configuration and functionality
 * 
 * Usage: node test-email-system.js
 */

const { createClient } = require('@supabase/supabase-js')

// Configuration
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://zkkvrlelruhxvzluduhk.supabase.co'
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
const RESEND_API_KEY = process.env.RESEND_API_KEY

if (!SUPABASE_SERVICE_KEY) {
  console.error('❌ SUPABASE_SERVICE_ROLE_KEY not found in environment')
  process.exit(1)
}

if (!RESEND_API_KEY) {
  console.error('❌ RESEND_API_KEY not found in environment')
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)

async function runTests() {
  console.log('🔍 Email System Verification Test\n')
  console.log('=' .repeat(60))
  
  const results = {
    passed: 0,
    failed: 0,
    warnings: 0,
    tests: []
  }

  // Test 1: Check Resend API Key
  console.log('\n📧 Test 1: Resend API Configuration')
  console.log('-'.repeat(60))
  if (RESEND_API_KEY && RESEND_API_KEY.startsWith('re_')) {
    console.log('✅ Resend API key configured')
    console.log(`   Key: ${RESEND_API_KEY.substring(0, 10)}...`)
    results.passed++
    results.tests.push({ name: 'Resend API Key', status: 'PASS' })
  } else {
    console.log('❌ Invalid Resend API key format')
    results.failed++
    results.tests.push({ name: 'Resend API Key', status: 'FAIL' })
  }

  // Test 2: Check user count
  console.log('\n👥 Test 2: User Count')
  console.log('-'.repeat(60))
  const { data: users, error: usersError } = await supabase
    .from('user')
    .select('id', { count: 'exact', head: true })
  
  if (usersError) {
    console.log('❌ Failed to query users:', usersError.message)
    results.failed++
    results.tests.push({ name: 'User Count', status: 'FAIL' })
  } else {
    console.log(`✅ Total users: ${users || 0}`)
    results.passed++
    results.tests.push({ name: 'User Count', status: 'PASS' })
  }

  // Test 3: Check notification settings count
  console.log('\n⚙️  Test 3: Notification Settings')
  console.log('-'.repeat(60))
  const { data: settings, error: settingsError } = await supabase
    .from('user_notification_setting')
    .select('id', { count: 'exact', head: true })
  
  if (settingsError) {
    console.log('❌ Failed to query notification settings:', settingsError.message)
    results.failed++
    results.tests.push({ name: 'Notification Settings', status: 'FAIL' })
  } else {
    console.log(`✅ Users with notification settings: ${settings || 0}`)
    results.passed++
    results.tests.push({ name: 'Notification Settings', status: 'PASS' })
  }

  // Test 4: Find users without notification settings
  console.log('\n🔍 Test 4: Missing Notification Settings')
  console.log('-'.repeat(60))
  const { data: missingSettings, error: missingError } = await supabase
    .rpc('execute_sql', {
      query: `
        SELECT COUNT(*) as count
        FROM "user" u
        LEFT JOIN user_notification_setting uns ON u.id = uns.user_id
        WHERE uns.id IS NULL
      `
    })
  
  if (missingError) {
    // Try alternative query
    const { data: allUsers } = await supabase.from('user').select('id')
    const { data: allSettings } = await supabase.from('user_notification_setting').select('user_id')
    
    const userIds = new Set(allUsers?.map(u => u.id) || [])
    const settingIds = new Set(allSettings?.map(s => s.user_id) || [])
    const missing = [...userIds].filter(id => !settingIds.has(id))
    
    if (missing.length > 0) {
      console.log(`⚠️  ${missing.length} users missing notification settings`)
      console.log('   These users will NOT receive automated emails!')
      results.warnings++
      results.tests.push({ name: 'Missing Settings', status: 'WARN', count: missing.length })
    } else {
      console.log('✅ All users have notification settings')
      results.passed++
      results.tests.push({ name: 'Missing Settings', status: 'PASS' })
    }
  } else {
    const count = missingSettings?.[0]?.count || 0
    if (count > 0) {
      console.log(`⚠️  ${count} users missing notification settings`)
      console.log('   These users will NOT receive automated emails!')
      results.warnings++
      results.tests.push({ name: 'Missing Settings', status: 'WARN', count })
    } else {
      console.log('✅ All users have notification settings')
      results.passed++
      results.tests.push({ name: 'Missing Settings', status: 'PASS' })
    }
  }

  // Test 5: Check email notification logs
  console.log('\n📊 Test 5: Email Delivery History')
  console.log('-'.repeat(60))
  const { data: emailLogs, error: logsError } = await supabase
    .from('notification_log')
    .select('status, channel')
    .eq('channel', 'email')
    .limit(100)
  
  if (logsError) {
    console.log('⚠️  Could not query email logs:', logsError.message)
    results.warnings++
    results.tests.push({ name: 'Email Logs', status: 'WARN' })
  } else if (!emailLogs || emailLogs.length === 0) {
    console.log('⚠️  No email delivery logs found')
    console.log('   This could mean:')
    console.log('   - No emails have been sent yet')
    console.log('   - Cron jobs are not running')
    console.log('   - Email sending is failing silently')
    results.warnings++
    results.tests.push({ name: 'Email Logs', status: 'WARN', count: 0 })
  } else {
    const delivered = emailLogs.filter(l => l.status === 'delivered').length
    const failed = emailLogs.filter(l => l.status === 'failed').length
    console.log(`✅ Email logs found: ${emailLogs.length} total`)
    console.log(`   Delivered: ${delivered}`)
    console.log(`   Failed: ${failed}`)
    results.passed++
    results.tests.push({ name: 'Email Logs', status: 'PASS', delivered, failed })
  }

  // Test 6: Check active subscriptions expiring soon
  console.log('\n⏰ Test 6: Upcoming Subscription Expiries')
  console.log('-'.repeat(60))
  const threeDaysFromNow = new Date()
  threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3)
  
  const { data: expiringSubs, error: expiryError } = await supabase
    .from('user_subscription')
    .select('id, user_id, plan_key, expires_at')
    .eq('status', 'active')
    .lt('expires_at', threeDaysFromNow.toISOString())
    .gt('expires_at', new Date().toISOString())
  
  if (expiryError) {
    console.log('⚠️  Could not query subscriptions:', expiryError.message)
    results.warnings++
    results.tests.push({ name: 'Expiring Subscriptions', status: 'WARN' })
  } else if (!expiringSubs || expiringSubs.length === 0) {
    console.log('✅ No subscriptions expiring in next 3 days')
    results.passed++
    results.tests.push({ name: 'Expiring Subscriptions', status: 'PASS', count: 0 })
  } else {
    console.log(`⚠️  ${expiringSubs.length} subscriptions expiring soon`)
    console.log('   These users should receive reminder emails')
    expiringSubs.slice(0, 3).forEach(sub => {
      const daysLeft = Math.ceil((new Date(sub.expires_at) - new Date()) / (1000 * 60 * 60 * 24))
      console.log(`   - ${sub.plan_key} expires in ${daysLeft} days`)
    })
    results.warnings++
    results.tests.push({ name: 'Expiring Subscriptions', status: 'WARN', count: expiringSubs.length })
  }

  // Summary
  console.log('\n' + '='.repeat(60))
  console.log('📋 TEST SUMMARY')
  console.log('='.repeat(60))
  console.log(`✅ Passed: ${results.passed}`)
  console.log(`❌ Failed: ${results.failed}`)
  console.log(`⚠️  Warnings: ${results.warnings}`)
  console.log('')

  // Recommendations
  console.log('💡 RECOMMENDATIONS')
  console.log('-'.repeat(60))
  
  const hasWarnings = results.tests.some(t => t.status === 'WARN')
  const hasFailed = results.tests.some(t => t.status === 'FAIL')
  
  if (hasFailed) {
    console.log('❌ CRITICAL: Fix failed tests before deploying')
  }
  
  const missingSettingsTest = results.tests.find(t => t.name === 'Missing Settings')
  if (missingSettingsTest?.count > 0) {
    console.log(`⚠️  Run migration 027 to fix ${missingSettingsTest.count} users without notification settings`)
    console.log('   Command: Apply supabase/migrations-v3/027_fix_notification_settings.sql')
  }
  
  const emailLogsTest = results.tests.find(t => t.name === 'Email Logs')
  if (emailLogsTest?.count === 0) {
    console.log('⚠️  No email logs found - verify cron jobs are running on Vercel')
    console.log('   Check: https://vercel.com/dashboard > Project > Cron Jobs')
  }
  
  const expiringTest = results.tests.find(t => t.name === 'Expiring Subscriptions')
  if (expiringTest?.count > 0) {
    console.log(`⚠️  ${expiringTest.count} subscriptions expiring soon - emails should be sent automatically`)
    console.log('   Monitor Resend dashboard: https://resend.com/emails')
  }
  
  if (!hasWarnings && !hasFailed) {
    console.log('✅ All tests passed! Email system is properly configured.')
  }
  
  console.log('')
}

// Run tests
runTests().catch(error => {
  console.error('❌ Test execution failed:', error)
  process.exit(1)
})
