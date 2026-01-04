/**
 * useFriends Hook
 * Following HABITOS_MASTER_ARCHITECTURE.md - API/Data Fetching Layer
 */

'use client'

import { useState, useEffect, useCallback } from 'react'
import { api } from '@/lib/api/client'

interface Friend {
  id: string
  friend_id: string
  status: string
  created_at: string
  friend_streak?: number
  friend: {
    id: string
    username?: string | null
    display_name: string | null
    avatar_url: string | null
  }
}

interface FriendRequest {
  id: string
  from_user_id: string
  status: string
  created_at: string
  from_user: {
    id: string
    display_name: string | null
    avatar_url: string | null
  }
}

interface SentRequest {
  id: string
  to_user_id: string
  status: string
  created_at: string
  to_user: {
    id: string
    display_name: string | null
    avatar_url: string | null
  }
}

interface SearchResult {
  id: string
  display_name: string | null
  username: string | null
  avatar_url: string | null
  is_friend: boolean
  has_pending_request: boolean
}

interface BlockedUser {
  id: string
  blocked_user_id: string
  created_at: string
  user: {
    display_name: string | null
    avatar_url: string | null
  }
}

interface UseFriendsReturn {
  friends: Friend[]
  requests: FriendRequest[]
  sentRequests: SentRequest[]
  blockedUsers: BlockedUser[]
  loading: boolean
  error: string | null
  sendRequest: (userIdOrEmail: string) => Promise<boolean>
  acceptRequest: (requestId: string) => Promise<boolean>
  declineRequest: (requestId: string) => Promise<boolean>
  cancelRequest: (requestId: string) => Promise<boolean>
  removeFriend: (friendId: string) => Promise<boolean>
  searchUsers: (query: string) => Promise<SearchResult[]>
  blockUser: (userId: string, reason?: string) => Promise<boolean>
  unblockUser: (userId: string) => Promise<boolean>
  refetch: () => Promise<void>
}

export function useFriends(): UseFriendsReturn {
  const [friends, setFriends] = useState<Friend[]>([])
  const [requests, setRequests] = useState<FriendRequest[]>([])
  const [sentRequests, setSentRequests] = useState<SentRequest[]>([])
  const [blockedUsers, setBlockedUsers] = useState<BlockedUser[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchData = useCallback(async () => {
    setLoading(true)
    setError(null)

    const [friendsRes, blockedRes] = await Promise.all([
      api.friends.getAll(),
      api.friends.getBlocked(),
    ])

    if (friendsRes.success && friendsRes.data) {
      setFriends(friendsRes.data.friends as Friend[])
      setRequests(friendsRes.data.requests as FriendRequest[])
      setSentRequests((friendsRes.data.sentRequests || []) as SentRequest[])
    } else {
      setError(friendsRes.error || 'Failed to fetch friends')
    }

    if (blockedRes.success && blockedRes.data) {
      setBlockedUsers(blockedRes.data as BlockedUser[])
    }

    setLoading(false)
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const sendRequest = useCallback(async (userIdOrEmail: string): Promise<boolean> => {
    const response = await api.friends.sendRequest(userIdOrEmail)
    if (response.success) {
      await fetchData()
      return true
    }
    setError(response.error || 'Failed to send request')
    return false
  }, [fetchData])

  const acceptRequest = useCallback(async (requestId: string): Promise<boolean> => {
    const response = await api.friends.acceptRequest(requestId)
    if (response.success) {
      await fetchData()
      return true
    }
    setError(response.error || 'Failed to accept request')
    return false
  }, [fetchData])

  const declineRequest = useCallback(async (requestId: string): Promise<boolean> => {
    const response = await api.friends.declineRequest(requestId)
    if (response.success) {
      setRequests(prev => prev.filter(r => r.id !== requestId))
      return true
    }
    setError(response.error || 'Failed to decline request')
    return false
  }, [])

  const cancelRequest = useCallback(async (requestId: string): Promise<boolean> => {
    const response = await api.friends.declineRequest(requestId)
    if (response.success) {
      setSentRequests(prev => prev.filter(r => r.id !== requestId))
      return true
    }
    setError(response.error || 'Failed to cancel request')
    return false
  }, [])

  const removeFriend = useCallback(async (friendId: string): Promise<boolean> => {
    const response = await api.friends.remove(friendId)
    if (response.success) {
      setFriends(prev => prev.filter(f => f.friend_id !== friendId))
      return true
    }
    setError(response.error || 'Failed to remove friend')
    return false
  }, [])

  const searchUsers = useCallback(async (query: string): Promise<SearchResult[]> => {
    if (query.length < 2) return []
    const response = await api.friends.search(query)
    if (response.success && response.data) {
      return response.data as SearchResult[]
    }
    return []
  }, [])

  const blockUser = useCallback(async (userId: string, reason?: string): Promise<boolean> => {
    const response = await api.friends.block(userId, reason)
    if (response.success) {
      // Remove from friends if was a friend
      setFriends(prev => prev.filter(f => f.friend_id !== userId))
      await fetchData()
      return true
    }
    setError(response.error || 'Failed to block user')
    return false
  }, [fetchData])

  const unblockUser = useCallback(async (userId: string): Promise<boolean> => {
    const response = await api.friends.unblock(userId)
    if (response.success) {
      setBlockedUsers(prev => prev.filter(b => b.blocked_user_id !== userId))
      return true
    }
    setError(response.error || 'Failed to unblock user')
    return false
  }, [])

  return {
    friends,
    requests,
    sentRequests,
    blockedUsers,
    loading,
    error,
    sendRequest,
    acceptRequest,
    declineRequest,
    cancelRequest,
    removeFriend,
    searchUsers,
    blockUser,
    unblockUser,
    refetch: fetchData,
  }
}
