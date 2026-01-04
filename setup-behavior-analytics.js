#!/usr/bin/env node

/**
 * Behavior Analytics Setup Script
 * 
 * This script helps set up the behavior analytics system by:
 * 1. Checking if migration is applied
 * 2. Creating sample data if needed
 * 3. Generating initial analytics
 * 
 * Usage: node setup-behavior-analytics.js [USER_ID]
 */

const { createClient } = require('@supabase/supabase-js')
require('dotenv').config({ path: '.env.local' })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase environment variables')
  console.error('Make sure NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set in .env.local')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey)

async function checkMigrationStatus() {
  console.log('🔍 Checking migration status...')
  
  const { data: tables, error: tablesError } = await supabase
    .from('information_schema.tables')
    .select('table_name')
    .eq('table_schema', 'public')
    .in('table_name', ['user_behavior_analytics', 'user_engagement_events', 'user_behavior_insights'])
  
  if (tablesError) {
    console.error('❌ Error checking tables:', tablesError.message)
    return false
  }
  
  const requiredTables = ['user_behavior_analytics', 'user_engagement_events', 'user_behavior_insights']
  const existingTables = tables?.map(t => t.table_name) || []
  const missingTables = requiredTables.filter(t => !existingTables.includes(t))
  
  if (missingTables.length > 0) {
    console.error('❌ Missing tables:', missingTables.join(', '))
    console.error('Please run: npx supabase db reset')
    return false
  }
  
  console.log('✅ All required tables exist')
  return true
}

async function checkUser(userId) {
  console.log(`🔍 Checking user ${userId}...`)
  
  const { data: user, error } = await supabase
    .from('user')
    .select('id, email')
    .eq('id', userId)
    .single()
  
  if (error || !user) {
    console.error('❌ User not found:', userId)
    return false
  }
  
  console.log(`✅ User found: ${user.email}`)
  return true
}

async function createSampleData(userId) {
  console.log('📝 Creating sample data...')
  
  // Create sample habit
  const { data: habit, error: habitError } = await supabase
    .from('habit')
    .insert({
      user_id: userId,
      name: 'Sample Analytics Habit',
      category: 'health',
      frequency: 'daily',
      is_active: true
    })
    .select()
    .single()
  
  if (habitError && !habitError.message.includes('duplicate')) {
    console.error('❌ Error creating habit:', habitError.message)
    return false
  }
  
  // Create sample completion
  if (habit) {
    await supabase
      .from('habit_completion')
      .insert({
        user_id: userId,
        habit_id: habit.id,
        completion_date: new Date().toISOString().split('T')[0]
      })
  }
  
  // Create sample API logs
  const apiLogs = [
    { endpoint: '/api/heartbeat', method: 'HEARTBEAT', status_code: 200, response_time: 50 },
    { endpoint: '/api/habits', method: 'GET', status_code: 200, response_time: 120 },
    { endpoint: '/api/habits/complete', method: 'POST', status_code: 200, response_time: 200 }
  ]
  
  for (const log of apiLogs) {
    await supabase
      .from('api_logs')
      .insert({
        user_id: userId,
        ...log,
        created_at: new Date().toISOString()
      })
  }
  
  console.log('✅ Sample data created')
  return true
}

async function generateAnalytics(userId) {
  console.log('🧠 Generating analytics...')
  
  const { data, error } = await supabase.rpc('calculate_user_behavior_analytics', {
    target_user_id: userId,
    target_date: new Date().toISOString().split('T')[0]
  })
  
  if (error) {
    console.error('❌ Error generating analytics:', error.message)
    return false
  }
  
  // Check if analytics were created
  const { data: analytics, error: fetchError } = await supabase
    .from('user_behavior_analytics')
    .select('*')
    .eq('user_id', userId)
    .order('analysis_date', { ascending: false })
    .limit(1)
    .single()
  
  if (fetchError || !analytics) {
    console.error('❌ Analytics not found after generation')
    return false
  }
  
  console.log('✅ Analytics generated successfully!')
  console.log(`   Engagement Score: ${analytics.engagement_score}%`)
  console.log(`   Consistency Score: ${analytics.consistency_score}%`)
  console.log(`   Churn Probability: ${analytics.churn_probability}%`)
  
  return true
}

async function main() {
  const userId = process.argv[2]
  
  if (!userId) {
    console.error('❌ Please provide a user ID')
    console.error('Usage: node setup-behavior-analytics.js [USER_ID]')
    process.exit(1)
  }
  
  console.log('🚀 Setting up Behavior Analytics...\n')
  
  try {
    // Check migration
    const migrationOk = await checkMigrationStatus()
    if (!migrationOk) {
      process.exit(1)
    }
    
    // Check user exists
    const userExists = await checkUser(userId)
    if (!userExists) {
      process.exit(1)
    }
    
    // Create sample data
    await createSampleData(userId)
    
    // Generate analytics
    const analyticsOk = await generateAnalytics(userId)
    if (!analyticsOk) {
      process.exit(1)
    }
    
    console.log('\n🎉 Behavior Analytics setup complete!')
    console.log(`Visit: http://localhost:3000/admin/users/${userId}`)
    console.log('Click the "Behavior Analytics" tab to view the results.')
    
  } catch (error) {
    console.error('❌ Setup failed:', error.message)
    process.exit(1)
  }
}

main()