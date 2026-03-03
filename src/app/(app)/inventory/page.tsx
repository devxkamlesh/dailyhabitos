'use client'

import { useState } from 'react'
import { Package, Sparkles, Check } from 'lucide-react'
import * as LucideIcons from 'lucide-react'
import { useInventory } from '@/lib/hooks/use-inventory'
import Link from 'next/link'

function getIconComponent(iconName: string | any) {
  // Handle if iconName is an object (defensive programming)
  if (typeof iconName !== 'string') {
    console.warn('getIconComponent received non-string:', iconName)
    return null
  }
  
  if (!iconName) return null
  
  const pascalCase = iconName.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join('')
  return (LucideIcons as any)[pascalCase] || null
}

export default function InventoryPage() {
  const { icons, loading } = useInventory()
  const [copiedIcon, setCopiedIcon] = useState<string | null>(null)

  const handleCopyIcon = (iconName: string) => {
    navigator.clipboard.writeText(iconName)
    setCopiedIcon(iconName)
    setTimeout(() => setCopiedIcon(null), 2000)
  }

  if (loading) {
    return (
      <div className="animate-fade-in space-y-6">
        <div className="h-8 w-48 bg-surface rounded-lg animate-pulse" />
        <div className="grid gap-3 grid-cols-6 sm:grid-cols-8 lg:grid-cols-10 xl:grid-cols-12">
          {[...Array(24)].map((_, i) => (
            <div key={i} className="h-12 w-12 bg-surface rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="animate-fade-in space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground flex items-center gap-2">
            <Package size={24} className="text-primary" />
            Inventory
          </h1>
          <p className="text-foreground-muted">Icons available for your habits</p>
        </div>
        <Link
          href="/shop"
          className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:opacity-90 transition"
        >
          <Sparkles size={16} />
          Visit Shop
        </Link>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-sm text-foreground-muted mb-1">Default Icons</p>
          <p className="text-2xl font-bold text-foreground">{icons.default.length}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-sm text-foreground-muted mb-1">Unlocked Icons</p>
          <p className="text-2xl font-bold text-primary">{icons.unlocked.length}</p>
        </div>
      </div>

      {/* Default Icons */}
      <div className="rounded-2xl border border-border bg-card p-6">
        <h2 className="font-semibold text-foreground mb-4 flex items-center gap-2">
          <Package size={18} className="text-foreground-muted" />
          Default Icons
          <span className="text-sm font-normal text-foreground-muted">({icons.default.length})</span>
        </h2>
        <div className="grid gap-3 grid-cols-6 sm:grid-cols-8 lg:grid-cols-10 xl:grid-cols-12">
          {icons.default.map((iconData) => {
            const IconComponent = getIconComponent(iconData.icon)
            if (!IconComponent) return null
            return (
              <button
                key={iconData.icon}
                onClick={() => handleCopyIcon(iconData.icon)}
                title={iconData.name}
                className="flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-surface text-foreground-muted hover:border-primary hover:text-primary hover:bg-primary/5 transition-all"
              >
                {copiedIcon === iconData.icon ? (
                  <Check size={20} className="text-accent-success" />
                ) : (
                  <IconComponent size={20} />
                )}
              </button>
            )
          })}
        </div>
        <p className="mt-4 text-xs text-foreground-muted">Click an icon to copy its name</p>
      </div>

      {/* Unlocked Icons */}
      {icons.unlocked.length > 0 && (
        <div className="rounded-2xl border border-primary/30 bg-primary/5 p-6">
          <h2 className="font-semibold text-foreground mb-4 flex items-center gap-2">
            <Sparkles size={18} className="text-primary" />
            Unlocked Icons
            <span className="text-sm font-normal text-foreground-muted">({icons.unlocked.length})</span>
          </h2>
          <div className="grid gap-3 grid-cols-6 sm:grid-cols-8 lg:grid-cols-10 xl:grid-cols-12">
            {icons.unlocked.map((iconData) => {
              const IconComponent = getIconComponent(iconData.icon)
              if (!IconComponent) return null
              return (
                <button
                  key={iconData.icon}
                  onClick={() => handleCopyIcon(iconData.icon)}
                  title={`${iconData.name} (${iconData.source_name})`}
                  className="flex h-12 w-12 items-center justify-center rounded-xl border border-primary/30 bg-card text-primary hover:border-primary hover:bg-primary/10 transition-all"
                >
                  {copiedIcon === iconData.icon ? (
                    <Check size={20} className="text-accent-success" />
                  ) : (
                    <IconComponent size={20} />
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Empty Unlocked State */}
      {icons.unlocked.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border bg-surface/50 p-8 text-center">
          <Sparkles size={32} className="mx-auto mb-3 text-foreground-muted" />
          <h3 className="font-medium text-foreground mb-1">No unlocked icons yet</h3>
          <p className="text-sm text-foreground-muted">
            Unlock more icons from the shop when it launches!
          </p>
        </div>
      )}

      {/* Info */}
      <div className="rounded-xl border border-blue-500/30 bg-blue-500/5 p-4">
        <p className="text-sm text-foreground-muted">
          <strong className="text-blue-400">Tip:</strong> These icons can be used when creating or editing habits. 
          Go to <Link href="/habits/new" className="text-primary hover:underline">Create Habit</Link> to use them.
        </p>
      </div>
    </div>
  )
}
