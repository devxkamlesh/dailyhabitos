/**
 * Publish Scheduled Blog Posts API
 * POST /api/blog/publish-scheduled - Publish posts that are due
 * 
 * This endpoint should be called by a cron job every minute
 * You can set up a cron job in Vercel, or use Supabase Edge Functions
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { env } from '@/lib/config/env'

export async function POST(request: NextRequest) {
  try {
    // Verify cron secret (optional but recommended)
    const authHeader = request.headers.get('authorization')
    const cronSecret = process.env.CRON_SECRET
    
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const supabase = createClient(
      env.SUPABASE_URL,
      env.SUPABASE_SERVICE_KEY || env.SUPABASE_ANON_KEY,
      { auth: { autoRefreshToken: false, persistSession: false } }
    )

    // Find and publish scheduled posts that are due
    const now = new Date().toISOString()
    
    const { data: postsToPublish, error: fetchError } = await supabase
      .from('blog_post')
      .select('id, slug, title, scheduled_at')
      .eq('status', 'scheduled')
      .lte('scheduled_at', now)
      .not('scheduled_at', 'is', null)

    if (fetchError) {
      console.error('Error fetching scheduled posts:', fetchError)
      return NextResponse.json({ success: false, error: 'Failed to fetch scheduled posts' }, { status: 500 })
    }

    if (!postsToPublish || postsToPublish.length === 0) {
      return NextResponse.json({ 
        success: true, 
        message: 'No posts to publish',
        published: 0 
      })
    }

    // Publish each post
    const postIds = postsToPublish.map(p => p.id)
    
    const { error: updateError } = await supabase
      .from('blog_post')
      .update({
        status: 'published',
        published_at: now,
        updated_at: now,
      })
      .in('id', postIds)

    if (updateError) {
      console.error('Error publishing posts:', updateError)
      return NextResponse.json({ success: false, error: 'Failed to publish posts' }, { status: 500 })
    }

    console.log(`Published ${postsToPublish.length} scheduled posts:`, postsToPublish.map(p => p.slug))

    return NextResponse.json({
      success: true,
      message: `Published ${postsToPublish.length} post(s)`,
      published: postsToPublish.length,
      posts: postsToPublish.map(p => ({ slug: p.slug, title: p.title })),
    })
  } catch (error) {
    console.error('Publish scheduled posts error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

// Also support GET for easy testing
export async function GET(request: NextRequest) {
  return POST(request)
}
