import type { Metadata } from 'next'
import Link from 'next/link'
import { Lock, Sparkles, Wrench } from 'lucide-react'
import { CARD, IconTile, PRIMARY, SECONDARY } from '@/components/site/ui'

export const metadata: Metadata = { title: 'Not available', robots: { index: false } }

const STATES = {
  maintenance: { icon: Wrench, tone: 'orange', title: 'Back soon', message: 'We are working on this part of Habitos. Please try again later.' },
  beta: { icon: Sparkles, tone: 'blue', title: 'Still being tested', message: 'This is not open to everyone yet.' },
  disabled: { icon: Lock, tone: 'purple', title: 'Not available', message: 'This part of Habitos is switched off right now.' },
} as const

type Query = { feature?: string; status?: string; title?: string; message?: string }

export default async function FeatureDisabledPage({ searchParams }: { searchParams: Promise<Query> }) {
  const { feature, status, title, message } = await searchParams
  const state = STATES[status as keyof typeof STATES] ?? STATES.disabled

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className={`${CARD} w-full max-w-md border-border-hover p-6 md:p-8`}>
        <IconTile icon={state.icon} tone={state.tone} />
        <h1 className="mt-5 text-2xl font-bold">{title || state.title}</h1>
        {feature && <p className="mt-1 text-sm font-medium text-foreground/65">{feature}</p>}
        <p className="mt-3 leading-relaxed text-foreground/75">{message || state.message}</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link href="/dashboard" className={`${PRIMARY} px-5 py-2.5`}>Back to your habits</Link>
          <Link href="/feedback" className={`${SECONDARY} px-5 py-2.5`}>Get help</Link>
        </div>
      </div>
    </main>
  )
}
