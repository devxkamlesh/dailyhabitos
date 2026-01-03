'use client'

import * as React from 'react'
import Link from 'next/link'
import { cn } from '@/lib/utils/cn'
import { Check, ArrowRight, Sparkles } from 'lucide-react'
import { motion } from 'framer-motion'
import NumberFlow from '@number-flow/react'

export type PlanLevel = 'free' | 'pro' | 'premium'

export interface PricingFeature {
  name: string
  included: PlanLevel | 'all' | null
}

export interface PricingPlan {
  name: string
  level: PlanLevel
  price: {
    monthly: number
    yearly: number
  }
  popular?: boolean
  description: string
}

const features: PricingFeature[] = [
  { name: 'Unlimited habits', included: 'all' },
  { name: 'Unlimited focus sessions', included: 'all' },
  { name: 'Unlimited journal entries', included: 'all' },
  { name: 'Unlimited friends', included: 'all' },
  { name: 'Leaderboard access', included: 'all' },
  { name: 'Ad-free experience', included: 'pro' },
  { name: 'Analytics page', included: 'pro' },
  { name: 'Custom icons', included: 'pro' },
  { name: 'CSV export', included: 'pro' },
  { name: '1.2x XP & coins', included: 'pro' },
  { name: 'Email support', included: 'pro' },
  { name: 'JSON export', included: 'premium' },
  { name: '1.5x XP & coins', included: 'premium' },
  { name: 'Priority support', included: 'premium' },
]

const plans: PricingPlan[] = [
  {
    name: 'Free',
    level: 'free',
    price: { monthly: 0, yearly: 0 },
    description: 'All core features, with ads',
  },
  {
    name: 'Pro',
    level: 'pro',
    price: { monthly: 49, yearly: 399 },
    popular: true,
    description: 'No ads + Analytics + Custom Icons',
  },
  {
    name: 'Premium',
    level: 'premium',
    price: { monthly: 89, yearly: 719 },
    description: 'Everything + Priority Support',
  },
]

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.1,
    },
  },
}

const itemVariants = {
  hidden: { opacity: 0, filter: 'blur(8px)', y: 20 },
  visible: { 
    opacity: 1, 
    filter: 'blur(0px)', 
    y: 0,
    transition: {
      type: 'spring' as const,
      stiffness: 100,
      damping: 15,
    }
  },
}

