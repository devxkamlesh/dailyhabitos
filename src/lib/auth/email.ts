/** The emails about an account. */

import { sendEmail } from '@/lib/email'

interface Letter {
  subject: string
  title: string
  /** One string for each paragraph. Nothing a person typed goes in here, so nothing needs escaping. */
  body: string[]
  button?: { label: string; path: string }
}

const appUrl = () => process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, '') || 'http://localhost:3000'

/** Styles are on the elements because many email apps drop style sheets. */
export function render({ title, body, button }: Letter): { html: string; text: string } {
  const link = button && appUrl() + button.path
  const p = (text: string, style = '') => `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#3f4654;${style}">${text}</p>`
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title}</title></head>
<body style="margin:0;background:#f4f6f9;padding:32px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif">
<div style="max-width:480px;margin:0 auto;background:#ffffff;border:1px solid #e2e6ec;border-radius:16px;padding:32px">
<p style="margin:0 0 24px;font-size:16px;font-weight:700;color:#2563eb">Habitos</p>
<h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;color:#111827">${title}</h1>
${body.map((text) => p(text)).join('\n')}
${link ? `<p style="margin:24px 0"><a href="${link}" style="display:inline-block;background:#2563eb;color:#ffffff;font-size:16px;font-weight:600;text-decoration:none;padding:12px 24px;border-radius:12px">${button.label}</a></p>
${p(`If the button does not work, open this link:<br><a href="${link}" style="color:#2563eb;word-break:break-all">${link}</a>`, 'font-size:13px;margin:0;color:#6b7280')}` : ''}
</div></body></html>`
  return { html, text: [title, ...body, ...(link ? [`${button.label}: ${link}`] : [])].join('\n\n') }
}

const send = (to: string, letter: Letter) => sendEmail({ to, subject: letter.subject, ...render(letter) })

/** Dates in emails are in UTC and say so, because an email is read anywhere. */
const longDate = (date: Date) =>
  `${date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })} (UTC)`

export const sendVerificationEmail = (to: string, token: string) => send(to, {
  subject: 'Confirm your email for Habitos',
  title: 'Confirm your email',
  body: ['This shows us that the address is yours, so you can always get back into your account.', 'The link works for 24 hours. If you did not sign up, ignore this email.'],
  button: { label: 'Confirm email', path: `/verify?token=${encodeURIComponent(token)}` },
})

export const sendPasswordResetEmail = (to: string, token: string) => send(to, {
  subject: 'Reset your Habitos password',
  title: 'Choose a new password',
  body: ['The link works once, for 30 minutes.', 'If you did not ask for this, ignore this email. Your password stays the same.'],
  button: { label: 'Choose a new password', path: `/reset-password?token=${encodeURIComponent(token)}` },
})

export const sendPasswordChangedEmail = (to: string) => send(to, {
  subject: 'Your Habitos password was changed',
  title: 'Your password was changed',
  body: ['Your other devices have been logged out.', 'If this was not you, reset your password now.'],
  button: { label: 'Reset password', path: '/forgot-password' },
})

export const sendTwoStepEmail = (to: string, on: boolean) => send(to, {
  subject: `Two-step login is ${on ? 'on' : 'off'} for Habitos`,
  title: `Two-step login is ${on ? 'on' : 'off'}`,
  body: [
    on ? 'From now on, logging in also needs a code from your authenticator app.' : 'Logging in no longer needs a code from your authenticator app.',
    'If this was not you, change your password now.',
  ],
  button: { label: 'Open security settings', path: '/settings?section=security' },
})

export const sendDeletionScheduledEmail = (to: string, when: Date) => send(to, {
  subject: 'Your Habitos account will be deleted',
  title: 'Your account will be deleted',
  body: [
    `Everything in your account will be deleted on ${longDate(when)}. After that it cannot be brought back.`,
    'Changed your mind? Log in before then and choose “Keep my account”. If you did not ask for this, do that and change your password.',
  ],
  button: { label: 'Keep my account', path: '/settings?section=data' },
})

export const sendDeletedEmail = (to: string) => send(to, {
  subject: 'Your Habitos account has been deleted',
  title: 'Your account has been deleted',
  body: ['Your habits, journal and settings are gone, as you asked. This is the last email we will send you.'],
})
