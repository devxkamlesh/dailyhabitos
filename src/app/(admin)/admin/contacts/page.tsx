'use client'

import { useState, useEffect } from 'react'
import { 
  Mail, Trash2, CheckCircle, Clock, AlertCircle, MessageSquare,
  Search, Loader2, Eye, X, Send
} from 'lucide-react'

type Status = 'new' | 'in-progress' | 'resolved' | 'spam'

interface Contact {
  id: string
  name: string
  email: string
  reason: string
  message: string
  status: Status
  admin_notes: string | null
  ip_address: string | null
  created_at: string
}

const statusConfig: Record<Status, { label: string; color: string; icon: React.ComponentType<{ className?: string }> }> = {
  new: { label: 'New', color: 'bg-blue-500/10 text-blue-400 border-blue-500/20', icon: Mail },
  'in-progress': { label: 'In Progress', color: 'bg-amber-500/10 text-amber-400 border-amber-500/20', icon: Clock },
  resolved: { label: 'Resolved', color: 'bg-green-500/10 text-green-400 border-green-500/20', icon: CheckCircle },
  spam: { label: 'Spam', color: 'bg-red-500/10 text-red-400 border-red-500/20', icon: AlertCircle },
}

const reasonLabels: Record<string, string> = {
  general: 'General Inquiry',
  support: 'Technical Support',
  business: 'Business Partnership',
  bug: 'Bug Report',
  feedback: 'Product Feedback',
}

