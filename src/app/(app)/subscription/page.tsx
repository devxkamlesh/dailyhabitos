'use client'

import { useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { Crown, Sparkles, Zap, Check, AlertCircle, Gem, ArrowLeft, ArrowDown, Ticket, X, Loader2, Star } from 'lucide-react'
import { api } from '@/lib/api/client'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import { usePlan } from '@/lib/hooks/use-plan'
import { trackSubscriptionStart, trackSubscriptionView, trackSubscriptionCancel, trackPaymentFailed } from '@/lib/analytics'
import Link from 'next/link'

declare global {
  interface Window {
    Razorpay: new (options: RazorpayOptions) => RazorpayInstance
  }
}

interface RazorpayOptions {
  key: string
  amount: number
  currency: string
  name: string
  description: string
  order_id: string
  handler: (response: RazorpayResponse) => void
  theme?: { color: string }
  modal?: { ondismiss: () => void }
}

interface RazorpayInstance { open: () => void }

interface RazorpayResponse {
  razorpay_payment_id: string
  razorpay_order_id: string
  razorpay_signature: string
}

interface Plan {
  key: string
  name: string
  description: string | null
  price_monthly: number
  price_yearly: number
  currency: string
  features: Record<string, boolean>
  limits: Record<string, number>
  is_featured: boolean
  sort_order: number
}

interface AppliedCoupon {
  coupon_id: string
  code: string
  discount_type: 'percentage' | 'fixed'
  discount_value: number
  discount_amount: number
  description: string | null
}

type BillingCycle = 'monthly' | 'yearly'

const planIcons: Record<string, typeof Crown> = {
  free: Zap,
  pro: Crown,
  premium: Sparkles,
  max: Sparkles,
  ultra: Star,
}

const planColors: Record<string, { bg: string; text: string; border: string; button: string }> = {
  free: { bg: 'bg-gray-500/20', text: 'text-gray-400', border: 'border-gray-500', button: 'bg-gray-500' },
  pro: { bg: 'bg-primary/20', text: 'text-primary', border: 'border-primary', button: 'bg-primary hover:bg-primary/90' },
  premium: { bg: 'bg-amber-500/20', text: 'text-amber-500', border: 'border-amber-500', button: 'bg-amber-500 hover:bg-amber-600' },
  max: { bg: 'bg-amber-500/20', text: 'text-amber-500', border: 'border-amber-500', button: 'bg-amber-500 hover:bg-amber-600' },
  ultra: { bg: 'bg-purple-500/20', text: 'text-purple-400', border: 'border-purple-500', button: 'bg-purple-500 hover:bg-purple-600' },
}

export default function SubscriptionPage() {
  const searchParams = useSearchParams()
  const { plan, loading: planLoading, refetch } = usePlan()
  const [plans, setPlans] = useState<Plan[]>([])
  const [plansLoading, setPlansLoading] = useState(true)
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly')
  const [upgrading, setUpgrading] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  
  const [couponCode, setCouponCode] = useState('')
  const [couponLoading, setCouponLoading] = useState(false)
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(null)
  const [couponError, setCouponError] = useState<string | null>(null)

  const currentPlan = (plan?.plan || 'free') as string

  useEffect(() => { fetchPlans() }, [])

  useEffect(() => {
    const urlCycle = searchParams.get('cycle')
    if (urlCycle === 'yearly' || urlCycle === 'monthly') setBillingCycle(urlCycle)
  }, [searchParams])

  async function fetchPlans() {
    try {
      const res = await fetch('/api/plans')
      const data = await res.json()
      if (data.success) setPlans(data.data || [])
    } catch (error) {
      console.error('Failed to fetch plans:', error)
    } finally {
      setPlansLoading(false)
    }
  }

  // Filter out free plan and sort by price
  const paidPlans = plans
    .filter(p => p.key !== 'free' && p.price_monthly > 0)
    .sort((a, b) => a.price_monthly - b.price_monthly)

  const getFeatures = (planData: Plan): string[] => {
    if (!planData?.features) return []
    return Object.entries(planData.features)
      .filter(([_, enabled]) => enabled)
      .map(([key]) => key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()))
  }

  async function validateCoupon(targetPlanKey: string, amount: number) {
    if (!couponCode.trim()) return
    setCouponLoading(true)
    setCouponError(null)

    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: couponCode, plan_key: targetPlanKey, billing_cycle: billingCycle, amount }),
      })
      const data = await res.json()
      if (data.success) {
        setAppliedCoupon(data.data)
        setCouponError(null)
      } else {
        setCouponError(data.error || 'Invalid coupon')
        setAppliedCoupon(null)
      }
    } catch {
      setCouponError('Failed to validate coupon')
    } finally {
      setCouponLoading(false)
    }
  }

  function removeCoupon() {
    setAppliedCoupon(null)
    setCouponCode('')
    setCouponError(null)
  }

  const loadRazorpayScript = (): Promise<boolean> => {
    return new Promise((resolve) => {
      if (window.Razorpay) { resolve(true); return }
      const script = document.createElement('script')
      script.src = 'https://checkout.razorpay.com/v1/checkout.js'
      script.onload = () => resolve(true)
      script.onerror = () => resolve(false)
      document.body.appendChild(script)
    })
  }

  const handleUpgrade = async (targetPlan: string) => {
    setUpgrading(targetPlan)
    setError(null)
    setSuccess(null)

    try {
      const scriptLoaded = await loadRazorpayScript()
      if (!scriptLoaded) { setError('Failed to load payment gateway'); setUpgrading(null); return }

      const durationMonths = billingCycle === 'yearly' ? 12 : 1
      const apiPlan = (targetPlan === 'max' ? 'premium' : targetPlan) as 'pro' | 'premium'
      const orderResult = await api.billing.createOrder(apiPlan, durationMonths, 'razorpay', appliedCoupon?.code)

      if (!orderResult.success || !orderResult.data) {
        setError(orderResult.error || 'Failed to create order')
        setUpgrading(null)
        return
      }

      const { orderId, amount, currency } = orderResult.data

      const options: RazorpayOptions = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID!,
        amount: amount * 100,
        currency,
        name: 'Habitos',
        description: `${targetPlan.charAt(0).toUpperCase() + targetPlan.slice(1)} Plan${appliedCoupon ? ` (${appliedCoupon.code})` : ''}`,
        order_id: orderId,
        handler: async (response: RazorpayResponse) => {
          const verifyResult = await api.billing.verifyPayment(response.razorpay_order_id, response.razorpay_payment_id, response.razorpay_signature)
          if (verifyResult.success) {
            // Track successful subscription
            trackSubscriptionStart({
              plan_name: targetPlan,
              price: amount,
              billing_cycle: billingCycle,
              coupon_used: appliedCoupon?.code,
            })
            setSuccess(verifyResult.data?.badgeAwarded ? `Payment successful! You earned the "${verifyResult.data.badgeAwarded.name}" badge!` : 'Payment successful!')
            await refetch()
            setTimeout(() => window.location.reload(), 2000)
          } else {
            trackPaymentFailed({ plan_name: targetPlan, error_type: 'verification_failed' })
            setError(verifyResult.error || 'Payment verification failed')
          }
          setUpgrading(null)
        },
        theme: { color: '#6366f1' },
        modal: { ondismiss: () => setUpgrading(null) },
      }
      new window.Razorpay(options).open()
      // Track that user viewed subscription options
      trackSubscriptionView(targetPlan)
    } catch {
      trackPaymentFailed({ plan_name: targetPlan, error_type: 'unknown_error' })
      setError('Something went wrong')
      setUpgrading(null)
    }
  }

  const handleDowngrade = async (targetPlan: string) => {
    if (!confirm(`Are you sure you want to downgrade to ${targetPlan}? Your current benefits will continue until the end of your billing period.`)) return
    setUpgrading(targetPlan)
    setError(null)

    try {
      const result = await api.billing.schedulePlanChange(targetPlan as 'pro' | 'free')
      if (result.success) {
        setSuccess(`Plan change scheduled! You'll be moved to ${targetPlan} at the end of your billing period.`)
        await refetch()
      } else {
        setError(result.error || 'Failed to schedule plan change')
      }
    } catch {
      setError('Something went wrong')
    }
    setUpgrading(null)
  }

  if (planLoading || plansLoading) {
    return <div className="flex h-80 items-center justify-center"><LoadingSpinner /></div>
  }

  const getPrice = (p: Plan) => billingCycle === 'yearly' ? p.price_yearly : p.price_monthly
  const getDiscountedPrice = (price: number) => appliedCoupon ? Math.max(0, price - appliedCoupon.discount_amount) : price

  const getPlanRank = (key: string) => {
    const ranks: Record<string, number> = { free: 0, pro: 1, premium: 2, max: 2, ultra: 3 }
    return ranks[key] ?? 1
  }

  const currentPlanRank = getPlanRank(currentPlan)

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-8">
      <Link href="/settings" className="inline-flex items-center gap-1.5 text-sm text-foreground-muted hover:text-foreground">
        <ArrowLeft className="h-4 w-4" />Back to Settings
      </Link>

      {/* Current Plan */}
      <div className="rounded-2xl border border-border bg-card p-6">
        <div className="flex items-center gap-4">
          <div className={`rounded-2xl p-4 ${planColors[currentPlan]?.bg || 'bg-surface'}`}>
            {(() => { const Icon = planIcons[currentPlan] || Zap; return <Icon className={`h-8 w-8 ${planColors[currentPlan]?.text || 'text-foreground-muted'}`} /> })()}
          </div>
          <div className="flex-1">
            <p className="text-sm text-foreground-muted">Current Plan</p>
            <p className="text-2xl font-bold capitalize text-foreground">{currentPlan}</p>
            {plan?.expires_at && <p className="text-sm text-foreground-muted">{plan.status === 'cancelled' ? 'Ends' : 'Renews'} {new Date(plan.expires_at).toLocaleDateString()}</p>}
          </div>
          {currentPlan !== 'free' && plan?.status !== 'cancelled' && (
            <button onClick={async () => {
              if (confirm('Cancel subscription?')) {
                const result = await api.billing.cancelSubscription()
                if (result.success) { setSuccess('Subscription cancelled.'); refetch() }
                else setError(result.error || 'Failed to cancel')
              }
            }} className="rounded-lg border border-border px-4 py-2 text-sm text-foreground-muted hover:border-red-500 hover:text-red-500">
              Cancel Plan
            </button>
          )}
        </div>
      </div>

      {/* Alerts */}
      {error && <div className="flex items-center gap-2 rounded-xl bg-red-500/10 p-4 text-sm text-red-400"><AlertCircle className="h-4 w-4" />{error}</div>}
      {success && <div className="flex items-center gap-2 rounded-xl bg-green-500/10 p-4 text-sm text-green-400"><Check className="h-4 w-4" />{success}</div>}

      {/* Billing Toggle */}
      <div className="flex justify-center">
        <div className="inline-flex rounded-full border border-border bg-card p-1">
          <button onClick={() => setBillingCycle('monthly')} className={`rounded-full px-6 py-2.5 text-sm font-medium ${billingCycle === 'monthly' ? 'bg-primary text-white' : 'text-foreground-muted hover:text-foreground'}`}>Monthly</button>
          <button onClick={() => setBillingCycle('yearly')} className={`rounded-full px-6 py-2.5 text-sm font-medium ${billingCycle === 'yearly' ? 'bg-primary text-white' : 'text-foreground-muted hover:text-foreground'}`}>
            Yearly<span className="ml-1.5 rounded-full bg-green-500/20 px-2 py-0.5 text-xs text-green-400">Save 33%</span>
          </button>
        </div>
      </div>

      {/* Coupon */}
      {currentPlan === 'free' && (
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-2 mb-3"><Ticket className="h-4 w-4 text-primary" /><span className="text-sm font-medium">Have a coupon?</span></div>
          {appliedCoupon ? (
            <div className="flex items-center justify-between p-3 rounded-lg bg-green-500/10 border border-green-500/30">
              <div>
                <span className="font-mono font-bold text-green-400">{appliedCoupon.code}</span>
                <span className="ml-2 text-sm text-green-400">-{appliedCoupon.discount_type === 'percentage' ? `${appliedCoupon.discount_value}%` : `₹${appliedCoupon.discount_value}`}</span>
              </div>
              <button onClick={removeCoupon} className="p-1 text-foreground-muted hover:text-foreground"><X className="h-4 w-4" /></button>
            </div>
          ) : (
            <div className="flex gap-2">
              <input type="text" value={couponCode} onChange={(e) => setCouponCode(e.target.value.toUpperCase())} placeholder="Enter coupon code" className="flex-1 px-3 py-2 rounded-lg border border-border bg-background text-foreground uppercase placeholder:normal-case" />
              <button onClick={() => paidPlans[0] && validateCoupon(paidPlans[0].key, getPrice(paidPlans[0]))} disabled={couponLoading || !couponCode.trim()} className="px-4 py-2 bg-primary text-white rounded-lg disabled:opacity-50 flex items-center gap-2">
                {couponLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Apply'}
              </button>
            </div>
          )}
          {couponError && <p className="mt-2 text-sm text-red-400">{couponError}</p>}
        </div>
      )}

      {/* Plans Grid */}
      <div className={`grid gap-4 ${paidPlans.length === 1 ? 'md:grid-cols-1 max-w-md mx-auto' : paidPlans.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'}`}>
        {paidPlans.map((p) => {
          const Icon = planIcons[p.key] || Crown
          const colors = planColors[p.key] || planColors.pro
          const price = getPrice(p)
          const planRank = getPlanRank(p.key)
          const isCurrentPlan = currentPlan === p.key
          const isUpgrade = planRank > currentPlanRank
          const isDowngrade = planRank < currentPlanRank

          return (
            <div key={p.key} className={`relative overflow-hidden rounded-2xl border-2 transition-all ${isCurrentPlan ? `${colors.border} bg-opacity-5` : 'border-border bg-card hover:border-opacity-50'}`} style={isCurrentPlan ? { backgroundColor: `${colors.bg.replace('bg-', '').replace('/20', '')}10` } : {}}>
              {p.is_featured && currentPlan === 'free' && (
                <div className="absolute top-0 right-0 rounded-bl-xl bg-primary px-3 py-1 text-xs font-medium text-white">Popular</div>
              )}
              <div className="p-6">
                <div className="mb-4 flex items-center gap-3">
                  <div className={`rounded-xl p-2.5 ${colors.bg}`}><Icon className={`h-6 w-6 ${colors.text}`} /></div>
                  <div>
                    <h3 className="text-xl font-bold text-foreground">{p.name}</h3>
                    <p className="text-sm text-foreground-muted">{p.description || ''}</p>
                  </div>
                </div>

                <div className="mb-6">
                  {appliedCoupon && currentPlan === 'free' ? (
                    <div className="flex items-baseline gap-2">
                      <span className="text-4xl font-bold text-foreground">₹{getDiscountedPrice(price)}</span>
                      <span className="text-lg text-foreground-muted line-through">₹{price}</span>
                    </div>
                  ) : (
                    <span className="text-4xl font-bold text-foreground">₹{price}</span>
                  )}
                  <span className="text-foreground-muted">/{billingCycle === 'yearly' ? 'year' : 'month'}</span>
                </div>

                <ul className="mb-6 space-y-3">
                  {getFeatures(p).slice(0, 6).map((feature) => (
                    <li key={feature} className="flex items-center gap-2.5 text-sm text-foreground">
                      <Check className="h-4 w-4 shrink-0 text-green-400" />{feature}
                    </li>
                  ))}
                </ul>

                {isCurrentPlan ? (
                  <div className="space-y-2">
                    <div className="rounded-xl bg-green-500/10 py-3 text-center text-sm font-medium text-green-400">✓ Current Plan</div>
                    {currentPlanRank > 0 && (
                      <button onClick={() => handleDowngrade('free')} disabled={!!upgrading} className="w-full rounded-xl border border-border py-2.5 text-sm text-foreground-muted hover:text-foreground disabled:opacity-50">
                        <ArrowDown className="mr-1.5 inline h-4 w-4" />Downgrade to Free
                      </button>
                    )}
                  </div>
                ) : isUpgrade ? (
                  <button onClick={() => handleUpgrade(p.key)} disabled={!!upgrading} className={`w-full rounded-xl py-3 font-medium text-white ${colors.button} disabled:opacity-50`}>
                    {upgrading === p.key ? 'Processing...' : `Upgrade to ${p.name}`}
                  </button>
                ) : isDowngrade ? (
                  <button onClick={() => handleDowngrade(p.key)} disabled={!!upgrading} className="w-full rounded-xl border border-border py-3 font-medium text-foreground-muted hover:text-foreground disabled:opacity-50">
                    {upgrading === p.key ? 'Processing...' : <><ArrowDown className="mr-1.5 inline h-4 w-4" />Downgrade to {p.name}</>}
                  </button>
                ) : null}
              </div>
            </div>
          )
        })}
      </div>

      {/* Free Plan Option */}
      {currentPlan !== 'free' && (
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-surface p-2.5"><Zap className="h-5 w-5 text-foreground-muted" /></div>
              <div>
                <p className="font-medium text-foreground">Free Plan</p>
                <p className="text-xs text-foreground-muted">All core features unlimited, with ads</p>
              </div>
            </div>
            <button onClick={() => handleDowngrade('free')} disabled={!!upgrading} className="rounded-lg border border-border px-4 py-2 text-sm text-foreground-muted hover:text-foreground disabled:opacity-50">
              {upgrading === 'free' ? 'Processing...' : 'Downgrade'}
            </button>
          </div>
        </div>
      )}

      {/* Badge Info */}
      <div className="rounded-2xl border border-border bg-card p-5">
        <p className="mb-4 text-sm font-medium text-foreground">Exclusive Plan Badges</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex items-center gap-3 rounded-xl bg-surface p-4">
            <div className="rounded-xl bg-yellow-500/20 p-3"><Crown className="h-6 w-6 text-yellow-500" /></div>
            <div><p className="font-medium text-foreground">Pro Member</p><p className="text-xs text-foreground-muted">+100 XP, +50 Coins</p></div>
          </div>
          <div className="flex items-center gap-3 rounded-xl bg-surface p-4">
            <div className="rounded-xl bg-cyan-500/20 p-3"><Gem className="h-6 w-6 text-cyan-400" /></div>
            <div><p className="font-medium text-foreground">Premium Member</p><p className="text-xs text-foreground-muted">+250 XP, +100 Coins</p></div>
          </div>
        </div>
      </div>
    </div>
  )
}
