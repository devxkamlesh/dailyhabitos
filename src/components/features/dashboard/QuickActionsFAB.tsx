'use client'

import { memo, useState } from 'react'
import Link from 'next/link'
import { Plus, Target, Timer, BookOpen, CheckSquare } from 'lucide-react'

interface QuickAction {
  icon: React.ElementType
  label: string
  href: string
  color: string
  bgColor: string
}

const quickActions: QuickAction[] = [
  { icon: Target, label: 'New Habit', href: '/habits/new', color: 'text-primary', bgColor: 'bg-primary/10' },
  { icon: Timer, label: 'Start 25min Focus', href: '/focus?mode=free&duration=25', color: 'text-accent-warning', bgColor: 'bg-accent-warning/10' },
  { icon: CheckSquare, label: 'Tasks', href: '/tasks', color: 'text-accent-success', bgColor: 'bg-accent-success/10' },
  { icon: BookOpen, label: 'Journal', href: '/journal', color: 'text-accent-purple', bgColor: 'bg-accent-purple/10' },
]

export const QuickActionsFAB = memo(function QuickActionsFAB() {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <div className="fixed bottom-6 right-6 z-50 lg:bottom-6 bottom-20">
      {/* Action buttons - expand upward */}
      <div className={`absolute bottom-16 right-0 flex flex-col gap-2 transition-all duration-300 ${
        isOpen ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'
      }`}>
        {quickActions.map((action, index) => (
          <Link
            key={action.label}
            href={action.href}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl bg-card border border-border shadow-lg hover:shadow-xl transition-all ${action.bgColor}`}
            style={{
              transitionDelay: isOpen ? `${index * 50}ms` : '0ms',
            }}
            onClick={() => setIsOpen(false)}
          >
            <action.icon size={16} className={action.color} />
            <span className="text-sm font-medium text-foreground whitespace-nowrap">
              {action.label}
            </span>
          </Link>
        ))}
      </div>

      {/* Main FAB button - stays fixed at bottom */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`p-4 rounded-full shadow-lg transition-all duration-300 ${
          isOpen 
            ? 'bg-surface-secondary' 
            : 'bg-primary hover:bg-primary/90 hover:scale-105'
        }`}
        aria-label={isOpen ? 'Close quick actions' : 'Open quick actions'}
      >
        <Plus 
          size={24} 
          className={`transition-transform duration-300 ${isOpen ? 'rotate-45 text-foreground' : 'rotate-0 text-white'}`}
        />
      </button>
    </div>
  )
})
