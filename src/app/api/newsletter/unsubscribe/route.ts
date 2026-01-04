/**
 * Newsletter Unsubscribe API
 * POST /api/newsletter/unsubscribe
 * GET /api/newsletter/unsubscribe?email=xxx&token=xxx (for email links)
 * 
 * Rate Limits:
 * - 5 requests per IP per hour
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

// In-memory rate limit store
const rateLimitStore = new Map<string, { count: number; resetAt: number }>()

const RATE_LIMIT = {
  maxRequests: 5,
  windowMs: 60 * 60 * 1000, // 1 hour
}

function checkRateLimit(ip: string): { allowed: boolean; remaining: number; resetAt: number } {
  const key = `unsub:${ip}`
  const now = Date.now()
  const record = rateLimitStore.get(key)

  if (!record || record.resetAt < now) {
    rateLimitStore.set(key, { count: 1, resetAt: now + RATE_LIMIT.windowMs })
    return { allowed: true, remaining: RATE_LIMIT.maxRequests - 1, resetAt: now + RATE_LIMIT.windowMs }
  }

  if (record.count >= RATE_LIMIT.maxRequests) {
    return { allowed: false, remaining: 0, resetAt: record.resetAt }
  }

  record.count++
  return { allowed: true, remaining: RATE_LIMIT.maxRequests - record.count, resetAt: record.resetAt }
}

// GET - Unsubscribe via email link
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const email = searchParams.get('email')
  const token = searchParams.get('token')

  if (!email) {
    return NextResponse.redirect(new URL('/unsubscribe?error=invalid', request.url))
  }

  const normalizedEmail = email.toLowerCase().trim()

  // Verify token if provided
  if (token) {
    const { data: subscriber } = await supabase
      .from('newsletter_subscriber')
      .select('id, verification_token')
      .eq('email', normalizedEmail)
      .single()

    if (!subscriber || subscriber.verification_token !== token) {
      return NextResponse.redirect(new URL('/unsubscribe?error=invalid_token', request.url))
    }
  }

  // Unsubscribe
  const { error } = await supabase
    .from('newsletter_subscriber')
    .update({
      status: 'unsubscribed',
      unsubscribed_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })
    .eq('email', normalizedEmail)

  if (error) {
    return NextResponse.redirect(new URL('/unsubscribe?error=failed', request.url))
  }

  return NextResponse.redirect(new URL('/unsubscribe?success=true', request.url))
}

// POST - Unsubscribe via API
export async function POST(request: NextRequest) {
  try {
    // Get IP and check rate limit
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() 
      || request.headers.get('x-real-ip') 
      || 'unknown'

    const rateLimit = checkRateLimit(ip)
    
    if (!rateLimit.allowed) {
      const retryAfter = Math.ceil((rateLimit.resetAt - Date.now()) / 1000)
      return NextResponse.json(
        { error: 'Too many requests. Please try again later.', retryAfter },
        { 
          status: 429,
          headers: { 'Retry-After': String(retryAfter) }
        }
      )
    }

    const body = await request.json()
    const { email } = body

    if (!email || typeof email !== 'string') {
      return NextResponse.json(
        { error: 'Email is required' },
        { status: 400 }
      )
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: 'Please enter a valid email address' },
        { status: 400 }
      )
    }

    const normalizedEmail = email.toLowerCase().trim()

    // Check if subscriber exists
    const { data: existing } = await supabase
      .from('newsletter_subscriber')
      .select('id, status')
      .eq('email', normalizedEmail)
      .single()

    if (!existing) {
      // Don't reveal if email exists or not for privacy
      return NextResponse.json({
        message: 'If this email was subscribed, it has been unsubscribed.',
        unsubscribed: true
      })
    }

    if (existing.status === 'unsubscribed') {
      return NextResponse.json({
        message: 'This email is already unsubscribed.',
        alreadyUnsubscribed: true
      })
    }

    // Unsubscribe
    const { error } = await supabase
      .from('newsletter_subscriber')
      .update({
        status: 'unsubscribed',
        unsubscribed_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('id', existing.id)

    if (error) throw error

    return NextResponse.json({
      message: 'Successfully unsubscribed. We\'re sorry to see you go!',
      unsubscribed: true
    })

  } catch (error) {
    console.error('Newsletter unsubscribe error:', error)
    return NextResponse.json(
      { error: 'Something went wrong. Please try again.' },
      { status: 500 }
    )
  }
}
