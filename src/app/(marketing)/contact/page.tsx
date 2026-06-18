'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  Mail,
  MessageSquare,
  MapPin,
  Clock,
  Send,
  CheckCircle2,
  Loader2,
  Twitter,
  Github,
  Linkedin,
  HelpCircle,
  Briefcase,
  Bug,
  ArrowRight,
  Sparkles,
} from 'lucide-react'

const contactReasons = [
  { value: 'general', label: 'General', icon: MessageSquare },
  { value: 'support', label: 'Support', icon: HelpCircle },
  { value: 'business', label: 'Partnership', icon: Briefcase },
  { value: 'bug', label: 'Report a Bug', icon: Bug },
  { value: 'feedback', label: 'Feedback', icon: Sparkles },
]

const infoCards = [
  {
    icon: Mail,
    title: 'Email us',
    value: 'hello@dailyhabitos.online',
    href: 'mailto:hello@dailyhabitos.online',
    note: 'Best for detailed questions',
  },
  {
    icon: Clock,
    title: 'Response time',
    value: 'Within 24–48 hours',
    note: 'Mon–Fri, every message read',
  },
  {
    icon: MapPin,
    title: 'Where we are',
    value: 'Remote-first, worldwide',
    note: 'Building from everywhere',
  },
]

const socialLinks = [
  { icon: Twitter, href: 'https://twitter.com/dailyhabitos', label: 'Twitter' },
  { icon: Github, href: 'https://github.com/dailyhabitos', label: 'GitHub' },
  { icon: Linkedin, href: 'https://linkedin.com/company/dailyhabitos', label: 'LinkedIn' },
]

const quickLinks = [
  { label: 'Help Center', href: '/help' },
  { label: 'Documentation', href: '/docs' },
  { label: 'Feature Requests', href: '/roadmap' },
  { label: 'Careers', href: '/careers' },
]

