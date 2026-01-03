'use client'

import { useEffect } from 'react'
import { Sun, Moon, Monitor, Check } from 'lucide-react'

interface ThemeSettingsProps {
  theme: string
  onUpdate: (theme: string) => void
  saving: boolean
}

export function ThemeSettings({ theme, onUpdate, saving }: ThemeSettingsProps) {
  const themes = [
    { id: 'light', label: 'Light', icon: Sun, description: 'Bright and clean' },
    { id: 'dark', label: 'Dark', icon: Moon, description: 'Easy on the eyes' },
    { id: 'system', label: 'System', icon: Monitor, description: 'Match device' },
  ]

  useEffect(() => {
    const applyTheme = (t: string) => {
      if (t === 'system') {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
        document.documentElement.classList.toggle('dark', prefersDark)
      } else {
        document.documentElement.classList.toggle('dark', t === 'dark')
      }
      localStorage.setItem('theme', t)
    }
    applyTheme(theme)
  }, [theme])

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-sm font-medium text-foreground">Theme</h3>
        <p className="text-xs text-foreground-muted mt-0.5">Choose your preferred appearance</p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {themes.map((t) => {
          const Icon = t.icon
          const isActive = theme === t.id

          return (
            <button
              key={t.id}
              onClick={() => onUpdate(t.id)}
              disabled={saving}
              className={`relative flex flex-col items-center gap-2 rounded-xl border-2 p-4 transition-all ${
                isActive
                  ? 'border-primary bg-primary/5'
                  : 'border-border hover:border-primary/50 hover:bg-surface'
              }`}
            >
              {isActive && (
                <div className="absolute top-2 right-2">
                  <div className="flex h-5 w-5 items-center justify-center rounded-full bg-primary">
                    <Check size={12} className="text-white" />
                  </div>
                </div>
              )}
              <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${
                isActive ? 'bg-primary/20' : 'bg-surface'
              }`}>
                <Icon className={`h-6 w-6 ${isActive ? 'text-primary' : 'text-foreground-muted'}`} />
              </div>
              <div className="text-center">
                <p className={`text-sm font-medium ${isActive ? 'text-primary' : 'text-foreground'}`}>
                  {t.label}
                </p>
                <p className="text-[10px] text-foreground-muted">{t.description}</p>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
