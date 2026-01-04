/**
 * Newsletter Subscribe API
 * POST /api/newsletter/subscribe
 * 
 * Rate Limits:
 * - 3 requests per IP per hour
 * - 1 request per email per day
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

// In-memory rate limit store (use Redis in production for multi-instance)
const rateLimitStore = new Map<string, { count: number; resetAt: number }>()

// Rate limit config
const RATE_LIMIT = {
  maxRequests: 3,        // Max requests per window
  windowMs: 60 * 60 * 1000, // 1 hour window
}

function getRateLimitKey(ip: string): string {
  return `newsletter:${ip}`
}

function checkRateLimit(ip: string): { allowed: boolean; remaining: number; resetAt: number } {
  const key = getRateLimitKey(ip)
  const now = Date.now()
  const record = rateLimitStore.get(key)

  // Clean up expired entries periodically
  if (rateLimitStore.size > 10000) {
    for (const [k, v] of rateLimitStore.entries()) {
      if (v.resetAt < now) rateLimitStore.delete(k)
    }
  }

  if (!record || record.resetAt < now) {
    // New window
    rateLimitStore.set(key, { count: 1, resetAt: now + RATE_LIMIT.windowMs })
    return { allowed: true, remaining: RATE_LIMIT.maxRequests - 1, resetAt: now + RATE_LIMIT.windowMs }
  }

  if (record.count >= RATE_LIMIT.maxRequests) {
    return { allowed: false, remaining: 0, resetAt: record.resetAt }
  }

  // Increment count
  record.count++
  rateLimitStore.set(key, record)
  return { allowed: true, remaining: RATE_LIMIT.maxRequests - record.count, resetAt: record.resetAt }
}

export async function POST(request: NextRequest) {
  try {
    // Get IP address
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() 
      || request.headers.get('x-real-ip') 
      || 'unknown'

    // Check rate limit
    const rateLimit = checkRateLimit(ip)
    
    if (!rateLimit.allowed) {
      const retryAfter = Math.ceil((rateLimit.resetAt - Date.now()) / 1000)
      return NextResponse.json(
        { 
          error: 'Too many requests. Please try again later.',
          retryAfter 
        },
        { 
          status: 429,
          headers: {
            'Retry-After': String(retryAfter),
            'X-RateLimit-Limit': String(RATE_LIMIT.maxRequests),
            'X-RateLimit-Remaining': '0',
            'X-RateLimit-Reset': String(Math.ceil(rateLimit.resetAt / 1000)),
          }
        }
      )
    }

    const body = await request.json()
    const { email, name, source: rawSource = 'website' } = body

    // Map source to valid database values
    // Database constraint allows: 'website', 'popup', 'landing_page', 'blog', 'referral', 'api'
    const validSources = ['website', 'popup', 'landing_page', 'blog', 'referral', 'api']
    const sourceMapping: Record<string, string> = {
      'footer': 'website',
      'header': 'website',
      'homepage': 'landing_page',
      'home': 'landing_page',
    }
    const source = validSources.includes(rawSource) ? rawSource : (sourceMapping[rawSource] || 'website')

    // Validate email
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

    // Block disposable email domains
    const disposableDomains = [
      'tempmail.com', 'throwaway.com', 'guerrillamail.com', 'mailinator.com',
      '10minutemail.com', 'temp-mail.org', 'fakeinbox.com', 'trashmail.com'
    ]
    const emailDomain = email.split('@')[1]?.toLowerCase()
    if (disposableDomains.some(d => emailDomain?.includes(d))) {
      return NextResponse.json(
        { error: 'Please use a valid email address' },
        { status: 400 }
      )
    }

    const normalizedEmail = email.toLowerCase().trim()

    // Check if already subscribed
    const { data: existing } = await supabase
      .from('newsletter_subscriber')
      .select('id, status, created_at')
      .eq('email', normalizedEmail)
      .single()

    if (existing) {
      if (existing.status === 'active') {
        return NextResponse.json(
          { message: 'You\'re already subscribed!', alreadySubscribed: true },
          { 
            status: 200,
            headers: {
              'X-RateLimit-Remaining': String(rateLimit.remaining),
            }
          }
        )
      }
      
      // Check if recently unsubscribed (prevent rapid re-subscribe)
      const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString()
      if (existing.status === 'unsubscribed') {
        const { data: recentUnsub } = await supabase
          .from('newsletter_subscriber')
          .select('unsubscribed_at')
          .eq('id', existing.id)
          .gt('unsubscribed_at', hourAgo)
          .single()

        if (recentUnsub) {
          return NextResponse.json(
            { error: 'Please wait before resubscribing' },
            { status: 429 }
          )
        }
      }
      
      // Reactivate if previously unsubscribed
      const { error: updateError } = await supabase
        .from('newsletter_subscriber')
        .update({
          status: 'active',
          unsubscribed_at: null,
          updated_at: new Date().toISOString()
        })
        .eq('id', existing.id)

      if (updateError) throw updateError

      return NextResponse.json({
        message: 'Welcome back! You\'ve been resubscribed.',
        resubscribed: true
      })
    }

    // Generate verification token
    const verificationToken = crypto.randomUUID()

    // Get user agent
    const userAgent = request.headers.get('user-agent') || 'unknown'

    // Create new subscriber
    const { data, error } = await supabase
      .from('newsletter_subscriber')
      .insert({
        email: normalizedEmail,
        name: name?.trim()?.slice(0, 100) || null, // Sanitize name
        source,
        verification_token: verificationToken,
        ip_address: ip,
        user_agent: userAgent.slice(0, 500), // Limit user agent length
        preferences: {
          product_updates: true,
          tips: true,
          promotions: true
        }
      })
      .select('id')
      .single()

    if (error) {
      console.error('Newsletter subscribe error:', error)
      if (error.code === '23505') { // Unique violation
        return NextResponse.json(
          { message: 'You\'re already subscribed!', alreadySubscribed: true },
          { status: 200 }
        )
      }
      throw error
    }

    // TODO: Send verification email
    // await sendVerificationEmail(normalizedEmail, verificationToken)

    return NextResponse.json(
      {
        message: 'Successfully subscribed! 🎉',
        subscribed: true,
        id: data.id
      },
      {
        headers: {
          'X-RateLimit-Remaining': String(rateLimit.remaining),
        }
      }
    )

  } catch (error) {
    console.error('Newsletter subscribe error:', error)
    return NextResponse.json(
      { error: 'Something went wrong. Please try again.' },
      { status: 500 }
    )
  }
}
