/** The emails about an account. */

import { sendLetter as send } from '@/lib/email'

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
