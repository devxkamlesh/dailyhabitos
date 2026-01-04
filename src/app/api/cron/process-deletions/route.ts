/**
 * Account Deletion Processing Cron Job
 * POST /api/cron/process-deletions - Process scheduled account deletions
 * 
 * Should be called by external cron service
 * Recommended: Run daily at 2 AM (low traffic time)
 * 
 * Process:
 * 1. Find deletion requests past their scheduled date
 * 2. Delete all user data from all tables
 * 3. Delete Supabase auth user
 * 4. Mark request as completed
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { env } from '@/lib/config/env'

function getServiceClient() {
  return createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY || env.SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

function verifyCronSecret(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET
  if (!secret) return false
  const authHeader = request.headers.get('authorization')
  return authHeader === `Bearer ${secret}`
}

// Tables to delete user data from (in order to respect foreign keys)
const USER_DATA_TABLES = [
  'habit_completions',
  'habit_streaks',
  'habits',
  'focus_sessions',
  'journal_entries',
  'user_achievements',
  'user_badges',
  'user_inventory',
  'user_rewards',
  'user_settings',
  'user_plans',
  'orders',
  'notifications',
  'friend_requests',
  'friendships',
  'profiles',
]

export async function POST(request: NextRequest) {
  if (!verifyCronSecret(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  
  const supabase = getServiceClient()
  const results = {
    processed: 0,
    failed: 0,
    errors: [] as string[],
  }
  
  try {
    const now = new Date().toISOString()
    
    // Find pending deletion requests past their scheduled date
    const { data: pendingDeletions, error: queryError } = await supabase
      .from('deletion_requests')
      .select('id, user_id, scheduled_at')
      .eq('status', 'pending')
      .lte('scheduled_at', now)
      .limit(10) // Process in batches
    
    if (queryError) {
      console.error('Failed to query deletion requests:', queryError)
      return NextResponse.json({
        success: false,
        error: 'Query failed',
        results,
      }, { status: 500 })
    }
    
    if (!pendingDeletions || pendingDeletions.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No pending deletions',
        results,
      })
    }
    
    console.log(`Processing ${pendingDeletions.length} account deletions`)
    
    for (const deletion of pendingDeletions) {
      try {
        await processUserDeletion(supabase, deletion.user_id, deletion.id)
        results.processed++
      } catch (error) {
        results.failed++
        results.errors.push(`User ${deletion.user_id}: ${error instanceof Error ? error.message : 'Unknown error'}`)
        
        // Mark as failed
        await supabase
          .from('deletion_requests')
          .update({ 
            status: 'failed',
            error_message: error instanceof Error ? error.message : 'Unknown error',
            updated_at: new Date().toISOString(),
          })
          .eq('id', deletion.id)
      }
    }
    
    console.log(`Deletion processing complete: ${results.processed} processed, ${results.failed} failed`)
    
    return NextResponse.json({
      success: true,
      results,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Deletion processing error:', error)
    return NextResponse.json({
      success: false,
      error: 'Processing failed',
      results,
    }, { status: 500 })
  }
}

async function processUserDeletion(
  supabase: ReturnType<typeof getServiceClient>,
  userId: string,
  requestId: string
) {
  console.log(`Deleting user ${userId}...`)
  
  // Delete from all user data tables
  for (const table of USER_DATA_TABLES) {
    const { error } = await supabase
      .from(table)
      .delete()
      .eq('user_id', userId)
    
    if (error) {
      // Log but continue - some tables might not have data
      console.warn(`Failed to delete from ${table} for user ${userId}:`, error.message)
    }
  }
  
  // Delete the auth user (this is permanent)
  const { error: authError } = await supabase.auth.admin.deleteUser(userId)
  
  if (authError) {
    throw new Error(`Failed to delete auth user: ${authError.message}`)
  }
  
  // Mark deletion request as completed
  await supabase
    .from('deletion_requests')
    .update({
      status: 'completed',
      completed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', requestId)
  
  console.log(`User ${userId} deleted successfully`)
}

export async function GET(request: NextRequest) {
  return POST(request)
}
