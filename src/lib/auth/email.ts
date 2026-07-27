/**
 * Transactional auth emails
 *
 * Supabase used to send these. Now the app owns them, which also means the app
 * owns the failure mode: if RESEND_API_KEY is unset, `sendEmailNotification`
 * warns and returns unsuccessfully rather than throwing.
 *
 * The callers deliberately ignore that result. A reset endpoint that reported
 * "email failed" would confirm the address exists, and one that returned 500
 * would do the same by omission. So delivery problems are logged server-side and
 * the user always sees the same neutral message.
 *
 * In development, with no API key configured, the link is printed to the server
 * console so the flow is still testable end to end.
 */

import { sendEmailNotification } from '@/lib/notifications/service'

function appUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, '') || 'http://localhost:3000'
}

/** Minimal inline-styled shell. Email clients ignore <style> blocks and classes. */
function layout(heading: string, body: string, cta: { href: string; label: string }): string {
  return `
<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:#0f1115;padding:32px 16px;">
  <div style="max-width:520px;margin:0 auto;background:#171a21;border:1px solid #262a33;border-radius:16px;padding:32px;">
    <p style="margin:0 0 24px;font-size:18px;font-weight:600;color:#f4f5f7;">Daily Habit OS</p>
    <h1 style="margin:0 0 12px;font-size:20px;font-weight:600;color:#f4f5f7;">${heading}</h1>
    <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#a1a7b3;">${body}</p>
    <a href="${cta.href}"
       style="display:inline-block;padding:12px 20px;border-radius:10px;background:#6366f1;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;">
      ${cta.label}
    </a>
    <p style="margin:24px 0 0;font-size:12px;line-height:1.6;color:#6b7280;">
      If the button does not work, paste this link into your browser:<br>
      <span style="color:#8b93a1;word-break:break-all;">${cta.href}</span>
    </p>
  </div>
</div>`.trim()
}

function logFallback(kind: string, link: string): void {
  if (!process.env.RESEND_API_KEY) {
    console.warn(`[auth-email] RESEND_API_KEY not set. ${kind} link for manual use:\n${link}`)
  }
}

export async function sendPasswordResetEmail(to: string, token: string): Promise<void> {
  // encodeURIComponent because the token is base64url and could otherwise be
  // mangled by a query-string parser.
  const link = `${appUrl()}/reset-password?token=${encodeURIComponent(token)}`
  logFallback('Password reset', link)

  await sendEmailNotification(
    to,
    'Reset your Daily Habit OS password',
    layout(
      'Reset your password',
      'Use the link below to choose a new password. It expires in 30 minutes, and works only once. If you did not ask for this, you can ignore this email and nothing will change.',
      { href: link, label: 'Choose a new password' }
    )
  )
}

export async function sendVerificationEmail(to: string, token: string): Promise<void> {
  const link = `${appUrl()}/verify?token=${encodeURIComponent(token)}`
  logFallback('Email verification', link)

  await sendEmailNotification(
    to,
    'Confirm your email for Daily Habit OS',
    layout(
      'Confirm your email',
      'Confirming your address secures your account and lets us send you password resets. The link expires in 24 hours.',
      { href: link, label: 'Confirm email address' }
    )
  )
}
