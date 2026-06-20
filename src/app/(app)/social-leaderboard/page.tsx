import { redirect } from 'next/navigation'

/**
 * The friends leaderboard now lives as the "Friends" tab of the unified
 * /leaderboard page. This route is kept for backwards-compatible links.
 */
export default function SocialLeaderboardPage() {
  redirect('/leaderboard?tab=friends')
}
