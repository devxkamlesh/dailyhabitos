/** Sending email through Resend. Server only. */

import { Resend } from 'resend'

export interface Email {
  to: string
  subject: string
  html: string
  text?: string
}

/**
 * Never throws: an account must not fail to be made because an email could not be sent. Without RESEND_API_KEY
 * nothing is sent, and while developing the text is printed instead, so its links can still be used. It is not
 * printed in production, where a reset link in the logs would be a way into the account.
 */
export async function sendEmail({ to, subject, html, text }: Email): Promise<{ success: boolean; error?: string }> {
  const key = process.env.RESEND_API_KEY
  if (!key) {
    if (process.env.NODE_ENV === 'development') console.warn(`\n[email] RESEND_API_KEY is empty, so this was not sent.\nTo: ${to}\n${subject}\n\n${text ?? ''}\n`)
    else console.error(`[email] RESEND_API_KEY is empty, so "${subject}" was not sent.`)
    return { success: false, error: 'Email is not set up' }
  }
  try {
    // The resend.dev address only delivers to the owner of the Resend account.
    const from = process.env.RESEND_FROM_EMAIL || 'Habitos <onboarding@resend.dev>'
    const { error } = await new Resend(key).emails.send({ from, to, subject, html, ...(text && { text }) })
    if (!error) return { success: true }
    console.error(`[email] "${subject}" was not sent: ${error.message}`)
    return { success: false, error: error.message }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'unknown error'
    console.error(`[email] "${subject}" was not sent: ${message}`)
    return { success: false, error: message }
  }
}
