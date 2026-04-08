'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Sparkles } from 'lucide-react'
import type { CreateHabitRequest } from '@/types/api'
import { api } from '@/lib/api/client'
import { HabitWizardV2 } from '@/components/features/habits/HabitWizardV2'
import { BrowseTemplatesModal } from '@/components/features/templates/BrowseTemplatesModal'

export default function NewHabitPage() {
  const router = useRouter()
  const [showTemplates, setShowTemplates] = useState(false)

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

  const handleUseTemplate = async (templateId: string) => {
    try {
      const result = await api.templates.use(templateId)
      if (result.success) {
        router.push('/habits')
      }
    } catch (error) {
      console.error('Failed to use template:', error)
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-3xl px-4 py-8">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/habits" className="rounded-xl border border-border bg-card p-2.5 hover:bg-surface transition">
              <ArrowLeft size={20} />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-foreground">Create New Habit</h1>
              <p className="text-sm text-foreground-muted">Build a new routine to track</p>
            </div>
          </div>

          {/* Browse Templates Button */}
          <button
            onClick={() => setShowTemplates(true)}
            className="flex items-center gap-2 rounded-lg border border-primary bg-primary/5 px-3 py-2 text-sm font-medium text-primary transition hover:bg-primary/10"
          >
            <Sparkles size={16} />
            Browse Templates
          </button>
        </div>

        {/* Wizard Component */}
        <div className="rounded-2xl border border-border bg-card p-8">
          <HabitWizardV2 onSubmit={handleSubmit} onCancel={handleCancel} />
        </div>
      </div>

      {/* Templates Modal */}
      {showTemplates && (
        <BrowseTemplatesModal
          onClose={() => setShowTemplates(false)}
          onUseTemplate={handleUseTemplate}
        />
      )}
    </div>
  )
}