export default function AdminContactsPage() {
  const [contacts, setContacts] = useState<Contact[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  useEffect(() => {
    fetchContacts()
  }, [])

  const fetchContacts = async () => {
    try {
      const res = await fetch('/api/admin/contacts')
      const data = await res.json()
      if (data.contacts) {
        setContacts(data.contacts)
      }
    } catch (error) {
      console.error('Error fetching contacts:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleUpdateStatus = async (id: string, status: Status) => {
    try {
      const res = await fetch(`/api/admin/contacts/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      })
      if (res.ok) {
        setContacts(prev => prev.map(c => c.id === id ? { ...c, status } : c))
        if (selectedContact?.id === id) {
          setSelectedContact({ ...selectedContact, status })
        }
      }
    } catch (error) {
      console.error('Error updating contact:', error)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this contact?')) return
    
    setDeletingId(id)
    try {
      const res = await fetch(`/api/admin/contacts/${id}`, { method: 'DELETE' })
      if (res.ok) {
        setContacts(prev => prev.filter(c => c.id !== id))
        if (selectedContact?.id === id) {
          setSelectedContact(null)
        }
      }
    } catch (error) {
      console.error('Error deleting contact:', error)
    } finally {
      setDeletingId(null)
    }
  }

  const filteredContacts = contacts.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(search.toLowerCase()) ||
                          c.email.toLowerCase().includes(search.toLowerCase()) ||
                          c.message.toLowerCase().includes(search.toLowerCase())
    const matchesStatus = statusFilter === 'all' || c.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const stats = {
    total: contacts.length,
    new: contacts.filter(c => c.status === 'new').length,
    inProgress: contacts.filter(c => c.status === 'in-progress').length,
    resolved: contacts.filter(c => c.status === 'resolved').length,
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">Contact Submissions</h1>
        <p className="text-foreground-muted">Manage messages from the contact form</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total" value={stats.total} icon={MessageSquare} color="text-foreground" />
        <StatCard label="New" value={stats.new} icon={Mail} color="text-blue-400" />
        <StatCard label="In Progress" value={stats.inProgress} icon={Clock} color="text-amber-400" />
        <StatCard label="Resolved" value={stats.resolved} icon={CheckCircle} color="text-green-400" />
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search contacts..."
            className="w-full pl-10 pr-4 py-2 rounded-lg bg-surface border border-border text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 rounded-lg bg-surface border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
        >
          <option value="all">All Status</option>
          <option value="new">New</option>
          <option value="in-progress">In Progress</option>
          <option value="resolved">Resolved</option>
          <option value="spam">Spam</option>
        </select>
      </div>

      {/* Contacts List */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : filteredContacts.length === 0 ? (
        <div className="text-center py-12 text-foreground-muted">
          <Mail className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>No contact submissions found</p>
        </div>
      ) : (
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border bg-surface/50">
                  <th className="text-left px-4 py-3 text-sm font-medium text-foreground-muted">Contact</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-foreground-muted">Reason</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-foreground-muted">Message</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-foreground-muted">Status</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-foreground-muted">Date</th>
                  <th className="text-left px-4 py-3 text-sm font-medium text-foreground-muted">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredContacts.map((contact) => {
                  const config = statusConfig[contact.status]
                  return (
                    <tr key={contact.id} className="hover:bg-surface/30">
                      <td className="px-4 py-3">
                        <div>
                          <p className="font-medium text-foreground">{contact.name}</p>
                          <p className="text-sm text-foreground-muted">{contact.email}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-sm text-foreground-muted">
                          {reasonLabels[contact.reason] || contact.reason}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-sm text-foreground-muted line-clamp-2 max-w-xs">
                          {contact.message}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={contact.status}
                          onChange={(e) => handleUpdateStatus(contact.id, e.target.value as Status)}
                          className={`px-2 py-1 rounded-lg text-xs font-medium border ${config.color} bg-transparent focus:outline-none cursor-pointer`}
                        >
                          <option value="new">New</option>
                          <option value="in-progress">In Progress</option>
                          <option value="resolved">Resolved</option>
                          <option value="spam">Spam</option>
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-sm text-foreground-muted">
                          {new Date(contact.created_at).toLocaleDateString()}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => setSelectedContact(contact)}
                            className="p-2 rounded-lg text-foreground-muted hover:bg-surface hover:text-foreground transition-colors"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <a
                            href={`mailto:${contact.email}`}
                            className="p-2 rounded-lg text-foreground-muted hover:bg-surface hover:text-foreground transition-colors"
                          >
                            <Send className="h-4 w-4" />
                          </a>
                          <button
                            onClick={() => handleDelete(contact.id)}
                            disabled={deletingId === contact.id}
                            className="p-2 rounded-lg text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-50"
                          >
                            {deletingId === contact.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Trash2 className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {selectedContact && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-card border border-border rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b border-border">
              <h2 className="text-lg font-semibold text-foreground">Contact Details</h2>
              <button
                onClick={() => setSelectedContact(null)}
                className="p-2 rounded-lg text-foreground-muted hover:bg-surface transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-foreground-muted mb-1">Name</p>
                  <p className="font-medium text-foreground">{selectedContact.name}</p>
                </div>
                <div>
                  <p className="text-sm text-foreground-muted mb-1">Email</p>
                  <a href={`mailto:${selectedContact.email}`} className="font-medium text-primary hover:underline">
                    {selectedContact.email}
                  </a>
                </div>
                <div>
                  <p className="text-sm text-foreground-muted mb-1">Reason</p>
                  <p className="font-medium text-foreground">{reasonLabels[selectedContact.reason] || selectedContact.reason}</p>
                </div>
                <div>
                  <p className="text-sm text-foreground-muted mb-1">Date</p>
                  <p className="font-medium text-foreground">
                    {new Date(selectedContact.created_at).toLocaleString()}
                  </p>
                </div>
              </div>
              <div>
                <p className="text-sm text-foreground-muted mb-1">Message</p>
                <div className="p-4 bg-surface rounded-lg">
                  <p className="text-foreground whitespace-pre-wrap">{selectedContact.message}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 pt-4">
                <a
                  href={`mailto:${selectedContact.email}`}
                  className="flex items-center gap-2 px-4 py-2 bg-primary text-white font-medium rounded-lg hover:bg-primary-hover transition-colors"
                >
                  <Send className="h-4 w-4" />
                  Reply via Email
                </a>
                <button
                  onClick={() => {
                    handleUpdateStatus(selectedContact.id, 'resolved')
                    setSelectedContact(null)
                  }}
                  className="flex items-center gap-2 px-4 py-2 bg-green-500/10 text-green-400 font-medium rounded-lg hover:bg-green-500/20 transition-colors"
                >
                  <CheckCircle className="h-4 w-4" />
                  Mark Resolved
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function StatCard({ label, value, icon: Icon, color }: { label: string; value: number; icon: React.ComponentType<{ className?: string }>; color: string }) {
  return (
    <div className="bg-card border border-border rounded-xl p-4">
      <div className="flex items-center gap-3">
        <Icon className={`h-5 w-5 ${color}`} />
        <div>
          <p className="text-2xl font-bold text-foreground">{value}</p>
          <p className="text-sm text-foreground-muted">{label}</p>
        </div>
      </div>
    </div>
  )
}
