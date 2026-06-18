'use client'

import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import type { CreateHabitRequest } from '@/types/api'
import { api } from '@/lib/api/client'
import { HabitWizardV2 } from '@/components/features/habits/HabitWizardV2'

export default function NewHabitPage() {
  const router = useRouter()

  const handleSubmit = async (data: CreateHabitRequest): Promise<boolean> => {
    const result = await api.habits.create(data)
    if (result.success) {
      router.push('/habits')
      return true
    }
    return false
  }

  const handleCancel = () => {
    router.push('/habits')
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-3xl px-4 py-8">
        {/* Header */}
        <div className="mb-8 flex items-center gap-4">
          <Link href="/habits" className="rounded-xl border border-border bg-card p-2.5 hover:bg-surface transition">
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Create New Habit</h1>
            <p className="text-sm text-foreground-muted">Build a new routine to track</p>
          </div>
        </div>

        {/* Wizard Component */}
        <div className="rounded-2xl border border-border bg-card p-8">
          <HabitWizardV2 onSubmit={handleSubmit} onCancel={handleCancel} />
        </div>
      </div>
    </div>
  )
}
