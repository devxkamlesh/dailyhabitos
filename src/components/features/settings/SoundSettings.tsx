'use client'

import { Volume2, VolumeX } from 'lucide-react'

interface SoundSettingsProps {
  enabled: boolean
  onUpdate: (enabled: boolean) => void
  saving: boolean
}

export function SoundSettings({ enabled, onUpdate, saving }: SoundSettingsProps) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-border bg-surface/50 p-4">
      <div className="flex items-center gap-3">
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${
          enabled ? 'bg-green-500/10' : 'bg-foreground-muted/10'
        }`}>
          {enabled ? (
            <Volume2 className="h-5 w-5 text-green-500" />
          ) : (
            <VolumeX className="h-5 w-5 text-foreground-muted" />
          )}
        </div>
        <div>
          <h3 className="text-sm font-medium text-foreground">Sound Effects</h3>
          <p className="text-xs text-foreground-muted">Play sounds on habit completion</p>
        </div>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        aria-label="Sound effects"
        onClick={() => onUpdate(!enabled)}
        disabled={saving}
        className={`relative h-7 w-12 rounded-full transition-all disabled:opacity-50 ${
          enabled 
            ? 'bg-green-500' 
            : 'bg-foreground-muted/30'
        }`}
      >
        <span
          className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition-all ${
            enabled ? 'left-6' : 'left-1'
          }`}
        />
      </button>
    </div>
  )
}
