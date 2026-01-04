'use client'

import { useState } from 'react'
import { Bug, Lightbulb, Sparkles, MessageSquare, PartyPopper } from 'lucide-react'

type FeedbackType = 'bug' | 'feature' | 'improvement' | 'other'

const feedbackIcons = {
  bug: Bug,
  feature: Lightbulb,
  improvement: Sparkles,
  other: MessageSquare,
}

export default function FeedbackPage() {
  const [type, setType] = useState<FeedbackType>('feature')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [email, setEmail] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)

    try {
      const { api } = await import('@/lib/api/client')
      const response = await api.feedback.submit(type, title, description, email || undefined)
      
      if (response.success) {
        setSubmitted(true)
      }
    } catch {
      // Handle error silently
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = () => {
    setType('feature')
    setTitle('')
    setDescription('')
    setEmail('')
    setSubmitted(false)
  }

  if (submitted) {
    return (
      <div className="animate-fade-in flex min-h-[60vh] flex-col items-center justify-center text-center">
        <PartyPopper className="mb-4 h-16 w-16 text-primary" />
        <h1 className="mb-2 text-2xl font-bold text-foreground">Thank you!</h1>
        <p className="mb-6 text-foreground-muted">
          Your feedback has been submitted. We appreciate you taking the time to help us improve.
        </p>
        <button
          onClick={handleReset}
          className="rounded-lg bg-primary px-6 py-2.5 text-white hover:bg-primary-hover"
        >
          Submit Another
        </button>
      </div>
    )
  }

  return (
    <div className="animate-fade-in space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">Feedback</h1>
        <p className="text-foreground-muted">Help us make Daily Habit OS better</p>
      </div>

      {/* Feedback Types */}
      <div className="grid gap-4 sm:grid-cols-4">
        {[
          { value: 'bug', label: 'Bug Report', desc: 'Something broken?' },
          { value: 'feature', label: 'Feature Request', desc: 'New idea?' },
          { value: 'improvement', label: 'Improvement', desc: 'Make it better' },
          { value: 'other', label: 'Other', desc: 'General feedback' },
        ].map((item) => {
          const Icon = feedbackIcons[item.value as FeedbackType]
          return (
            <button
              key={item.value}
              onClick={() => setType(item.value as FeedbackType)}
              className={`rounded-xl border p-4 text-left transition-all ${
                type === item.value
                  ? 'border-primary bg-primary/5'
                  : 'border-border bg-card hover:border-primary/50'
              }`}
            >
              <Icon className="h-6 w-6 text-primary" />
              <p className="mt-2 font-medium text-foreground">{item.label}</p>
              <p className="text-xs text-foreground-muted">{item.desc}</p>
            </button>
          )
        })}
      </div>

      {/* Feedback Form */}
      <form onSubmit={handleSubmit} className="rounded-xl border border-border bg-card p-6">
        <div className="space-y-5">
          {/* Title */}
          <div>
            <label htmlFor="title" className="mb-1.5 block text-sm font-medium text-foreground">
              Title <span className="text-accent-error">*</span>
            </label>
            <input
              id="title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                type === 'bug'
                  ? 'e.g., App crashes when...'
                  : type === 'feature'
                    ? 'e.g., Add dark mode calendar...'
                    : 'Brief summary of your feedback'
              }
              className="w-full rounded-lg border border-border bg-surface px-4 py-2.5 text-foreground placeholder:text-foreground-muted focus:border-primary focus:outline-none"
              required
            />
          </div>

          {/* Description */}
          <div>
            <label htmlFor="description" className="mb-1.5 block text-sm font-medium text-foreground">
              Description <span className="text-accent-error">*</span>
            </label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={
                type === 'bug'
                  ? 'Please describe the bug in detail. What were you doing? What did you expect to happen?'
                  : 'Please describe your feedback in detail...'
              }
              rows={5}
              className="w-full rounded-lg border border-border bg-surface px-4 py-2.5 text-foreground placeholder:text-foreground-muted focus:border-primary focus:outline-none"
              required
            />
          </div>

          {/* Email (optional) */}
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-foreground">
              Email <span className="text-foreground-muted">(optional)</span>
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com"
              className="w-full rounded-lg border border-border bg-surface px-4 py-2.5 text-foreground placeholder:text-foreground-muted focus:border-primary focus:outline-none"
            />
            <p className="mt-1 text-xs text-foreground-muted">
              We&apos;ll only use this to follow up on your feedback
            </p>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={submitting || !title || !description}
            className="w-full rounded-lg bg-primary py-3 font-medium text-white hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? 'Submitting...' : 'Submit Feedback'}
          </button>
        </div>
      </form>

      {/* FAQ */}
      <div className="rounded-xl border border-border bg-card p-6">
        <h2 className="mb-4 font-semibold text-foreground">Frequently Asked Questions</h2>
        <div className="space-y-4">
          {[
            {
              q: 'How long does it take to get a response?',
              a: 'We typically respond within 24-48 hours for bug reports and review feature requests weekly.',
            },
            {
              q: 'Can I track the status of my feedback?',
              a: 'Yes! If you provide your email, we\'ll send you updates when the status changes.',
            },
            {
              q: 'What happens to feature requests?',
              a: 'All feature requests are reviewed by our team and prioritized based on user demand and feasibility.',
            },
          ].map((faq, i) => (
            <div key={i}>
              <p className="font-medium text-foreground">{faq.q}</p>
              <p className="mt-1 text-sm text-foreground-muted">{faq.a}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Contact */}
      <div className="rounded-xl border border-border bg-surface p-6 text-center">
        <p className="text-foreground-muted">
          Need immediate help?{' '}
          <a href="mailto:support@dailyhabitos.online" className="text-primary hover:underline">
            Contact Support
          </a>
        </p>
      </div>
    </div>
  )
}
