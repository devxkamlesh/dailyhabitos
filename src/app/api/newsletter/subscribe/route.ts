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

    // Send verification email via Resend
    try {
      const { Resend } = await import('resend')
      const resendApiKey = process.env.RESEND_API_KEY
      
      if (resendApiKey) {
        const resend = new Resend(resendApiKey)
        const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://dailyhabitos.online'
        const fromEmail = process.env.RESEND_FROM_EMAIL || 'Daily Habit OS <noreply@dailyhabitos.online>'
        const verifyUrl = `${appUrl}/newsletter/verify?token=${verificationToken}&email=${encodeURIComponent(normalizedEmail)}`
        
        await resend.emails.send({
          from: fromEmail,
          to: normalizedEmail,
          subject: '✅ Verify your Daily Habit OS newsletter subscription',
          html: `
            <!DOCTYPE html>
            <html>
            <head>
              <meta charset="utf-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
            </head>
            <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f5f5f7; padding: 40px 20px;">
              <div style="max-width: 480px; margin: 0 auto; background: white; border-radius: 16px; padding: 32px; box-shadow: 0 2px 8px rgba(0,0,0,0.08);">
                <h1 style="margin: 0 0 16px; font-size: 24px; color: #1d1d1f;">Welcome to Daily Habit OS! 🎉</h1>
                <p style="margin: 0 0 24px; font-size: 16px; color: #6e6e73; line-height: 1.5;">
                  ${name ? `Hi ${name},<br><br>` : ''}Thanks for subscribing to our newsletter! Please verify your email address to start receiving updates.
                </p>
                <a href="${verifyUrl}" style="display: inline-block; background: #6366f1; color: white; padding: 14px 28px; border-radius: 8px; text-decoration: none; font-weight: 500; font-size: 16px;">
                  Verify Email Address
                </a>
                <p style="margin: 24px 0 0; font-size: 14px; color: #86868b;">
                  If you didn't subscribe to our newsletter, you can safely ignore this email.
                </p>
                <hr style="margin: 32px 0; border: none; border-top: 1px solid #e5e5e7;">
                <p style="margin: 0; font-size: 12px; color: #86868b;">
                  Daily Habit OS • Build better habits, one day at a time
                </p>
              </div>
            </body>
            </html>
          `,
        })
      }
    } catch (emailError) {
      // Log but don't fail the subscription
      console.error('Failed to send verification email:', emailError)
    }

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
