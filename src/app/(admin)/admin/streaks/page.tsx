'use client'

import { useState } from 'react'
import { Flame, Save, Plus, Trash2, Gift, Zap, Coins } from 'lucide-react'

interface StreakMilestone {
  days: number
  xp_reward: number
  coin_reward: number
  badge_key: string | null
  title: string
}

export default function StreaksPage() {
  const [saving, setSaving] = useState(false)
  const [freezeLimit, setFreezeLimit] = useState(2)
  const [freezeCost, setFreezeCost] = useState(50)
  const [dailyXpBonus, setDailyXpBonus] = useState(10)
  const [milestones, setMilestones] = useState<StreakMilestone[]>([
    { days: 7, xp_reward: 100, coin_reward: 50, badge_key: 'streak_7', title: 'Week Warrior' },
    { days: 14, xp_reward: 200, coin_reward: 100, badge_key: 'streak_14', title: 'Two Week Champion' },
    { days: 30, xp_reward: 500, coin_reward: 250, badge_key: 'streak_30', title: 'Monthly Master' },
    { days: 60, xp_reward: 1000, coin_reward: 500, badge_key: 'streak_60', title: 'Dedication Pro' },
    { days: 90, xp_reward: 2000, coin_reward: 1000, badge_key: 'streak_90', title: 'Quarter Legend' },
    { days: 180, xp_reward: 5000, coin_reward: 2500, badge_key: 'streak_180', title: 'Half Year Hero' },
    { days: 365, xp_reward: 10000, coin_reward: 5000, badge_key: 'streak_365', title: 'Year Champion' },
  ])

  const addMilestone = () => {
    const lastDays = milestones.length > 0 ? milestones[milestones.length - 1].days : 0
    setMilestones([...milestones, {
      days: lastDays + 7,
      xp_reward: 100,
      coin_reward: 50,
      badge_key: null,
      title: 'New Milestone',
    }])
  }

  const updateMilestone = (index: number, field: keyof StreakMilestone, value: any) => {
    const updated = [...milestones]
    updated[index] = { ...updated[index], [field]: value }
    setMilestones(updated)
  }

  const removeMilestone = (index: number) => {
    setMilestones(milestones.filter((_, i) => i !== index))
  }

  async function saveConfig() {
    setSaving(true)
    try {
      await fetch('/api/admin/streaks/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          freeze_limit: freezeLimit,
          freeze_cost: freezeCost,
          daily_xp_bonus: dailyXpBonus,
          milestones,
        }),
      })
      alert('Streak configuration saved!')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Streak Configuration</h1>
          <p className="text-foreground-muted">Configure streak mechanics and milestones</p>
        </div>
        <button
          onClick={saveConfig}
          disabled={saving}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50 transition-colors"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save Config'}
        </button>
      </div>

      {/* General Settings */}
      <div className="rounded-xl border border-border bg-card p-6">
        <h2 className="text-lg font-semibold text-foreground mb-4">General Settings</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label className="block text-sm font-medium text-foreground mb-1">Streak Freeze Limit</label>
            <input
              type="number"
              min="0"
              value={freezeLimit}
              onChange={(e) => setFreezeLimit(parseInt(e.target.value) || 0)}
              className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
            />
            <p className="text-xs text-foreground-muted mt-1">Max freezes per month</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground mb-1">Freeze Cost (Coins)</label>
            <input
              type="number"
              min="0"
              value={freezeCost}
              onChange={(e) => setFreezeCost(parseInt(e.target.value) || 0)}
              className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
            />
            <p className="text-xs text-foreground-muted mt-1">Cost to use a freeze</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground mb-1">Daily XP Bonus</label>
            <input
              type="number"
              min="0"
              value={dailyXpBonus}
              onChange={(e) => setDailyXpBonus(parseInt(e.target.value) || 0)}
              className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
            />
            <p className="text-xs text-foreground-muted mt-1">Bonus XP per streak day</p>
          </div>
        </div>
      </div>

      {/* Milestones */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-6 py-4 bg-card-hover border-b border-border flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">Streak Milestones</h2>
          <button
            onClick={addMilestone}
            className="flex items-center gap-2 px-3 py-1.5 bg-primary text-white rounded-lg hover:bg-primary/90 text-sm"
          >
            <Plus className="h-4 w-4" />
            Add Milestone
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-card-hover border-b border-border">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Days</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Title</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">XP Reward</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Coin Reward</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Badge Key</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-foreground-muted uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {milestones.map((milestone, index) => (
                <tr key={index} className="hover:bg-card-hover transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Flame className="h-4 w-4 text-orange-400" />
                      <input
                        type="number"
                        min="1"
                        value={milestone.days}
                        onChange={(e) => updateMilestone(index, 'days', parseInt(e.target.value) || 1)}
                        className="w-20 px-2 py-1 rounded border border-border bg-background text-foreground"
                      />
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="text"
                      value={milestone.title}
                      onChange={(e) => updateMilestone(index, 'title', e.target.value)}
                      className="w-full px-2 py-1 rounded border border-border bg-background text-foreground"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <Zap className="h-4 w-4 text-purple-400" />
                      <input
                        type="number"
                        min="0"
                        value={milestone.xp_reward}
                        onChange={(e) => updateMilestone(index, 'xp_reward', parseInt(e.target.value) || 0)}
                        className="w-24 px-2 py-1 rounded border border-border bg-background text-foreground"
                      />
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <Coins className="h-4 w-4 text-amber-400" />
                      <input
                        type="number"
                        min="0"
                        value={milestone.coin_reward}
                        onChange={(e) => updateMilestone(index, 'coin_reward', parseInt(e.target.value) || 0)}
                        className="w-24 px-2 py-1 rounded border border-border bg-background text-foreground"
                      />
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="text"
                      value={milestone.badge_key || ''}
                      onChange={(e) => updateMilestone(index, 'badge_key', e.target.value || null)}
                      placeholder="badge_key"
                      className="w-full px-2 py-1 rounded border border-border bg-background text-foreground text-sm"
                    />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => removeMilestone(index)}
                      className="p-2 rounded-lg text-red-400 hover:bg-red-500/20 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Preview */}
      <div className="rounded-xl border border-border bg-card p-6">
        <h2 className="text-lg font-semibold text-foreground mb-4">Milestone Preview</h2>
        <div className="flex flex-wrap gap-4">
          {milestones.map((milestone, index) => (
            <div key={index} className="flex items-center gap-3 p-3 rounded-lg bg-card-hover">
              <div className="h-10 w-10 rounded-full bg-orange-500/20 flex items-center justify-center">
                <Flame className="h-5 w-5 text-orange-400" />
              </div>
              <div>
                <p className="font-medium text-foreground">{milestone.days} Days</p>
                <p className="text-xs text-foreground-muted">{milestone.title}</p>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="text-purple-400">{milestone.xp_reward} XP</span>
                <span className="text-amber-400">{milestone.coin_reward} 🪙</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
