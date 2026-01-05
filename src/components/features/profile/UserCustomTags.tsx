'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  Sparkles, Crown, Shield, Heart, Flame, Star,
  BadgeCheck, GitBranch, FlaskConical, Tag
} from 'lucide-react'

interface CustomTag {
  id: string
  name: string
  description: string | null
  icon: string
  color: string
  bg_color: string
  assigned_at: string
}

interface UserCustomTagsProps {
  userId: string
  className?: string
}

const iconMap: Record<string, any> = {
  'sparkles': Sparkles,
  'crown': Crown,
  'shield': Shield,
  'heart': Heart,
  'flame': Flame,
  'star': Star,
  'badge-check': BadgeCheck,
  'git-branch': GitBranch,
  'flask-conical': FlaskConical,
  'tag': Tag,
}

export function UserCustomTags({ userId, className = '' }: UserCustomTagsProps) {
  const [tags, setTags] = useState<CustomTag[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchTags() {
      try {
        const res = await fetch(`/api/users/${userId}/tags`)
        const data = await res.json()
        if (data.success) {
          setTags(data.data || [])
        }
      } catch (error) {
        console.error('Failed to fetch user tags:', error)
      } finally {
        setLoading(false)
      }
    }
    
    if (userId) fetchTags()
  }, [userId])

  if (loading || tags.length === 0) return null

  return (
    <div className={`flex flex-wrap gap-1.5 ${className}`}>
      {tags.map((tag, index) => {
        const Icon = iconMap[tag.icon] || Tag
        return (
          <motion.span
            key={tag.id}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.05 }}
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium shadow-sm"
            style={{ 
              backgroundColor: `${tag.bg_color}20`, 
              color: tag.color,
              border: `1px solid ${tag.color}30`
            }}
            title={tag.description || tag.name}
          >
            <Icon className="h-3 w-3" />
            {tag.name}
          </motion.span>
        )
      })}
    </div>
  )
}
