'use client'

import { Trophy, Award, Medal, Crown, X } from 'lucide-react'

interface RankMilestoneModalProps {
  milestone: string
  onClose: () => void
}

export function RankMilestoneModal({ milestone, onClose }: RankMilestoneModalProps) {
  const getMilestoneInfo = () => {
    switch (milestone) {
      case 'rank_1':
        return {
          title: 'Champion!',
          description: 'You reached #1 on the leaderboard!',
          icon: <Crown className="h-16 w-16 text-yellow-500" />,
          color: 'from-yellow-500/20 to-yellow-600/10',
          borderColor: 'border-yellow-500/50',
        }
      case 'top_3':
        return {
          title: 'Podium Finish!',
          description: 'You made it to the Top 3!',
          icon: <Trophy className="h-16 w-16 text-amber-500" />,
          color: 'from-amber-500/20 to-amber-600/10',
          borderColor: 'border-amber-500/50',
        }
      case 'top_10':
        return {
          title: 'Top 10!',
          description: 'You broke into the Top 10!',
          icon: <Medal className="h-16 w-16 text-purple-500" />,
          color: 'from-purple-500/20 to-purple-600/10',
          borderColor: 'border-purple-500/50',
        }
      case 'top_100':
        return {
          title: 'Top 100!',
          description: 'You made it to the Top 100!',
          icon: <Award className="h-16 w-16 text-blue-500" />,
          color: 'from-blue-500/20 to-blue-600/10',
          borderColor: 'border-blue-500/50',
        }
      default:
        return {
          title: 'Milestone Achieved!',
          description: 'You reached a new rank milestone!',
          icon: <Award className="h-16 w-16 text-primary" />,
          color: 'from-primary/20 to-primary/10',
          borderColor: 'border-primary/50',
        }
    }
  }

  const info = getMilestoneInfo()

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        className={`relative w-full max-w-sm rounded-2xl border bg-gradient-to-b ${info.color} ${info.borderColor} bg-card p-8 text-center shadow-xl`}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 text-foreground-muted hover:text-foreground"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Icon */}
        <div className="mb-4 flex justify-center">
          <div className="animate-bounce">
            {info.icon}
          </div>
        </div>

        {/* Title */}
        <h2 className="mb-2 text-2xl font-bold text-foreground">
          {info.title}
        </h2>

        {/* Description */}
        <p className="mb-6 text-foreground-muted">
          {info.description}
        </p>

        {/* Close Button */}
        <button
          onClick={onClose}
          className="w-full rounded-lg bg-primary px-4 py-2 font-medium text-white transition-colors hover:bg-primary/90"
        >
          Awesome!
        </button>
      </div>
    </div>
  )
}
