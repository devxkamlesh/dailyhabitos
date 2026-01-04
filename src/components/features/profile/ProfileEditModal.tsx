'use client'

import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, User, AtSign, FileText, MapPin, Link as LinkIcon, Twitter, Github, Linkedin, Instagram, Camera, Check, Sparkles } from 'lucide-react'
import { DiceBearAvatar, ALL_AVATAR_STYLES, type AvatarStyle } from '@/components/features/shop/assets/DiceBearAvatars'
import type { ProfileResponse } from '@/types/api'
import { timezones, avatarStyleNames, popularStyles } from './profileEditConfig'

interface ProfileEditModalProps {
  profile: ProfileResponse
  onSave: (data: Partial<ProfileResponse>) => Promise<boolean>
  onClose: () => void
}

type TabType = 'basic' | 'avatar' | 'social'

export function ProfileEditModal({ profile, onSave, onClose }: ProfileEditModalProps) {
  const [activeTab, setActiveTab] = useState<TabType>('basic')
  const [displayName, setDisplayName] = useState(profile.display_name || '')
  const [username, setUsername] = useState(profile.username || '')
  const [bio, setBio] = useState(profile.bio || '')
  const [timezone, setTimezone] = useState(profile.timezone || 'UTC')
  const [twitter, setTwitter] = useState(profile.social_links?.twitter || '')
  const [github, setGithub] = useState(profile.social_links?.github || '')
  const [linkedin, setLinkedin] = useState(profile.social_links?.linkedin || '')
  const [instagram, setInstagram] = useState(profile.social_links?.instagram || '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedStyle, setSelectedStyle] = useState<AvatarStyle>((profile.avatar_config?.style as AvatarStyle) || 'adventurer')
  const [avatarSeed, setAvatarSeed] = useState(profile.avatar_config?.seed || profile.username || profile.id || 'user')
  const [showAllStyles, setShowAllStyles] = useState(false)

  const previewSeeds = useMemo(() => Array.from({ length: 8 }, (_, i) => `${avatarSeed}-${i}`), [avatarSeed])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSaving(true)
    if (username && !/^[a-zA-Z0-9_]{3,20}$/.test(username)) { setError('Username must be 3-20 characters, letters, numbers, and underscores only'); setSaving(false); return }
    if (bio.length > 150) { setError('Bio must be 150 characters or less'); setSaving(false); return }
    const success = await onSave({
      display_name: displayName || null, username: username || null, bio: bio || null, timezone: timezone || null,
      social_links: { twitter: twitter || undefined, github: github || undefined, linkedin: linkedin || undefined, instagram: instagram || undefined },
      avatar_config: { style: selectedStyle, seed: avatarSeed },
    } as Partial<ProfileResponse>)
    setSaving(false)
    if (success) onClose()
    else setError('Failed to save profile. Please try again.')
  }

  const tabs = [
    { id: 'basic' as const, label: 'Basic Info', icon: User },
    { id: 'avatar' as const, label: 'Avatar', icon: Camera },
    { id: 'social' as const, label: 'Social', icon: LinkIcon },
  ]

  const displayStyles = showAllStyles ? ALL_AVATAR_STYLES : popularStyles

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
        className="w-full max-w-2xl overflow-hidden rounded-3xl border border-border bg-surface shadow-2xl">
        {/* Header */}
        <div className="relative border-b border-border bg-gradient-to-r from-primary/10 via-purple-500/10 to-pink-500/10 p-6">
          <div className="flex items-center justify-between">
            <div><h2 className="text-xl font-bold">Edit Profile</h2><p className="text-sm text-foreground-muted">Customize your profile and avatar</p></div>
            <button onClick={onClose} className="rounded-xl p-2 text-foreground-muted transition hover:bg-background hover:text-foreground"><X size={20} /></button>
          </div>
          <div className="mt-4 flex gap-2">
            {tabs.map((tab) => {
              const Icon = tab.icon
              return (
                <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition ${activeTab === tab.id ? 'bg-primary text-white shadow-lg shadow-primary/25' : 'bg-background/50 text-foreground-muted hover:bg-background hover:text-foreground'}`}>
                  <Icon size={16} />{tab.label}
                </button>
              )
            })}
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="max-h-[60vh] overflow-y-auto p-6">
          {error && <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-4 rounded-xl bg-red-500/10 p-4 text-sm text-red-500">{error}</motion.div>}

          <AnimatePresence mode="wait">
            {activeTab === 'basic' && (
              <motion.div key="basic" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="space-y-5">
                <div>
                  <label className="mb-2 flex items-center gap-2 text-sm font-medium"><User size={14} className="text-primary" />Display Name</label>
                  <input type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Your display name" maxLength={50}
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
                </div>
                <div>
                  <label className="mb-2 flex items-center gap-2 text-sm font-medium"><AtSign size={14} className="text-primary" />Username</label>
                  <input type="text" value={username} onChange={(e) => { const val = e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''); setUsername(val); setAvatarSeed(val || profile.id || 'user') }} placeholder="username" maxLength={20}
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
                  <p className="mt-2 text-xs text-foreground-muted">3-20 characters, letters, numbers, underscores only</p>
                </div>
                <div>
                  <label className="mb-2 flex items-center justify-between text-sm font-medium">
                    <span className="flex items-center gap-2"><FileText size={14} className="text-primary" />Bio</span>
                    <span className={`text-xs ${bio.length > 140 ? 'text-orange-500' : 'text-foreground-muted'}`}>{bio.length}/150</span>
                  </label>
                  <textarea value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Tell us about yourself..." maxLength={150} rows={3}
                    className="w-full resize-none rounded-xl border border-border bg-background px-4 py-3 text-foreground transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
                </div>
                <div>
                  <label className="mb-2 flex items-center gap-2 text-sm font-medium"><MapPin size={14} className="text-primary" />Timezone</label>
                  <select value={timezone} onChange={(e) => setTimezone(e.target.value)}
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20">
                    {timezones.map((tz) => <option key={tz.value} value={tz.value}>{tz.label}</option>)}
                  </select>
                </div>
              </motion.div>
            )}

            {activeTab === 'avatar' && (
              <motion.div key="avatar" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="space-y-6">
                <div className="flex flex-col items-center gap-4">
                  <div className="relative">
                    <div className="h-32 w-32 overflow-hidden rounded-2xl border-4 border-primary/20 bg-gradient-to-br from-primary/10 to-purple-500/10 p-1 shadow-xl">
                      <DiceBearAvatar style={selectedStyle} seed={avatarSeed} size={120} className="rounded-xl" />
                    </div>
                    <div className="absolute -bottom-2 -right-2 rounded-full bg-primary p-2 text-white shadow-lg"><Sparkles size={16} /></div>
                  </div>
                  <p className="text-sm text-foreground-muted">Your current avatar</p>
                </div>
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <label className="text-sm font-medium">Choose Style</label>
                    <button type="button" onClick={() => setShowAllStyles(!showAllStyles)} className="text-xs text-primary hover:underline">{showAllStyles ? 'Show Less' : 'Show All Styles'}</button>
                  </div>
                  <div className="grid grid-cols-4 gap-3 sm:grid-cols-5">
                    {displayStyles.map((style) => (
                      <button key={style} type="button" onClick={() => setSelectedStyle(style)}
                        className={`group relative flex flex-col items-center gap-2 rounded-xl p-2 transition ${selectedStyle === style ? 'bg-primary/10 ring-2 ring-primary' : 'bg-background hover:bg-primary/5'}`}>
                        <DiceBearAvatar style={style} seed={avatarSeed} size={48} />
                        {selectedStyle === style && <div className="absolute -right-1 -top-1 rounded-full bg-primary p-1 text-white"><Check size={12} /></div>}
                        <span className="text-[10px] text-foreground-muted line-clamp-1">{avatarStyleNames[style] || style}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="mb-3 block text-sm font-medium">Pick a Variation</label>
                  <div className="grid grid-cols-4 gap-3">
                    {previewSeeds.map((seed) => (
                      <button key={seed} type="button" onClick={() => setAvatarSeed(seed)}
                        className={`relative rounded-xl p-2 transition ${avatarSeed === seed ? 'bg-primary/10 ring-2 ring-primary' : 'bg-background hover:bg-primary/5'}`}>
                        <DiceBearAvatar style={selectedStyle} seed={seed} size={56} />
                        {avatarSeed === seed && <div className="absolute -right-1 -top-1 rounded-full bg-primary p-1 text-white"><Check size={12} /></div>}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium">Custom Seed</label>
                  <input type="text" value={avatarSeed} onChange={(e) => setAvatarSeed(e.target.value || 'user')} placeholder="Enter any text for unique avatar"
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
                  <p className="mt-2 text-xs text-foreground-muted">Different text creates different avatars. Try your name or a fun word!</p>
                </div>
              </motion.div>
            )}

            {activeTab === 'social' && (
              <motion.div key="social" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="space-y-4">
                <p className="mb-4 text-sm text-foreground-muted">Connect your social profiles to share with others</p>
                <SocialInput icon={Twitter} iconBg="bg-[#1DA1F2]/10" iconColor="text-[#1DA1F2]" label="Twitter / X" value={twitter} onChange={(v) => setTwitter(v.replace('@', ''))} />
                <SocialInput icon={Github} iconBg="bg-gray-500/10" iconColor="text-foreground" label="GitHub" value={github} onChange={setGithub} />
                <SocialInput icon={Linkedin} iconBg="bg-[#0A66C2]/10" iconColor="text-[#0A66C2]" label="LinkedIn" value={linkedin} onChange={setLinkedin} />
                <SocialInput icon={Instagram} iconBg="bg-gradient-to-br from-[#F58529]/10 via-[#DD2A7B]/10 to-[#8134AF]/10" iconColor="text-[#DD2A7B]" label="Instagram" value={instagram} onChange={setInstagram} />
              </motion.div>
            )}
          </AnimatePresence>
        </form>

        {/* Footer */}
        <div className="border-t border-border bg-background/50 p-4">
          <div className="flex gap-3">
            <button type="button" onClick={onClose} className="flex-1 rounded-xl border border-border py-3 font-medium text-foreground transition hover:bg-surface">Cancel</button>
            <button onClick={handleSubmit} disabled={saving}
              className="flex-1 rounded-xl bg-gradient-to-r from-primary to-purple-500 py-3 font-medium text-white shadow-lg shadow-primary/25 transition hover:shadow-xl hover:shadow-primary/30 disabled:opacity-50">
              {saving ? <span className="flex items-center justify-center gap-2"><motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white" />Saving...</span> : 'Save Changes'}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  )
}

function SocialInput({ icon: Icon, iconBg, iconColor, label, value, onChange }: { icon: React.ElementType; iconBg: string; iconColor: string; label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-background p-3">
      <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${iconBg}`}><Icon size={20} className={iconColor} /></div>
      <div className="flex-1">
        <label className="text-xs font-medium text-foreground-muted">{label}</label>
        <input type="text" value={value} onChange={(e) => onChange(e.target.value)} placeholder="username" className="w-full bg-transparent text-foreground outline-none" />
      </div>
    </div>
  )
}