export function PricingSection() {
  const [isYearly, setIsYearly] = React.useState(false)
  const [selectedPlan, setSelectedPlan] = React.useState<PlanLevel>('pro')

  return (
    <section className="py-24 px-6 bg-background">
      <div className="max-w-4xl mx-auto">
        {/* Section Header */}
        <motion.div 
          className="text-center mb-12"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          variants={containerVariants}
        >
          <motion.span
            variants={itemVariants}
            className="inline-block text-xs font-mono text-primary tracking-widest uppercase mb-4"
          >
            Pricing
          </motion.span>
          <motion.h2
            variants={itemVariants}
            className="text-3xl md:text-4xl lg:text-5xl font-bold text-foreground mb-4"
          >
            Simple, transparent pricing
          </motion.h2>
          <motion.p
            variants={itemVariants}
            className="text-lg text-foreground-muted max-w-2xl mx-auto"
          >
            Start free, upgrade when you need more. No hidden fees, cancel anytime.
          </motion.p>
        </motion.div>

        {/* Billing Toggle */}
        <motion.div 
          className="flex justify-center mb-8"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2 }}
        >
          <div className="inline-flex items-center gap-2 p-1 bg-surface rounded-xl border border-border">
            <button
              type="button"
              onClick={() => setIsYearly(false)}
              className={cn(
                'px-4 py-2 rounded-lg text-sm font-medium transition-all',
                !isYearly
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-foreground-muted hover:text-foreground'
              )}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setIsYearly(true)}
              className={cn(
                'px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2',
                isYearly
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-foreground-muted hover:text-foreground'
              )}
            >
              Yearly
              <span className="text-xs bg-accent-success/20 text-accent-success px-2 py-0.5 rounded-full">
                Save 32%
              </span>
            </button>
          </div>
        </motion.div>

        {/* Plan Cards */}
        <motion.div 
          className="grid md:grid-cols-3 gap-4 mb-8"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-50px" }}
          variants={containerVariants}
        >
          {plans.map((plan) => (
            <motion.button
              key={plan.name}
              type="button"
              onClick={() => setSelectedPlan(plan.level)}
              variants={itemVariants}
              className={cn(
                'relative p-6 rounded-2xl text-left transition-all border',
                selectedPlan === plan.level
                  ? 'border-primary bg-primary/5 ring-2 ring-primary'
                  : 'border-border bg-card hover:border-border-hover'
              )}
            >
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="inline-flex items-center gap-1 text-xs bg-primary text-white px-3 py-1 rounded-full font-medium">
                    <Sparkles size={12} />
                    Most Popular
                  </span>
                </div>
              )}

              <div className="mb-4">
                <h3 className="text-lg font-semibold text-foreground">{plan.name}</h3>
                <p className="text-sm text-foreground-muted">{plan.description}</p>
              </div>

              <div className="flex items-baseline gap-1 mb-4">
                <span className="text-4xl font-bold text-foreground flex items-baseline">
                  ₹<NumberFlow 
                    value={isYearly ? plan.price.yearly : plan.price.monthly} 
                    format={{ useGrouping: false }}
                    transformTiming={{ duration: 400, easing: 'ease-out' }}
                  />
                </span>
                <span className="text-sm text-foreground-muted">
                  /{isYearly ? 'year' : 'month'}
                </span>
              </div>

              {plan.level === 'free' ? (
                <span className="text-sm text-foreground-muted">Free forever</span>
              ) : (
                <span className="text-sm text-foreground-muted flex items-center">
                  {isYearly ? (
                    <>
                      ₹<NumberFlow 
                        value={Math.round(plan.price.yearly / 12)} 
                        format={{ useGrouping: false }}
                      />/mo billed yearly
                    </>
                  ) : (
                    'Billed monthly'
                  )}
                </span>
              )}
            </motion.button>
          ))}
        </motion.div>

        {/* Features Table */}
        <motion.div
          initial={{ opacity: 0, filter: 'blur(8px)', y: 20 }}
          whileInView={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
          viewport={{ once: true, margin: "-50px" }}
          transition={{ type: 'spring', stiffness: 100, damping: 15, delay: 0.3 }}
          className="border border-border rounded-2xl overflow-hidden bg-card"
        >
          {/* Table Header */}
          <div className="flex items-center p-4 bg-surface border-b border-border">
            <div className="flex-1 text-sm font-medium text-foreground">Features</div>
            <div className="flex items-center gap-6 text-sm">
              {plans.map((plan) => (
                <div
                  key={plan.level}
                  className={cn(
                    'w-16 text-center font-medium',
                    selectedPlan === plan.level ? 'text-primary' : 'text-foreground-muted'
                  )}
                >
                  {plan.name}
                </div>
              ))}
            </div>
          </div>

          {/* Table Body */}
          <div className="divide-y divide-border">
            {features.map((feature) => (
              <div
                key={feature.name}
                className={cn(
                  'flex items-center p-4 transition-colors',
                  shouldShowCheck(feature.included, selectedPlan) &&
                    'bg-primary/5'
                )}
              >
                <div className="flex-1 text-sm text-foreground">{feature.name}</div>
                <div className="flex items-center gap-6 text-sm">
                  {plans.map((plan) => (
                    <div
                      key={plan.level}
                      className={cn(
                        'w-16 flex justify-center',
                        plan.level === selectedPlan && 'font-medium'
                      )}
                    >
                      {shouldShowCheck(feature.included, plan.level) ? (
                        <Check className="w-5 h-5 text-accent-success" />
                      ) : (
                        <span className="text-foreground-muted/30">—</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* CTA */}
        <motion.div 
          className="mt-8 text-center"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.4 }}
        >
          <Link
            href={selectedPlan === 'free' ? '/signup' : '/subscription'}
            className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-primary text-white font-semibold rounded-xl hover:bg-primary/90 transition-colors"
          >
            {selectedPlan === 'free' ? 'Get Started Free' : `Upgrade to ${selectedPlan.charAt(0).toUpperCase() + selectedPlan.slice(1)}`}
            <ArrowRight size={18} />
          </Link>
          <p className="mt-4 text-sm text-foreground-muted">
            No credit card required • Cancel anytime
          </p>
        </motion.div>
      </div>
    </section>
  )
}

function shouldShowCheck(
  included: PricingFeature['included'],
  level: PlanLevel
): boolean {
  if (included === 'all') return true
  if (included === 'premium' && (level === 'premium')) return true
  if (included === 'pro' && (level === 'pro' || level === 'premium')) return true
  if (included === 'free' && (level === 'free' || level === 'pro' || level === 'premium')) return true
  return false
}
