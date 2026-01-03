'use client'

import { useState, useEffect } from 'react'
import { 
  CheckCircle, Clock, Sparkles, Target, Timer, Calendar,
  BookOpen, ShoppingBag, Trophy, Users, Bell, BarChart3, Smartphone,
  Globe, Brain, Music, Gift, Shield,
  Rocket, Star, Vote, ThumbsUp, Loader2, Send
} from 'lucide-react'

type Status = 'completed' | 'in-progress' | 'planned' | 'considering'

interface RoadmapItem {
  title: string
  description: string
  status: Status
  icon: React.ComponentType<{ className?: string }>
}

interface RoadmapSection {
  title: string
  description: string
  items: RoadmapItem[]
}

interface FeatureFromDB {
  id: string
  title: string
  description: string
  category: string
  status: Status
  votes: number
  quarter: string | null
}

// Static completed features
const completedFeatures: RoadmapSection[] = [
  {
    title: 'Core Features & Productivity',
    description: 'Essential habit tracking and focus tools',
    items: [
      { title: 'Habit Tracking', description: 'Create, edit, delete habits with boolean & numeric types', status: 'completed', icon: Target },
      { title: 'Streak System', description: 'Per-habit streaks with longest streak records', status: 'completed', icon: Sparkles },
      { title: 'XP & Leveling', description: 'Earn XP and level up as you complete habits', status: 'completed', icon: Trophy },
      { title: 'Focus Timer', description: 'Pomodoro timer with auto-complete habits', status: 'completed', icon: Timer },
      { title: 'Custom Scheduling', description: 'Daily, weekdays, weekends, or custom days', status: 'completed', icon: Calendar },
    ]
  },
  {
    title: 'Calendar & Planning',
    description: 'Visualize and plan your habits',
    items: [
      { title: 'Calendar Views', description: 'Monthly and weekly habit overview', status: 'completed', icon: Calendar },
      { title: 'Google Calendar Sync', description: 'Two-way sync with Google Calendar', status: 'completed', icon: Calendar },
    ]
  },
  {
    title: 'Journal & Reflection',
    description: 'Daily journaling and mood tracking',
    items: [
      { title: 'Daily Journal', description: 'Write daily reflections and gratitude', status: 'completed', icon: BookOpen },
      { title: 'Mood Tracking', description: '5-level mood selection with history', status: 'completed', icon: BookOpen },
    ]
  },
  {
    title: 'Gamification & Rewards',
    description: 'Make habit building fun',
    items: [
      { title: 'Achievement System', description: '50+ achievements to unlock', status: 'completed', icon: Trophy },
      { title: 'Reward Shop', description: 'Spend coins on avatars, frames, power-ups', status: 'completed', icon: ShoppingBag },
      { title: 'Streak Freeze', description: 'Protect streaks with coins', status: 'completed', icon: Shield },
    ]
  },
  {
    title: 'Social Features',
    description: 'Connect with friends and compete',
    items: [
      { title: 'Friend System', description: 'Add friends and view their progress', status: 'completed', icon: Users },
      { title: 'Leaderboards', description: 'Compete on XP and streak rankings', status: 'completed', icon: Trophy },
      { title: 'Public Profiles', description: 'Share your habit journey', status: 'completed', icon: Users },
    ]
  },
  {
    title: 'Analytics & Insights',
    description: 'Understand your habit patterns',
    items: [
      { title: 'Dashboard Stats', description: 'Overview of completions, streaks, XP', status: 'completed', icon: BarChart3 },
      { title: 'Weekly Reports', description: 'Detailed period analytics', status: 'completed', icon: BarChart3 },
    ]
  },
  {
    title: 'Platform & Apps',
    description: 'Access your habits anywhere',
    items: [
      { title: 'Web App', description: 'Responsive app for desktop and mobile', status: 'completed', icon: Globe },
      { title: 'Push Notifications', description: 'Browser and mobile notifications', status: 'completed', icon: Bell },
    ]
  },
]

const categoryIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  productivity: Music,
  calendar: Calendar,
  journal: BookOpen,
  gamification: Gift,
  social: Users,
  analytics: Brain,
  platform: Smartphone,
  general: Star,
}

