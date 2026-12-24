'use client'

import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { HabitForm } from '@/components/features/habits/HabitForm'

export default function NewHabitPage() {
  const router = useRouter()
  return (
    <div className="mx-auto max-w-2xl space-y-6 pb-8">
      <div className="flex items-center gap-4">
        <Link href="/habits" aria-label="All habits" className="rounded-xl border border-border bg-card p-2.5 text-foreground transition-colors hover:bg-surface">
          <ArrowLeft className="h-5 w-5" aria-hidden />
        </Link>
        <h1 className="text-2xl font-semibold text-foreground">New habit</h1>
      </div>
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <HabitForm onDone={() => router.push('/habits')} onCancel={() => router.back()} />
      </div>
    </div>
  )
}
