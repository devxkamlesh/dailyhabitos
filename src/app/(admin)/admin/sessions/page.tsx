'use client'

import { useState } from 'react'
import { SessionManagementCard } from '@/components/features/settings/SessionManagementCard'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Search } from 'lucide-react'

export default function AdminSessionsPage() {
  const [userId, setUserId] = useState('')
  const [searchedUserId, setSearchedUserId] = useState('')

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setSearchedUserId(userId)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground mb-2">Session Management</h1>
        <p className="text-foreground-muted">
          View and manage user sessions (Super Admin only)
        </p>
      </div>

      {/* Search Card */}
      <Card>
        <CardHeader>
          <CardTitle>Search User Sessions</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSearch} className="flex gap-3">
            <Input
              placeholder="Enter User ID (UUID)"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              className="flex-1"
            />
            <Button type="submit" disabled={!userId}>
              <Search size={16} className="mr-2" />
              Search
            </Button>
          </form>
          <p className="text-xs text-foreground-muted mt-2">
            💡 Tip: You can find user IDs in the Users admin panel
          </p>
        </CardContent>
      </Card>

      {/* Sessions Display */}
      {searchedUserId && (
        <SessionManagementCard userId={searchedUserId} showUserInfo />
      )}

      {!searchedUserId && (
        <Card>
          <CardContent className="text-center py-12">
            <Search className="mx-auto h-12 w-12 text-foreground-muted mb-3" />
            <p className="text-foreground-muted">
              Enter a user ID above to view their active sessions
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
