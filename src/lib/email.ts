/** Sending email through Resend. Server only. */

import { Resend } from 'resend'

export interface Email {
  to: string
  subject: string
  html: string
  text?: string
  /** Where an answer goes, when not to the sender. */
  replyTo?: string
}

/** The address on the website, which a person reads. */
export const CONTACT_EMAIL = 'hello@dailyhabitos.online'

/**
 * Never throws: an account must not fail to be made because an email could not be sent. Without RESEND_API_KEY
 * nothing is sent, and while developing the text is printed instead, so its links can still be used. It is not
 * printed in production, where a reset link in the logs would be a way into the account.
 */
export async function sendEmail({ to, subject, html, text, replyTo }: Email): Promise<{ success: boolean; error?: string }> {
  const key = process.env.RESEND_API_KEY
  if (!key) {
    if (process.env.NODE_ENV === 'development') console.warn(`\n[email] RESEND_API_KEY is empty, so this was not sent.\nTo: ${to}\n${subject}\n\n${text ?? ''}\n`)
    else console.error(`[email] RESEND_API_KEY is empty, so "${subject}" was not sent.`)
    return { success: false, error: 'Email is not set up' }
  }
  try {
    // The resend.dev address only delivers to the owner of the Resend account.
    const from = process.env.RESEND_FROM_EMAIL || 'Habitos <onboarding@resend.dev>'
    const { error } = await new Resend(key).emails.send({ from, to, subject, html, ...(text && { text }), ...(replyTo && { replyTo }) })
    if (!error) return { success: true }
    console.error(`[email] "${subject}" was not sent: ${error.message}`)
    return { success: false, error: error.message }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'unknown error'
    console.error(`[email] "${subject}" was not sent: ${message}`)
    return { success: false, error: message }
  }
}

export interface Letter {
  subject: string
  title: string
  /** One string for each paragraph. A new line in it stays a new line. */
  body: string[]
  /** An earlier message, shown smaller at the end. */
  quote?: string
  button?: { label: string; path: string }
  replyTo?: string
}

export const appUrl = () => process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, '') || 'http://localhost:3000'

const escape = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replace(/\r?\n/g, '<br>')

/** Styles are on the elements because many email apps drop style sheets. */
export function render({ title, body, quote, button }: Letter): { html: string; text: string } {
  const link = button && appUrl() + button.path
  const p = (html: string, style = '') => `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#3f4654;${style}">${html}</p>`
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escape(title)}</title></head>
<body style="margin:0;background:#f4f6f9;padding:32px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif">
<div style="max-width:480px;margin:0 auto;background:#ffffff;border:1px solid #e2e6ec;border-radius:16px;padding:32px">
<p style="margin:0 0 24px;font-size:16px;font-weight:700;color:#2563eb">Habitos</p>
<h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;color:#111827">${escape(title)}</h1>
${body.map((text) => p(escape(text))).join('\n')}
${quote ? `<div style="margin:24px 0 0;padding-left:16px;border-left:3px solid #e2e6ec">${p(escape(quote), 'font-size:14px;margin:0;color:#6b7280')}</div>` : ''}
${link ? `<p style="margin:24px 0"><a href="${escape(link)}" style="display:inline-block;background:#2563eb;color:#ffffff;font-size:16px;font-weight:600;text-decoration:none;padding:12px 24px;border-radius:12px">${escape(button.label)}</a></p>
${p(`If the button does not work, open this link:<br><a href="${escape(link)}" style="color:#2563eb;word-break:break-all">${escape(link)}</a>`, 'font-size:13px;margin:0;color:#6b7280')}` : ''}
</div></body></html>`
  const quoted = quote?.split(/\r?\n/).map((line) => `> ${line}`).join('\n')
  return { html, text: [title, ...body, ...(quoted ? [quoted] : []), ...(link ? [`${button.label}: ${link}`] : [])].join('\n\n') }
}

export const sendLetter = (to: string, letter: Letter) =>
  sendEmail({ to, subject: letter.subject, replyTo: letter.replyTo, ...render(letter) })
