'use client'

import { useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { Check, Sparkles, ArrowRight } from 'lucide-react'
import NumberFlow from '@number-flow/react'
import { SectionHeading, containerVariants, itemVariants } from './primitives'
import { cn } from '@/lib/utils/cn'

type Plan = {
  name: string
  tagline: string
  price: { monthly: number; yearly: number }
  href: string
  cta: string
  features: string[]
  popular?: boolean
}

const plans: Plan[] = [
  {
    name: 'Free',
    tagline: 'Everything you need to start',
    price: { monthly: 0, yearly: 0 },
    href: '/signup',
    cta: 'Start Free',
    features: [
      'Unlimited habits & check-ins',
      'Goals, journal & focus timer',
      'Consistency Score™',
      'Friends & leaderboard',
      'Mobile + web sync',
    ],
  },
  {
    name: 'Pro',
    tagline: 'For serious habit builders',
    price: { monthly: 49, yearly: 399 },
    href: '/subscription',
    cta: 'Upgrade to Pro',
    popular: true,
    features: [
      'Everything in Free',
      'Ad-free experience',
      'Advanced analytics dashboard',
      'Custom icons & themes',
      'CSV export · 1.2x XP & coins',
      'Email support',
    ],
  },
  {
    name: 'Premium',
    tagline: 'Maximum power & support',
    price: { monthly: 89, yearly: 719 },
    href: '/subscription',
    cta: 'Go Premium',
    features: [
      'Everything in Pro',
      'JSON export',
      '1.5x XP & coins',
      'Priority support',
      'Early access to new features',
    ],
  },
]

export function PricingSection() {
  const [yearly, setYearly] = useState(false)

  return (
    <section id="pricing" className="relative px-4 py-24 scroll-mt-20 sm:py-28">
      <div className="mx-auto max-w-6xl">
        <SectionHeading
          eyebrow="Pricing"
          title="Simple, transparent pricing"
          description="Start free and upgrade only when you need more. No hidden fees, cancel anytime."
        />

        {/* Billing toggle */}
        <div className="mt-9 flex justify-center">
          <div className="inline-flex items-center gap-1 rounded-xl border border-border bg-card/60 p-1 backdrop-blur">
            <button
              onClick={() => setYearly(false)}
              className={cn(
                'rounded-lg px-4 py-2 text-sm font-medium transition-colors',
                !yearly ? 'bg-card text-foreground shadow-sm' : 'text-foreground-muted hover:text-foreground'
              )}
            >
              Monthly
            </button>
            <button
              onClick={() => setYearly(true)}
              className={cn(
                'inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors',
                yearly ? 'bg-card text-foreground shadow-sm' : 'text-foreground-muted hover:text-foreground'
              )}
            >
              Yearly
              <span className="rounded-full bg-accent-success/15 px-2 py-0.5 text-xs text-accent-success">Save 32%</span>
            </button>
          </div>
        </div>

        {/* Cards */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-60px' }}
          variants={containerVariants}
          className="mx-auto mt-12 grid max-w-5xl grid-cols-1 items-stretch gap-5 md:grid-cols-3"
        >
          {plans.map((plan) => (
            <motion.div
              key={plan.name}
              variants={itemVariants}
              className={cn(
                'relative flex flex-col rounded-2xl border bg-card p-6 sm:p-7',
                plan.popular
                  ? 'border-brand/50 shadow-2xl shadow-brand/10 md:-translate-y-3'
                  : 'border-border'
              )}
            >
              {plan.popular && (
                <>
                  <div aria-hidden className="absolute inset-x-0 top-0 h-40 rounded-t-2xl bg-[radial-gradient(ellipse_at_top,var(--brand-soft),transparent_70%)]" />
                  <span className="absolute -top-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1 rounded-full bg-gradient-brand px-3 py-1 text-xs font-semibold text-white shadow-lg">
                    <Sparkles className="size-3" /> Most Popular
                  </span>
                </>
              )}

              <div className="relative">
                <h3 className="text-lg font-semibold text-foreground">{plan.name}</h3>
                <p className="mt-1 text-sm text-foreground-muted">{plan.tagline}</p>

                <div className="mt-5 flex items-baseline gap-1">
                  <span className="flex items-baseline text-4xl font-bold text-foreground">
                    ₹
                    <NumberFlow
                      value={yearly ? plan.price.yearly : plan.price.monthly}
                      format={{ useGrouping: false }}
                      transformTiming={{ duration: 400, easing: 'ease-out' }}
                    />
                  </span>
                  <span className="text-sm text-foreground-muted">/{yearly ? 'year' : 'month'}</span>
                </div>
                <p className="mt-1 h-4 text-xs text-foreground-muted">
                  {plan.price.monthly === 0
                    ? 'Free forever'
                    : yearly
                      ? `≈ ₹${Math.round(plan.price.yearly / 12)}/mo billed yearly`
                      : 'Billed monthly'}
                </p>

                <Link
                  href={plan.href}
                  className={cn(
                    'mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-all',
                    plan.popular
                      ? 'bg-gradient-brand text-white shadow-lg shadow-brand/25 hover:-translate-y-0.5'
                      : 'border border-border bg-surface text-foreground hover:border-border-hover hover:bg-card'
                  )}
                >
                  {plan.cta}
                  <ArrowRight className="size-4" />
                </Link>

                <ul className="mt-6 space-y-3">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5 text-sm text-foreground-muted">
                      <Check className="mt-0.5 size-4 shrink-0 text-accent-success" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </motion.div>
          ))}
        </motion.div>

        <p className="mt-8 text-center text-sm text-foreground-muted">
          No credit card required · Cancel anytime · 7-day money-back guarantee
        </p>
      </div>
    </section>
  )
}