const statusConfig = {
  completed: { label: 'Completed', color: 'bg-green-500/10 text-green-400 border-green-500/20', icon: CheckCircle },
  'in-progress': { label: 'In Progress', color: 'bg-blue-500/10 text-blue-400 border-blue-500/20', icon: Clock },
  planned: { label: 'Planned', color: 'bg-purple-500/10 text-purple-400 border-purple-500/20', icon: Rocket },
  considering: { label: 'Considering', color: 'bg-amber-500/10 text-amber-400 border-amber-500/20', icon: Vote },
}

const categories = [
  { value: 'general', label: 'General' },
  { value: 'productivity', label: 'Productivity' },
  { value: 'calendar', label: 'Calendar' },
  { value: 'journal', label: 'Journal' },
  { value: 'gamification', label: 'Gamification' },
  { value: 'social', label: 'Social' },
  { value: 'analytics', label: 'Analytics' },
  { value: 'platform', label: 'Platform & Apps' },
]


export default function RoadmapPage() {
  const [dynamicFeatures, setDynamicFeatures] = useState<FeatureFromDB[]>([])
  const [loading, setLoading] = useState(true)
  const [votingId, setVotingId] = useState<string | null>(null)
  const [votedIds, setVotedIds] = useState<Set<string>>(new Set())
  
  // Form state
  const [formTitle, setFormTitle] = useState('')
  const [formDescription, setFormDescription] = useState('')
  const [formCategory, setFormCategory] = useState('general')
  const [formEmail, setFormEmail] = useState('')
  const [formStatus, setFormStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [formMessage, setFormMessage] = useState('')

  useEffect(() => {
    fetchFeatures()
  }, [])

  const fetchFeatures = async () => {
    try {
      const res = await fetch('/api/features')
      const data = await res.json()
      if (data.features) {
        setDynamicFeatures(data.features)
      }
    } catch (error) {
      console.error('Error fetching features:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleVote = async (featureId: string) => {
    if (votedIds.has(featureId)) return
    
    setVotingId(featureId)
    try {
      const res = await fetch(`/api/features/${featureId}/vote`, { method: 'POST' })
      const data = await res.json()
      
      if (res.ok) {
        setVotedIds(prev => new Set([...prev, featureId]))
        setDynamicFeatures(prev => 
          prev.map(f => f.id === featureId ? { ...f, votes: data.votes } : f)
        )
      }
    } catch (error) {
      console.error('Error voting:', error)
    } finally {
      setVotingId(null)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formTitle.trim() || formTitle.length < 5) {
      setFormStatus('error')
      setFormMessage('Title must be at least 5 characters')
      return
    }

    setFormStatus('loading')
    try {
      const res = await fetch('/api/features', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: formTitle,
          description: formDescription,
          category: formCategory,
          email: formEmail
        })
      })

      if (res.ok) {
        setFormStatus('success')
        setFormMessage('Thank you! Your feature request has been submitted.')
        setFormTitle('')
        setFormDescription('')
        setFormCategory('general')
        setFormEmail('')
        fetchFeatures()
      } else {
        const data = await res.json()
        setFormStatus('error')
        setFormMessage(data.error || 'Failed to submit')
      }
    } catch {
      setFormStatus('error')
      setFormMessage('Something went wrong')
    }
  }

  // Group dynamic features by status
  const inProgressFeatures = dynamicFeatures.filter(f => f.status === 'in-progress')
  const plannedFeatures = dynamicFeatures.filter(f => f.status === 'planned')
  const consideringFeatures = dynamicFeatures.filter(f => f.status === 'considering')

  const completedCount = completedFeatures.flatMap(s => s.items).length
  const totalCount = completedCount + dynamicFeatures.length


  return (
    <div className="min-h-screen py-16 px-4">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-6">
            <Rocket className="h-4 w-4" />
            Product Roadmap
          </div>
          
          <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
            What We&apos;re Building
          </h1>
          
          <p className="text-lg text-foreground-muted max-w-2xl mx-auto mb-8">
            See what&apos;s completed, in progress, and planned for Daily Habit OS. 
            Vote for features you want to see next!
          </p>

          {/* Progress */}
          <div className="inline-flex items-center gap-4 px-6 py-3 bg-card border border-border rounded-xl">
            <div className="text-left">
              <p className="text-2xl font-bold text-foreground">{completedCount}/{totalCount}</p>
              <p className="text-sm text-foreground-muted">Features Shipped</p>
            </div>
            <div className="w-32 h-2 bg-surface rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-green-500 to-emerald-500 rounded-full"
                style={{ width: `${(completedCount / totalCount) * 100}%` }}
              />
            </div>
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap justify-center gap-3 mb-12">
          {Object.entries(statusConfig).map(([key, config]) => (
            <div key={key} className={`flex items-center gap-2 px-3 py-1.5 rounded-full border ${config.color}`}>
              <config.icon className="h-4 w-4" />
              <span className="text-sm font-medium">{config.label}</span>
            </div>
          ))}
        </div>

        {/* In Progress Section */}
        {inProgressFeatures.length > 0 && (
          <div className="mb-8">
            <div className="bg-card border border-blue-500/20 rounded-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-border bg-blue-500/5">
                <div className="flex items-center gap-2">
                  <Clock className="h-5 w-5 text-blue-400" />
                  <h2 className="text-xl font-semibold text-foreground">In Progress</h2>
                </div>
                <p className="text-sm text-foreground-muted">Currently being developed</p>
              </div>
              <div className="divide-y divide-border">
                {inProgressFeatures.map((feature) => (
                  <FeatureRow key={feature.id} feature={feature} onVote={handleVote} votingId={votingId} votedIds={votedIds} />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Planned Section */}
        {plannedFeatures.length > 0 && (
          <div className="mb-8">
            <div className="bg-card border border-purple-500/20 rounded-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-border bg-purple-500/5">
                <div className="flex items-center gap-2">
                  <Rocket className="h-5 w-5 text-purple-400" />
                  <h2 className="text-xl font-semibold text-foreground">Planned</h2>
                </div>
                <p className="text-sm text-foreground-muted">Coming soon</p>
              </div>
              <div className="divide-y divide-border">
                {plannedFeatures.map((feature) => (
                  <FeatureRow key={feature.id} feature={feature} onVote={handleVote} votingId={votingId} votedIds={votedIds} />
                ))}
              </div>
            </div>
          </div>
        )}


        {/* Considering Section */}
        {consideringFeatures.length > 0 && (
          <div className="mb-8">
            <div className="bg-card border border-amber-500/20 rounded-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-border bg-amber-500/5">
                <div className="flex items-center gap-2">
                  <Vote className="h-5 w-5 text-amber-400" />
                  <h2 className="text-xl font-semibold text-foreground">Considering</h2>
                </div>
                <p className="text-sm text-foreground-muted">Vote to help us prioritize</p>
              </div>
              <div className="divide-y divide-border">
                {consideringFeatures.map((feature) => (
                  <FeatureRow key={feature.id} feature={feature} onVote={handleVote} votingId={votingId} votedIds={votedIds} showVoteButton />
                ))}
              </div>
            </div>
          </div>
        )}

        {loading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        )}

        {/* Completed Sections */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-6">
            <CheckCircle className="h-5 w-5 text-green-400" />
            <h2 className="text-xl font-semibold text-foreground">Completed Features</h2>
          </div>
          <div className="space-y-6">
            {completedFeatures.map((section, i) => (
              <div key={i} className="bg-card border border-border rounded-2xl overflow-hidden">
                <div className="px-6 py-4 border-b border-border bg-surface/50">
                  <h3 className="text-lg font-semibold text-foreground">{section.title}</h3>
                  <p className="text-sm text-foreground-muted">{section.description}</p>
                </div>
                <div className="divide-y divide-border">
                  {section.items.map((item, j) => (
                    <div key={j} className="px-6 py-4 flex items-start gap-4">
                      <div className="p-2 rounded-lg bg-green-500/10">
                        <item.icon className="h-5 w-5 text-green-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium text-foreground">{item.title}</h4>
                        <p className="text-sm text-foreground-muted">{item.description}</p>
                      </div>
                      <span className="flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium border bg-green-500/10 text-green-400 border-green-500/20">
                        <CheckCircle className="h-3 w-3" />
                        Completed
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>


        {/* Feature Request Form */}
        <div className="mt-16">
          <div className="bg-gradient-to-r from-primary/10 via-purple-500/10 to-pink-500/10 border border-white/10 rounded-2xl p-8">
            <div className="text-center mb-8">
              <Star className="h-10 w-10 text-yellow-400 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-foreground mb-2">Suggest a Feature</h2>
              <p className="text-foreground-muted max-w-md mx-auto">
                Have an idea? We&apos;d love to hear it! Submit your feature request below.
              </p>
            </div>

            {formStatus === 'success' ? (
              <div className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-green-500/10 border border-green-500/20 text-green-400">
                <CheckCircle className="h-5 w-5" />
                <span className="font-medium">{formMessage}</span>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="max-w-xl mx-auto space-y-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">Feature Title *</label>
                  <input
                    type="text"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder="e.g., Dark mode for mobile app"
                    className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50"
                    maxLength={200}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">Description</label>
                  <textarea
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder="Describe your feature idea in detail..."
                    rows={3}
                    className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50 resize-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">Category</label>
                    <select
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl bg-[#1a1a2e] border border-white/10 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50 appearance-none cursor-pointer"
                      style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%239ca3af'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center', backgroundSize: '20px' }}
                    >
                      {categories.map(cat => (
                        <option key={cat.value} value={cat.value} className="bg-[#1a1a2e] text-foreground">{cat.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">Email (optional)</label>
                    <input
                      type="email"
                      value={formEmail}
                      onChange={(e) => setFormEmail(e.target.value)}
                      placeholder="Get notified when shipped"
                      className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50"
                    />
                  </div>
                </div>

                {formStatus === 'error' && (
                  <p className="text-sm text-red-400">{formMessage}</p>
                )}

                <button
                  type="submit"
                  disabled={formStatus === 'loading'}
                  className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-primary to-purple-500 text-white font-semibold rounded-xl hover:shadow-lg hover:shadow-primary/25 transition-all disabled:opacity-50"
                >
                  {formStatus === 'loading' ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <>
                      <Send className="h-5 w-5" />
                      Submit Feature Request
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}


function FeatureRow({ 
  feature, 
  onVote, 
  votingId, 
  votedIds,
  showVoteButton = false 
}: { 
  feature: FeatureFromDB
  onVote: (id: string) => void
  votingId: string | null
  votedIds: Set<string>
  showVoteButton?: boolean
}) {
  const config = statusConfig[feature.status]
  const Icon = categoryIcons[feature.category] || Star
  const hasVoted = votedIds.has(feature.id)

  return (
    <div className="px-6 py-4 flex items-start gap-4 hover:bg-surface/30 transition-colors">
      <div className={`p-2 rounded-lg ${config.color.split(' ')[0]}`}>
        <Icon className="h-5 w-5 text-foreground-muted" />
      </div>
      
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <h3 className="font-medium text-foreground">{feature.title}</h3>
          {feature.quarter && (
            <span className="text-xs text-foreground-muted bg-surface px-2 py-0.5 rounded">
              {feature.quarter}
            </span>
          )}
        </div>
        <p className="text-sm text-foreground-muted">{feature.description}</p>
      </div>
      
      <div className="flex items-center gap-2">
        {showVoteButton ? (
          <button
            onClick={() => onVote(feature.id)}
            disabled={votingId === feature.id || hasVoted}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
              hasVoted 
                ? 'bg-green-500/10 text-green-400 cursor-default'
                : 'bg-white/5 text-foreground-muted hover:bg-white/10 hover:text-foreground'
            }`}
          >
            {votingId === feature.id ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ThumbsUp className={`h-4 w-4 ${hasVoted ? 'fill-current' : ''}`} />
            )}
            {feature.votes}
          </button>
        ) : (
          <div className="flex items-center gap-1 text-sm text-foreground-muted">
            <ThumbsUp className="h-4 w-4" />
            {feature.votes}
          </div>
        )}
        <span className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium border ${config.color}`}>
          <config.icon className="h-3 w-3" />
          {config.label}
        </span>
      </div>
    </div>
  )
}
