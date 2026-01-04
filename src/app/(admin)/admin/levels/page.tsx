'use client'

import { useState, useEffect } from 'react'
import { TrendingUp, Save, RefreshCw, Zap, Coins, Gift, ChevronDown, ChevronUp } from 'lucide-react'

interface LevelConfig {
  level: number
  xp_required: number
  total_xp: number
  coin_reward: number
  gem_reward: number
  unlock_feature: string | null
}

export default function LevelsPage() {
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [xpBase, setXpBase] = useState(500)
  const [xpMultiplier, setXpMultiplier] = useState(0.1)
  const [coinRewardBase, setCoinRewardBase] = useState(50)
  const [gemRewardInterval, setGemRewardInterval] = useState(5)
  const [showAllLevels, setShowAllLevels] = useState(false)

  useEffect(() => {
    async function loadConfig() {
      try {
        const res = await fetch('/api/admin/levels/config')
        if (res.ok) {
          const data = await res.json()
          if (data.success && data.data) {
            setXpBase(data.data.xp_base || 500)
            setXpMultiplier(data.data.xp_multiplier || 0.1)
            setCoinRewardBase(data.data.coin_reward_base || 50)
            setGemRewardInterval(data.data.gem_reward_interval || 5)
          }
        }
      } catch (error) {
        console.error('Failed to load config:', error)
      } finally {
        setLoading(false)
      }
    }
    loadConfig()
  }, [])

  // Calculate levels based on formula
  const calculateLevels = (): LevelConfig[] => {
    const levels: LevelConfig[] = []
    let totalXp = 0
    
    for (let level = 1; level <= 100; level++) {
      const xpRequired = Math.floor(xpBase * level * (1 + level * xpMultiplier))
      totalXp += level > 1 ? levels[level - 2].xp_required : 0
      
      levels.push({
        level,
        xp_required: xpRequired,
        total_xp: totalXp,
        coin_reward: coinRewardBase * level,
        gem_reward: level % gemRewardInterval === 0 ? Math.floor(level / gemRewardInterval) : 0,
        unlock_feature: getUnlockFeature(level),
      })
    }
    
    return levels
  }

  const getUnlockFeature = (level: number): string | null => {
    const unlocks: Record<number, string> = {
      5: 'Custom habit icons',
      10: 'Profile themes',
      15: 'Advanced analytics',
      20: 'Custom reminders',
      25: 'Habit templates',
      30: 'Social features',
      50: 'Premium badge',
      75: 'Exclusive themes',
      100: 'Legend status',
    }
    return unlocks[level] || null
  }

  const levels = calculateLevels()

  async function saveConfig() {
    setSaving(true)
    try {
      const res = await fetch('/api/admin/levels/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          xp_base: xpBase,
          xp_multiplier: xpMultiplier,
          coin_reward_base: coinRewardBase,
          gem_reward_interval: gemRewardInterval,
        }),
      })
      if (res.ok) {
        alert('Level configuration saved!')
      }
    } catch (error) {
      console.error('Failed to save:', error)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-card-hover rounded animate-pulse" />
        <div className="grid gap-4 md:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 bg-card-hover rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Level Configuration</h1>
          <p className="text-foreground-muted">Configure XP requirements and level rewards</p>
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

      {/* Configuration */}
      <div className="rounded-xl border border-border bg-card p-6">
        <h2 className="text-lg font-semibold text-foreground mb-4">XP Formula Configuration</h2>
        <p className="text-sm text-foreground-muted mb-4">
          Formula: <code className="px-2 py-1 rounded bg-surface font-mono text-primary">XP = {xpBase} × level × (1 + level × {xpMultiplier})</code>
        </p>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-sm font-medium text-foreground mb-1">XP Base</label>
            <input
              type="number"
              value={xpBase}
              onChange={(e) => setXpBase(parseInt(e.target.value) || 500)}
              className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
            />
            <p className="text-xs text-foreground-muted mt-1">Base XP per level</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground mb-1">XP Multiplier</label>
            <input
              type="number"
              step="0.01"
              value={xpMultiplier}
              onChange={(e) => setXpMultiplier(parseFloat(e.target.value) || 0.1)}
              className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
            />
            <p className="text-xs text-foreground-muted mt-1">Scaling factor</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground mb-1">Coin Reward Base</label>
            <input
              type="number"
              value={coinRewardBase}
              onChange={(e) => setCoinRewardBase(parseInt(e.target.value) || 50)}
              className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
            />
            <p className="text-xs text-foreground-muted mt-1">Coins = base × level</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground mb-1">Gem Reward Interval</label>
            <input
              type="number"
              value={gemRewardInterval}
              onChange={(e) => setGemRewardInterval(parseInt(e.target.value) || 5)}
              className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
            />
            <p className="text-xs text-foreground-muted mt-1">Gems every N levels</p>
          </div>
        </div>
      </div>

      {/* Preview Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-500/20">
              <Zap className="h-5 w-5 text-blue-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-blue-400">{levels[9]?.xp_required.toLocaleString()}</p>
              <p className="text-xs text-foreground-muted">Level 10 XP</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-purple-500/20">
              <Zap className="h-5 w-5 text-purple-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-purple-400">{levels[49]?.xp_required.toLocaleString()}</p>
              <p className="text-xs text-foreground-muted">Level 50 XP</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-amber-500/20">
              <Zap className="h-5 w-5 text-amber-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-amber-400">{levels[99]?.xp_required.toLocaleString()}</p>
              <p className="text-xs text-foreground-muted">Level 100 XP</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-green-500/20">
              <TrendingUp className="h-5 w-5 text-green-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-green-400">{levels[99]?.total_xp.toLocaleString()}</p>
              <p className="text-xs text-foreground-muted">Total XP to 100</p>
            </div>
          </div>
        </div>
      </div>

      {/* Level Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-6 py-4 bg-card-hover border-b border-border flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">Level Preview</h2>
          <button
            onClick={() => setShowAllLevels(!showAllLevels)}
            className="flex items-center gap-1 text-sm text-primary hover:underline"
          >
            {showAllLevels ? 'Show Less' : 'Show All 100'}
            {showAllLevels ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        </div>
        <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
          <table className="w-full">
            <thead className="bg-card-hover border-b border-border sticky top-0">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Level</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">XP Required</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Total XP</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Coins</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Gems</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Unlock</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {(showAllLevels ? levels : levels.slice(0, 25)).map((level) => (
                <tr key={level.level} className={`hover:bg-card-hover transition-colors ${level.unlock_feature ? 'bg-primary/5' : ''}`}>
                  <td className="px-4 py-3">
                    <span className={`font-bold ${level.level % 10 === 0 ? 'text-primary' : 'text-foreground'}`}>
                      {level.level}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-1 text-purple-400">
                      <Zap className="h-4 w-4" />
                      {level.xp_required.toLocaleString()}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-foreground-muted">
                    {level.total_xp.toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-1 text-amber-400">
                      <Coins className="h-4 w-4" />
                      {level.coin_reward}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {level.gem_reward > 0 && (
                      <span className="flex items-center gap-1 text-emerald-400">
                        <Gift className="h-4 w-4" />
                        {level.gem_reward}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {level.unlock_feature && (
                      <span className="px-2 py-1 rounded text-xs font-medium bg-primary/20 text-primary">
                        {level.unlock_feature}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!showAllLevels && (
          <div className="px-4 py-3 border-t border-border text-center text-sm text-foreground-muted">
            Showing levels 1-25 of 100
          </div>
        )}
      </div>
    </div>
  )
}
