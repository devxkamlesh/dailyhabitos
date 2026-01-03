'use client'

import { useState, useCallback } from 'react'
import { Search, User, UserPlus, Check, Clock, Loader2 } from 'lucide-react'

interface SearchResult {
  id: string
  display_name: string | null
  username: string | null
  avatar_url: string | null
  is_friend: boolean
  has_pending_request: boolean
}

interface FriendSearchProps {
  onSearch: (query: string) => Promise<SearchResult[]>
  onSendRequest: (userId: string) => Promise<boolean>
}

export function FriendSearch({ onSearch, onSendRequest }: FriendSearchProps) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [searching, setSearching] = useState(false)
  const [sending, setSending] = useState<string | null>(null)
  const [sentRequests, setSentRequests] = useState<Set<string>>(new Set())

  const handleSearch = useCallback(async () => {
    if (query.length < 2) {
      setResults([])
      return
    }

    setSearching(true)
    const searchResults = await onSearch(query)
    setResults(searchResults)
    setSearching(false)
  }, [query, onSearch])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch()
    }
  }

  const handleSendRequest = async (userId: string) => {
    setSending(userId)
    const success = await onSendRequest(userId)
    setSending(null)

    if (success) {
      setSentRequests(prev => new Set(prev).add(userId))
    }
  }

  return (
    <div className="space-y-6">
      {/* Search Input */}
      <div className="rounded-2xl border border-border bg-surface p-6">
        <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold">
          <Search size={20} className="text-primary" />
          Find Friends
        </h2>
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-foreground-muted" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Search by name, username, or email..."
              className="w-full rounded-xl border border-border bg-background py-3 pl-12 pr-4 text-foreground transition placeholder:text-foreground-muted focus:border-primary focus:outline-none"
            />
          </div>
          <button
            onClick={handleSearch}
            disabled={query.length < 2 || searching}
            className="rounded-xl bg-primary px-6 py-3 font-medium text-white transition hover:bg-primary-hover disabled:opacity-50"
          >
            {searching ? <Loader2 size={20} className="animate-spin" /> : 'Search'}
          </button>
        </div>
        <p className="mt-2 text-sm text-foreground-muted">
          Enter at least 2 characters to search
        </p>
      </div>

      {/* Results */}
      {results.length > 0 && (
        <div className="rounded-2xl border border-border bg-surface">
          <div className="border-b border-border p-4">
            <h3 className="font-semibold">Search Results ({results.length})</h3>
          </div>
          <div className="divide-y divide-border">
            {results.map((user) => {
              const displayName = user.display_name || user.username || 'User'
              const hasSentRequest = sentRequests.has(user.id) || user.has_pending_request
              const isSending = sending === user.id

              return (
                <div
                  key={user.id}
                  className="flex items-center justify-between p-4"
                >
                  <div className="flex items-center gap-4">
                    {/* Avatar */}
                    <div className="h-12 w-12 overflow-hidden rounded-full bg-primary/10">
                      {user.avatar_url ? (
                        <img
                          src={user.avatar_url}
                          alt={displayName}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <User size={24} className="text-primary" />
                        </div>
                      )}
                    </div>

                    {/* Info */}
                    <div>
                      <p className="font-semibold">{displayName}</p>
                      {user.username && (
                        <p className="text-sm text-foreground-muted">@{user.username}</p>
                      )}
                    </div>
                  </div>

                  {/* Action */}
                  {user.is_friend ? (
                    <span className="flex items-center gap-1 rounded-lg bg-green-500/10 px-3 py-2 text-sm text-green-500">
                      <Check size={16} />
                      Friends
                    </span>
                  ) : hasSentRequest ? (
                    <span className="flex items-center gap-1 rounded-lg bg-yellow-500/10 px-3 py-2 text-sm text-yellow-500">
                      <Clock size={16} />
                      Request Sent
                    </span>
                  ) : (
                    <button
                      onClick={() => handleSendRequest(user.id)}
                      disabled={isSending}
                      className="flex items-center gap-1 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition hover:bg-primary-hover disabled:opacity-50"
                    >
                      {isSending ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <UserPlus size={16} />
                      )}
                      Add Friend
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Empty State */}
      {query.length >= 2 && !searching && results.length === 0 && (
        <div className="rounded-2xl border border-border bg-surface py-12 text-center">
          <User size={48} className="mx-auto mb-4 text-foreground-muted opacity-30" />
          <h3 className="mb-2 text-lg font-semibold">No users found</h3>
          <p className="text-foreground-muted">Try a different search term</p>
        </div>
      )}
    </div>
  )
}
