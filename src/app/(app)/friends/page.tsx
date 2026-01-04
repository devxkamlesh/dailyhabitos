'use client'

import { useState } from 'react'
import { useFriends } from '@/lib/hooks/use-friends'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import { FriendsList } from '@/components/features/friends/FriendsList'
import { FriendRequests } from '@/components/features/friends/FriendRequests'
import { FriendSearch } from '@/components/features/friends/FriendSearch'
import { BlockedUsers } from '@/components/features/friends/BlockedUsers'
import { SentRequests } from '@/components/features/friends/SentRequests'
import {
  Users,
  Search,
  ShieldOff,
  Bell,
  Send,
} from 'lucide-react'

type TabType = 'friends' | 'requests' | 'sent' | 'search' | 'blocked'

export default function FriendsPage() {
  const [activeTab, setActiveTab] = useState<TabType>('friends')
  const {
    friends,
    requests,
    sentRequests,
    blockedUsers,
    loading,
    sendRequest,
    acceptRequest,
    declineRequest,
    cancelRequest,
    removeFriend,
    searchUsers,
    blockUser,
    unblockUser,
  } = useFriends()

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <LoadingSpinner />
      </div>
    )
  }

  const tabs = [
    { id: 'friends' as const, label: 'Friends', icon: Users, count: friends.length },
    { id: 'requests' as const, label: 'Requests', icon: Bell, count: requests.length },
    { id: 'sent' as const, label: 'Sent', icon: Send, count: sentRequests.length },
    { id: 'search' as const, label: 'Find Friends', icon: Search },
    { id: 'blocked' as const, label: 'Blocked', icon: ShieldOff, count: blockedUsers.length },
  ]

  return (
    <div className="animate-fade-in space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Friends</h1>
          <p className="text-foreground-muted">Connect with others and stay motivated</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/10 px-4 py-2">
            <Users size={18} className="text-primary" />
            <span className="font-semibold text-primary">{friends.length}</span>
          </div>
          {requests.length > 0 && (
            <div className="flex items-center gap-2 rounded-xl border border-accent-warning/30 bg-accent-warning/10 px-4 py-2">
              <Bell size={18} className="text-accent-warning" />
              <span className="font-semibold text-accent-warning">{requests.length}</span>
            </div>
          )}
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
            <Users size={20} className="text-primary" />
          </div>
          <p className="text-2xl font-semibold text-foreground">{friends.length}</p>
          <p className="text-sm text-foreground-muted">Friends</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-accent-warning/10">
            <Bell size={20} className="text-accent-warning" />
          </div>
          <p className="text-2xl font-semibold text-foreground">{requests.length}</p>
          <p className="text-sm text-foreground-muted">Pending</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
            <Send size={20} className="text-primary" />
          </div>
          <p className="text-2xl font-semibold text-foreground">{sentRequests.length}</p>
          <p className="text-sm text-foreground-muted">Sent</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-foreground-muted/10">
            <ShieldOff size={20} className="text-foreground-muted" />
          </div>
          <p className="text-2xl font-semibold text-foreground">{blockedUsers.length}</p>
          <p className="text-sm text-foreground-muted">Blocked</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto border-b border-border pb-2">
        {tabs.map((tab) => {
          const Icon = tab.icon
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition ${
                activeTab === tab.id
                  ? 'bg-primary text-white'
                  : 'text-foreground-muted hover:bg-surface hover:text-foreground'
              }`}
            >
              <Icon size={16} />
              {tab.label}
              {tab.count !== undefined && tab.count > 0 && (
                <span className={`rounded-full px-2 py-0.5 text-xs ${
                  activeTab === tab.id ? 'bg-white/20' : 'bg-primary/10 text-primary'
                }`}>
                  {tab.count}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* Tab Content */}
      <div className="rounded-2xl border border-border bg-card">
        {activeTab === 'friends' && (
          <FriendsList
            friends={friends}
            onRemove={removeFriend}
            onBlock={blockUser}
          />
        )}

        {activeTab === 'requests' && (
          <FriendRequests
            requests={requests}
            onAccept={acceptRequest}
            onDecline={declineRequest}
          />
        )}

        {activeTab === 'sent' && (
          <SentRequests
            requests={sentRequests}
            onCancel={cancelRequest}
          />
        )}

        {activeTab === 'search' && (
          <FriendSearch
            onSearch={searchUsers}
            onSendRequest={sendRequest}
          />
        )}

        {activeTab === 'blocked' && (
          <BlockedUsers
            blockedUsers={blockedUsers}
            onUnblock={unblockUser}
          />
        )}
      </div>
    </div>
  )
}
