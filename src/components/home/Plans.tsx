'use client'

import { useState } from 'react'
import Link from 'next/link'
import NumberFlow from '@number-flow/react'
import { Check } from 'lucide-react'

interface Price {
  monthly: number
  yearly: number
  savings?: string
}

export interface PlansProps {
  /** From PLAN_PRICING, so this page cannot drift from what is charged. */
  prices: { free: Price; pro: Price; premium: Price }
}

type Cell = boolean | string

/** Mirrors the plan limits in lib/services/plan-service.ts. */
const ROWS: [string, Cell, Cell, Cell][] = [
  ['Unlimited habits, focus sessions and journal entries', true, true, true],
  ['Reminders, tasks, friends and leaderboard', true, true, true],
  ['Your full history, kept', true, true, true],
  ['No ads', false, true, true],
  ['Weekly, monthly and yearly analytics', false, true, true],
  ['Custom icons', false, true, true],
  ['Export as CSV', false, true, true],
  ['Export as JSON', false, false, true],
  ['XP and coins', '1×', '1.2×', '1.5×'],
  ['Shop discount', false, '15%', '25%'],
  ['Email support', false, true, 'Priority'],
]

export function Plans({ prices }: PlansProps) {
  const [yearly, setYearly] = useState(false)

  const plans = [
    { name: 'Free', price: prices.free, href: '/signup', cta: 'Start free' },
    { name: 'Pro', price: prices.pro, href: '/subscription', cta: 'Get Pro' },
    { name: 'Premium', price: prices.premium, href: '/subscription', cta: 'Get Premium' },
  ]

  return (
    <section className="hm-plans hm-wrap" id="pricing" aria-labelledby="plans-title">
      <div className="hm-plans-head">
        <h2 id="plans-title">Free does the whole job</h2>
        <p>
          The tracker, the timer and the journal have no limits on the free plan. It shows ads. Paying removes them and
          adds analytics and exports.
        </p>
        <div className="hm-choices" role="group" aria-label="Billing period">
          <button type="button" aria-pressed={!yearly} onClick={() => setYearly(false)}>
            Monthly
          </button>
          <button type="button" aria-pressed={yearly} onClick={() => setYearly(true)}>
            Yearly, save {prices.pro.savings}
          </button>
        </div>
      </div>

      <table className="hm-plan-table">
        <thead>
          <tr>
            <td />
            {plans.map((p) => (
              <th key={p.name} scope="col">
                <span className="hm-plan-name">{p.name}</span>
                <span className="hm-plan-price">
                  <NumberFlow
                    value={yearly ? p.price.yearly : p.price.monthly}
                    locales="en-IN"
                    format={{ style: 'currency', currency: 'INR', maximumFractionDigits: 0 }}
                  />
                </span>
                <span className="hm-plan-per">{p.price.monthly === 0 ? 'for good' : yearly ? 'a year' : 'a month'}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map(([label, ...cells]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              {cells.map((cell, i) => (
                <td key={i} data-on={cell !== false}>
                  {typeof cell === 'string' ? (
                    cell
                  ) : (
                    <>
                      {cell && <Check size={20} strokeWidth={3} aria-hidden />}
                      <span className="sr-only">{cell ? 'Included' : 'Not included'}</span>
                    </>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td />
            {plans.map((p) => (
              <td key={p.name}>
                <Link href={p.href} className={p.name === 'Free' ? 'hm-btn' : 'hm-btn hm-btn-line'}>
                  {p.cta}
                </Link>
              </td>
            ))}
          </tr>
        </tfoot>
      </table>
    </section>
  )
}
