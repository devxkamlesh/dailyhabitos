'use client'

import { useState, useEffect } from 'react'
import { 
  X, User, Mail, Calendar, Clock, Flame, Trophy, Zap, Coins, Crown,
  Tag, Shield, Ban, UserCheck, Gift, Bell, Edit, ExternalLink, 
  TrendingUp, Target, CheckCircle2, AlertTriangle, Loader2, Plus,
  Sparkles, Heart, Star, BadgeCheck, GitBranch, FlaskConical, Trash2,
  CreditCard, History, MessageSquare, StickyNote
} from 'lucide-react'

interface UserTag {
  id: string
  name: string
  icon: string
  color: string
  bg_color: string
}

interface DrawerUser {
  id: string
  email: string
  username: string | null
  display_name: string | null
  avatar_config: any
  plan: string
  is_banned: boolean
  created_at: string
  last_active: string | null
  level: number
  total_xp: number
  coins: number
  current_streak: number
  longest_streak: number
  tags: UserTag[]
}

interface CustomTag {
  id: string
  name: string
  icon: string
  color: string
  bg_color: string
  is_active: boolean
}

interface UserProfileDrawerProps {
  user: DrawerUser | null
  isOpen: boolean
  onClose: () => void
  allTags: CustomTag[]
  onRefresh: () => void
}

const iconMap: Record<string, any> = {
  'sparkles': Sparkles, 'crown': Crown, 'shield': Shield, 'heart': Heart,
  'flame': Flame, 'star': Star, 'badge-check': BadgeCheck, 'git-branch': GitBranch,
  'flask-conical': FlaskConical, 'tag': Tag,
}