export default function ContactPage() {
  const [formData, setFormData] = useState({ name: '', email: '', reason: 'general', message: '' })
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setStatus('loading')
    setError('')

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      if (res.ok) {
        setStatus('success')
      } else {
        const data = await res.json().catch(() => ({}))
        setError(data.error || 'Failed to send your message. Please try again.')
        setStatus('error')
      }
    } catch {
      setError('Something went wrong. Please try again.')
      setStatus('error')
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden px-4 py-20">
      {/* background */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-grid mask-radial-faded opacity-40" />
        <div className="absolute left-1/2 top-[-10%] h-[28rem] w-[28rem] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(139,92,246,0.16),transparent_60%)] blur-2xl" />
      </div>

      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3.5 py-1.5 text-xs font-medium text-foreground-muted backdrop-blur">
            <span className="size-1.5 rounded-full bg-gradient-brand" />
            Contact us
          </span>
          <h1 className="mt-6 text-balance text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            Let&apos;s <span className="text-gradient-brand">talk</span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-pretty text-lg leading-relaxed text-foreground-muted">
            Questions, feedback, or partnership ideas—our team reads every message and would love to hear from you.
          </p>
        </div>

        <div className="mt-14 grid gap-6 lg:grid-cols-5">
          {/* Left: info */}
          <div className="space-y-4 lg:col-span-2">
            {infoCards.map((card) => (
              <div
                key={card.title}
                className="flex items-start gap-4 rounded-2xl border border-border bg-card p-5 transition-colors hover:border-border-hover"
              >
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-gradient-brand text-white shadow-lg shadow-brand/20">
                  <card.icon className="size-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground">{card.title}</p>
                  {card.href ? (
                    <a href={card.href} className="block truncate text-sm text-brand hover:underline">
                      {card.value}
                    </a>
                  ) : (
                    <p className="truncate text-sm text-foreground">{card.value}</p>
                  )}
                  <p className="mt-0.5 text-xs text-foreground-muted">{card.note}</p>
                </div>
              </div>
            ))}

            {/* social + quick links */}
            <div className="rounded-2xl border border-border bg-card p-5">
              <p className="mb-3 text-sm font-semibold text-foreground">Follow along</p>
              <div className="mb-5 flex gap-2">
                {socialLinks.map((s) => (
                  <a
                    key={s.label}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={s.label}
                    className="grid size-10 place-items-center rounded-xl border border-border text-foreground-muted transition-colors hover:border-brand/40 hover:text-foreground"
                  >
                    <s.icon className="size-5" />
                  </a>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {quickLinks.map((q) => (
                  <Link
                    key={q.href}
                    href={q.href}
                    className="group inline-flex items-center gap-1.5 text-sm text-foreground-muted transition-colors hover:text-foreground"
                  >
                    <ArrowRight className="size-3.5 text-brand transition-transform group-hover:translate-x-0.5" />
                    {q.label}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* Right: form */}
          <div className="lg:col-span-3">
            <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
              {status === 'success' ? (
                <div className="flex flex-col items-center py-12 text-center">
                  <span className="grid size-16 place-items-center rounded-full bg-accent-success/15">
                    <CheckCircle2 className="size-9 text-accent-success" />
                  </span>
                  <h3 className="mt-6 text-2xl font-bold text-foreground">Message sent!</h3>
                  <p className="mt-2 max-w-sm text-foreground-muted">
                    Thanks for reaching out. We&apos;ll get back to you within 24–48 hours.
                  </p>
                  <button
                    onClick={() => {
                      setStatus('idle')
                      setFormData({ name: '', email: '', reason: 'general', message: '' })
                    }}
                    className="mt-6 inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-border-hover"
                  >
                    Send another message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="Name">
                      <input
                        type="text"
                        required
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="Your name"
                        className={inputClass}
                      />
                    </Field>
                    <Field label="Email">
                      <input
                        type="email"
                        required
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="you@example.com"
                        className={inputClass}
                      />
                    </Field>
                  </div>

                  <Field label="What's this about?">
                    <div className="flex flex-wrap gap-2">
                      {contactReasons.map((reason) => {
                        const active = formData.reason === reason.value
                        return (
                          <button
                            key={reason.value}
                            type="button"
                            onClick={() => setFormData({ ...formData, reason: reason.value })}
                            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition-all ${
                              active
                                ? 'border-brand/50 bg-brand/10 text-brand'
                                : 'border-border bg-surface text-foreground-muted hover:border-border-hover hover:text-foreground'
                            }`}
                          >
                            <reason.icon className="size-4" />
                            {reason.label}
                          </button>
                        )
                      })}
                    </div>
                  </Field>

                  <Field label="Message">
                    <textarea
                      required
                      rows={5}
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      placeholder="Tell us how we can help..."
                      className={`${inputClass} resize-none`}
                    />
                  </Field>

                  {status === 'error' && error ? (
                    <p className="text-sm text-accent-error">{error}</p>
                  ) : null}

                  <button
                    type="submit"
                    disabled={status === 'loading'}
                    className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-brand text-sm font-semibold text-white shadow-lg shadow-brand/25 transition-transform hover:-translate-y-0.5 disabled:opacity-60 disabled:hover:translate-y-0"
                  >
                    {status === 'loading' ? (
                      <>
                        <Loader2 className="size-5 animate-spin" /> Sending...
                      </>
                    ) : (
                      <>
                        <Send className="size-4" /> Send message
                      </>
                    )}
                  </button>
                  <p className="text-center text-xs text-foreground-muted">
                    We&apos;ll never share your email. Read our{' '}
                    <Link href="/privacy" className="text-brand hover:underline">
                      Privacy Policy
                    </Link>
                    .
                  </p>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

const inputClass =
  'w-full rounded-xl border border-border bg-surface px-4 py-3 text-foreground placeholder:text-foreground-muted transition-colors focus:border-brand/50 focus:outline-none focus:ring-2 focus:ring-brand/30'

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-foreground">{label}</label>
      {children}
    </div>
  )
}
