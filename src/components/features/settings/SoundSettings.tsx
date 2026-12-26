import { Volume2, VolumeX } from 'lucide-react'
import { SettingBlock, Switch } from './SettingBlock'

export function SoundSettings({ enabled, saving, onUpdate }: { enabled: boolean; saving: boolean; onUpdate: (enabled: boolean) => void }) {
  return (
    <SettingBlock
      icon={enabled ? Volume2 : VolumeX} tone="green" title="Sound" text="A short sound when the focus timer is over."
      action={<Switch label="Sound" on={enabled} disabled={saving} onChange={onUpdate} />}
    />
  )
}