export function UserProfileDrawer({ user, isOpen, onClose, allTags, onRefresh }: UserProfileDrawerProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'tags' | 'actions' | 'notes'>('overview')
  const [loading, setLoading] = useState(false)
  const [detailedUser, setDetailedUser] = useState<any>(null)
  const [adminNote, setAdminNote] = useState('')
  const [savingNote, setSavingNote] = useState(false)
  const [assigningTag, setAssigningTag] = useState(false)
  const [rewardAmount, setRewardAmount] = useState('')
  const [rewardType, setRewardType] = useState<'xp' | 'coins'>('xp')
  const [givingReward, setGivingReward] = useState(false)

  // Fetch detailed user data when drawer opens
  useEffect(() => {
    if (isOpen && user) {
      fetchDetailedUser()
    }
  }, [isOpen, user?.id])

  const fetchDetailedUser = async () => {
    if (!user) return
    setLoading(true)
    try {
      const res = await fetch(`/api/admin/users/${user.id}`)
      const data = await res.json()
      if (data.success) {
        setDetailedUser(data.data)
        setAdminNote(data.data.admin_note || '')
      }
    } catch (error) {
      console.error('Failed to fetch user details:', error)
    } finally {
      setLoading(false)
    }
  }

  const assignTag = async (tagId: string) => {
    if (!user) return
    setAssigningTag(true)
    try {
      const res = await fetch('/api/admin/tags/assign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: user.id, tag_id: tagId }),
      })
      const data = await res.json()
      if (data.success) {
        onRefresh()
        fetchDetailedUser()
      }
    } catch (error) {
      console.error('Failed to assign tag:', error)
    } finally {
      setAssigningTag(false)
    }
  }

  const removeTag = async (tagId: string) => {
    if (!user) return
    try {
      await fetch('/api/admin/tags/assign', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: user.id, tag_id: tagId }),
      })
      onRefresh()
      fetchDetailedUser()
    } catch (error) {
      console.error('Failed to remove tag:', error)
    }
  }

  const giveReward = async () => {
    if (!user || !rewardAmount) return
    setGivingReward(true)
    try {
      const res = await fetch('/api/admin/user-hub/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: rewardType === 'xp' ? 'give_xp' : 'give_coins',
          user_ids: [user.id],
          params: { amount: parseInt(rewardAmount) },
        }),
      })
      const data = await res.json()
      if (data.success) {
        alert(`${rewardType.toUpperCase()} given successfully!`)
        setRewardAmount('')
        onRefresh()
        fetchDetailedUser()
      }
    } catch (error) {
      console.error('Failed to give reward:', error)
    } finally {
      setGivingReward(false)
    }
  }

  const saveAdminNote = async () => {
    if (!user) return
    setSavingNote(true)
    try {
      await fetch(`/api/admin/users/${user.id}/note`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ note: adminNote }),
      })
      alert('Note saved!')
    } catch (error) {
      console.error('Failed to save note:', error)
    } finally {
      setSavingNote(false)
    }
  }

  if (!isOpen || !user) return null

  const userTags = user.tags || []
  const availableTags = allTags.filter(t => t.is_active && !userTags.some(ut => ut.id === t.id))

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-40 bg-black/50" onClick={onClose} />
      
      {/* Drawer */}
      <div className="fixed right-0 top-0 z-50 h-full w-full max-w-md bg-card border-l border-border shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border bg-surface">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <User className="h-5 w-5 text-primary" />
            User Profile
          </h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-card">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* User Header */}
        <div className="p-4 border-b border-border">
          <div className="flex items-start gap-4">
            <img
              src={`https://api.dicebear.com/7.x/${user.avatar_config?.style || 'adventurer'}/svg?seed=${user.avatar_config?.seed || user.username || user.id}`}
              alt=""
              className="h-16 w-16 rounded-full bg-surface ring-2 ring-primary/30"
            />
            <div className="flex-1 min-w-0">
              <h3 className="text-lg font-bold truncate">{user.display_name || 'No name'}</h3>
              <p className="text-sm text-foreground-muted truncate">{user.email}</p>
              {user.username && <p className="text-xs text-foreground-muted">@{user.username}</p>}
              <div className="flex items-center gap-2 mt-2">
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${getPlanBadge(user.plan)}`}>
                  {user.plan === 'premium' && <Crown className="h-3 w-3" />}
                  {user.plan.charAt(0).toUpperCase() + user.plan.slice(1)}
                </span>
                {user.is_banned && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-red-500/20 text-red-400">
                    <Ban className="h-3 w-3" /> Banned
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-4 gap-2 mt-4">
            <QuickStat icon={TrendingUp} label="Level" value={user.level} color="text-primary" />
            <QuickStat icon={Zap} label="XP" value={user.total_xp} color="text-purple-400" />
            <QuickStat icon={Coins} label="Coins" value={user.coins} color="text-amber-400" />
            <QuickStat icon={Flame} label="Streak" value={user.current_streak} color="text-orange-400" />
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-border">
          {(['overview', 'tags', 'actions', 'notes'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-2.5 text-sm font-medium transition ${activeTab === tab ? 'text-primary border-b-2 border-primary' : 'text-foreground-muted hover:text-foreground'}`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <div className="flex items-center justify-center h-32">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : (
            <>
              {activeTab === 'overview' && <OverviewTab user={user} detailedUser={detailedUser} />}
              {activeTab === 'tags' && (
                <TagsTab 
                  userTags={userTags} 
                  availableTags={availableTags} 
                  onAssign={assignTag} 
                  onRemove={removeTag}
                  assigning={assigningTag}
                />
              )}
              {activeTab === 'actions' && (
                <ActionsTab 
                  user={user}
                  rewardAmount={rewardAmount}
                  setRewardAmount={setRewardAmount}
                  rewardType={rewardType}
                  setRewardType={setRewardType}
                  onGiveReward={giveReward}
                  givingReward={givingReward}
                />
              )}
              {activeTab === 'notes' && (
                <NotesTab 
                  note={adminNote}
                  setNote={setAdminNote}
                  onSave={saveAdminNote}
                  saving={savingNote}
                />
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-border bg-surface">
          <a
            href={`/admin/users/${user.id}`}
            className="flex items-center justify-center gap-2 w-full py-2 rounded-lg bg-primary text-white font-medium hover:bg-primary/90"
          >
            <ExternalLink className="h-4 w-4" />
            View Full Profile
          </a>
        </div>
      </div>
    </>
  )
}

// Quick Stat Component
function QuickStat({ icon: Icon, label, value, color }: { icon: any; label: string; value: number; color: string }) {
  return (
    <div className="text-center p-2 rounded-lg bg-surface">
      <Icon className={`h-4 w-4 mx-auto ${color}`} />
      <p className="text-sm font-bold mt-1">{value.toLocaleString()}</p>
      <p className="text-[10px] text-foreground-muted">{label}</p>
    </div>
  )
}

// Overview Tab
function OverviewTab({ user, detailedUser }: { user: DrawerUser; detailedUser: any }) {
  return (
    <div className="space-y-4">
      {/* Account Info */}
      <Section title="Account Info">
        <InfoRow icon={Mail} label="Email" value={user.email} />
        <InfoRow icon={Calendar} label="Joined" value={formatDate(user.created_at)} />
        <InfoRow icon={Clock} label="Last Active" value={user.last_active ? formatDate(user.last_active) : 'Never'} />
        <InfoRow icon={Trophy} label="Best Streak" value={`${user.longest_streak} days`} />
      </Section>

      {/* Subscription */}
      {detailedUser?.subscription && (
        <Section title="Subscription">
          <InfoRow icon={CreditCard} label="Plan" value={detailedUser.subscription.plan_key || 'Free'} />
          <InfoRow icon={Calendar} label="Status" value={detailedUser.subscription.status || 'N/A'} />
          {detailedUser.subscription.expires_at && (
            <InfoRow icon={Clock} label="Expires" value={formatDate(detailedUser.subscription.expires_at)} />
          )}
        </Section>
      )}

      {/* Activity Summary */}
      <Section title="Activity">
        <div className="grid grid-cols-2 gap-2">
          <StatBox label="Total Habits" value={detailedUser?.habits_count || 0} />
          <StatBox label="Completions" value={detailedUser?.completions_count || 0} />
          <StatBox label="Perfect Days" value={detailedUser?.perfect_days || 0} />
          <StatBox label="Achievements" value={detailedUser?.achievements_count || 0} />
        </div>
      </Section>

      {/* Current Tags */}
      {user.tags.length > 0 && (
        <Section title="Tags">
          <div className="flex flex-wrap gap-1">
            {user.tags.map(tag => {
              const Icon = iconMap[tag.icon] || Tag
              return (
                <span
                  key={tag.id}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium"
                  style={{ backgroundColor: `${tag.bg_color}25`, color: tag.color }}
                >
                  <Icon className="h-3 w-3" />
                  {tag.name}
                </span>
              )
            })}
          </div>
        </Section>
      )}
    </div>
  )
}

// Tags Tab
function TagsTab({ userTags, availableTags, onAssign, onRemove, assigning }: {
  userTags: UserTag[]
  availableTags: CustomTag[]
  onAssign: (tagId: string) => void
  onRemove: (tagId: string) => void
  assigning: boolean
}) {
  return (
    <div className="space-y-4">
      {/* Current Tags */}
      <Section title="Assigned Tags">
        {userTags.length === 0 ? (
          <p className="text-sm text-foreground-muted">No tags assigned</p>
        ) : (
          <div className="space-y-2">
            {userTags.map(tag => {
              const Icon = iconMap[tag.icon] || Tag
              return (
                <div key={tag.id} className="flex items-center justify-between p-2 rounded-lg bg-surface">
                  <span
                    className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium"
                    style={{ backgroundColor: `${tag.bg_color}25`, color: tag.color }}
                  >
                    <Icon className="h-3 w-3" />
                    {tag.name}
                  </span>
                  <button
                    onClick={() => onRemove(tag.id)}
                    className="p-1 rounded hover:bg-red-500/20 text-foreground-muted hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </Section>

      {/* Available Tags */}
      <Section title="Add Tags">
        {availableTags.length === 0 ? (
          <p className="text-sm text-foreground-muted">All tags assigned</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {availableTags.map(tag => {
              const Icon = iconMap[tag.icon] || Tag
              return (
                <button
                  key={tag.id}
                  onClick={() => onAssign(tag.id)}
                  disabled={assigning}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium transition hover:ring-2 hover:ring-white/50 disabled:opacity-50"
                  style={{ backgroundColor: `${tag.bg_color}25`, color: tag.color }}
                >
                  <Plus className="h-3 w-3" />
                  <Icon className="h-3 w-3" />
                  {tag.name}
                </button>
              )
            })}
          </div>
        )}
      </Section>
    </div>
  )
}

// Actions Tab
function ActionsTab({ user, rewardAmount, setRewardAmount, rewardType, setRewardType, onGiveReward, givingReward }: {
  user: DrawerUser
  rewardAmount: string
  setRewardAmount: (v: string) => void
  rewardType: 'xp' | 'coins'
  setRewardType: (v: 'xp' | 'coins') => void
  onGiveReward: () => void
  givingReward: boolean
}) {
  return (
    <div className="space-y-4">
      {/* Give Rewards */}
      <Section title="Give Rewards">
        <div className="space-y-3">
          <div className="flex gap-2">
            <button
              onClick={() => setRewardType('xp')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg border transition ${rewardType === 'xp' ? 'border-purple-500 bg-purple-500/20 text-purple-400' : 'border-border text-foreground-muted hover:bg-surface'}`}
            >
              <Zap className="h-4 w-4" /> XP
            </button>
            <button
              onClick={() => setRewardType('coins')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg border transition ${rewardType === 'coins' ? 'border-amber-500 bg-amber-500/20 text-amber-400' : 'border-border text-foreground-muted hover:bg-surface'}`}
            >
              <Coins className="h-4 w-4" /> Coins
            </button>
          </div>
          <input
            type="number"
            min={1}
            max={10000}
            value={rewardAmount}
            onChange={(e) => setRewardAmount(e.target.value)}
            placeholder="Enter amount (1-10000)"
            className="w-full px-3 py-2 rounded-lg border border-border bg-surface text-sm"
          />
          <button
            onClick={onGiveReward}
            disabled={!rewardAmount || givingReward}
            className="w-full py-2 rounded-lg bg-primary text-white font-medium hover:bg-primary/90 disabled:opacity-50"
          >
            {givingReward ? 'Giving...' : `Give ${rewardType.toUpperCase()}`}
          </button>
        </div>
      </Section>

      {/* Quick Actions */}
      <Section title="Quick Actions">
        <div className="space-y-2">
          <a
            href={`/admin/users/${user.id}`}
            className="flex items-center gap-2 p-3 rounded-lg bg-surface hover:bg-surface/80 transition"
          >
            <User className="h-4 w-4 text-primary" />
            <span className="text-sm">View Full Profile</span>
          </a>
          <button className="flex items-center gap-2 p-3 rounded-lg bg-surface hover:bg-surface/80 transition w-full text-left">
            <Bell className="h-4 w-4 text-blue-400" />
            <span className="text-sm">Send Notification</span>
          </button>
          <button className="flex items-center gap-2 p-3 rounded-lg bg-surface hover:bg-surface/80 transition w-full text-left">
            <Mail className="h-4 w-4 text-green-400" />
            <span className="text-sm">Send Email</span>
          </button>
          {user.is_banned ? (
            <button className="flex items-center gap-2 p-3 rounded-lg bg-green-500/10 hover:bg-green-500/20 transition w-full text-left">
              <UserCheck className="h-4 w-4 text-green-400" />
              <span className="text-sm text-green-400">Unban User</span>
            </button>
          ) : (
            <button className="flex items-center gap-2 p-3 rounded-lg bg-red-500/10 hover:bg-red-500/20 transition w-full text-left">
              <Ban className="h-4 w-4 text-red-400" />
              <span className="text-sm text-red-400">Ban User</span>
            </button>
          )}
        </div>
      </Section>
    </div>
  )
}

// Notes Tab
function NotesTab({ note, setNote, onSave, saving }: {
  note: string
  setNote: (v: string) => void
  onSave: () => void
  saving: boolean
}) {
  return (
    <div className="space-y-4">
      <Section title="Admin Notes">
        <p className="text-xs text-foreground-muted mb-2">Private notes visible only to admins</p>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Add notes about this user..."
          rows={6}
          className="w-full px-3 py-2 rounded-lg border border-border bg-surface text-sm resize-none"
        />
        <button
          onClick={onSave}
          disabled={saving}
          className="w-full py-2 rounded-lg bg-primary text-white font-medium hover:bg-primary/90 disabled:opacity-50 mt-2"
        >
          {saving ? 'Saving...' : 'Save Note'}
        </button>
      </Section>
    </div>
  )
}

// Helper Components
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h4 className="text-xs font-semibold text-foreground-muted uppercase tracking-wide mb-2">{title}</h4>
      {children}
    </div>
  )
}

function InfoRow({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-1.5">
      <span className="flex items-center gap-2 text-sm text-foreground-muted">
        <Icon className="h-4 w-4" /> {label}
      </span>
      <span className="text-sm font-medium">{value}</span>
    </div>
  )
}

function StatBox({ label, value }: { label: string; value: number }) {
  return (
    <div className="p-3 rounded-lg bg-surface text-center">
      <p className="text-lg font-bold">{value.toLocaleString()}</p>
      <p className="text-xs text-foreground-muted">{label}</p>
    </div>
  )
}

function getPlanBadge(plan: string) {
  const styles: Record<string, string> = {
    free: 'bg-zinc-500/20 text-zinc-400',
    pro: 'bg-blue-500/20 text-blue-400',
    premium: 'bg-amber-500/20 text-amber-400',
  }
  return styles[plan] || styles.free
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}
