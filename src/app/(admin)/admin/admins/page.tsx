'use client'

import { useEffect, useState } from 'react'
import { Shield, Plus, Search, Trash2, X, Crown, Edit2, Info, Users, UserCog, Headphones, ShieldCheck } from 'lucide-react'

interface AdminRole {
  id: string
  user_id: string
  user_email: string
  user_name: string | null
  role_key: string
  granted_by: string | null
  granted_at: string
  expires_at: string | null
}

const ROLE_PERMISSIONS: Record<string, { label: string; permissions: string[]; icon: typeof Shield }> = {
  super_admin: {
    label: 'Super Admin',
    icon: Crown,
    permissions: ['Full system access', 'Manage all admins', 'Access all settings', 'Delete any data', 'View all logs'],
  },
  admin: {
    label: 'Admin',
    icon: ShieldCheck,
    permissions: ['Manage users', 'Manage content', 'View analytics', 'Manage shop items', 'Send notifications'],
  },
  moderator: {
    label: 'Moderator',
    icon: UserCog,
    permissions: ['Review reports', 'Ban/unban users', 'Manage feedback', 'View user profiles'],
  },
  support: {
    label: 'Support',
    icon: Headphones,
    permissions: ['View user issues', 'Respond to feedback', 'View basic analytics'],
  },
}

export default function AdminRolesPage() {
  const [admins, setAdmins] = useState<AdminRole[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingAdmin, setEditingAdmin] = useState<AdminRole | null>(null)
  const [showPermissions, setShowPermissions] = useState(false)
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')

  const [formData, setFormData] = useState({
    user_email: '',
    role_key: 'moderator',
    expires_at: '',
  })

  useEffect(() => {
    fetchAdmins()
  }, [])

  async function fetchAdmins() {
    try {
      const res = await fetch('/api/admin/admins')
      const data = await res.json()
      if (data.success) setAdmins(data.data || [])
    } catch (error) {
      console.error('Failed to fetch admins:', error)
    } finally {
      setLoading(false)
    }
  }

  async function saveAdmin() {
    if (!formData.user_email && !editingAdmin) return
    setSaving(true)
    try {
      const url = editingAdmin ? `/api/admin/admins/${editingAdmin.id}` : '/api/admin/admins'
      const method = editingAdmin ? 'PUT' : 'POST'
      
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingAdmin ? { role_key: formData.role_key, expires_at: formData.expires_at || null } : formData),
      })
      const data = await res.json()
      if (data.success) {
        fetchAdmins()
        closeModal()
      } else {
        alert(data.error || 'Failed to save admin')
      }
    } finally {
      setSaving(false)
    }
  }

  async function removeAdmin(id: string) {
    if (!confirm('Are you sure you want to remove this admin?')) return
    try {
      await fetch(`/api/admin/admins/${id}`, { method: 'DELETE' })
      setAdmins(admins.filter(a => a.id !== id))
    } catch (error) {
      console.error('Failed to remove admin:', error)
    }
  }

  function openEditModal(admin: AdminRole) {
    setEditingAdmin(admin)
    setFormData({
      user_email: admin.user_email,
      role_key: admin.role_key,
      expires_at: admin.expires_at ? new Date(admin.expires_at).toISOString().slice(0, 16) : '',
    })
    setShowModal(true)
  }

  function closeModal() {
    setShowModal(false)
    setEditingAdmin(null)
    setFormData({ user_email: '', role_key: 'moderator', expires_at: '' })
  }

  const getRoleColor = (role: string) => {
    const colors: Record<string, string> = {
      super_admin: 'text-red-400 bg-red-500/20',
      admin: 'text-amber-400 bg-amber-500/20',
      moderator: 'text-blue-400 bg-blue-500/20',
      support: 'text-green-400 bg-green-500/20',
    }
    return colors[role] || 'text-gray-400 bg-gray-500/20'
  }

  const filteredAdmins = admins.filter(a =>
    a.user_email.toLowerCase().includes(search.toLowerCase()) ||
    a.user_name?.toLowerCase().includes(search.toLowerCase())
  )

  // Stats
  const stats = {
    total: admins.length,
    super_admin: admins.filter(a => a.role_key === 'super_admin').length,
    admin: admins.filter(a => a.role_key === 'admin').length,
    moderator: admins.filter(a => a.role_key === 'moderator').length,
    support: admins.filter(a => a.role_key === 'support').length,
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Admin Roles</h1>
          <p className="text-foreground-muted">Manage administrator access and permissions</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowPermissions(true)}
            className="flex items-center gap-2 px-4 py-2 border border-border text-foreground rounded-lg hover:bg-card transition-colors"
          >
            <Info className="h-4 w-4" />
            Role Info
          </button>
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add Admin
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/20">
              <Users className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{stats.total}</p>
              <p className="text-xs text-foreground-muted">Total</p>
            </div>
          </div>
        </div>
        {Object.entries(ROLE_PERMISSIONS).map(([key, { label, icon: Icon }]) => (
          <div key={key} className="rounded-xl border border-border bg-card p-4">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg ${getRoleColor(key)}`}>
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{stats[key as keyof typeof stats] || 0}</p>
                <p className="text-xs text-foreground-muted">{label}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground-muted" />
        <input
          type="text"
          placeholder="Search admins..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2 rounded-lg border border-border bg-card text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>

      {/* Permissions Modal */}
      {showPermissions && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-xl p-6 w-full max-w-2xl max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-foreground">Role Permissions</h2>
              <button onClick={() => setShowPermissions(false)} className="text-foreground-muted hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {Object.entries(ROLE_PERMISSIONS).map(([key, { label, permissions, icon: Icon }]) => (
                <div key={key} className={`rounded-xl border p-4 ${getRoleColor(key).replace('text-', 'border-').split(' ')[0]}/30`}>
                  <div className="flex items-center gap-3 mb-3">
                    <div className={`p-2 rounded-lg ${getRoleColor(key)}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="font-semibold text-foreground">{label}</h3>
                  </div>
                  <ul className="space-y-1">
                    {permissions.map((perm, i) => (
                      <li key={i} className="text-sm text-foreground-muted flex items-center gap-2">
                        <span className="w-1 h-1 rounded-full bg-foreground-muted" />
                        {perm}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-xl p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-foreground">
                {editingAdmin ? 'Edit Admin' : 'Add Admin'}
              </h2>
              <button onClick={closeModal} className="text-foreground-muted hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4">
              {!editingAdmin && (
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">User Email</label>
                  <input
                    type="email"
                    value={formData.user_email}
                    onChange={(e) => setFormData({ ...formData, user_email: e.target.value })}
                    placeholder="user@example.com"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              )}
              {editingAdmin && (
                <div className="p-3 rounded-lg bg-surface border border-border">
                  <p className="text-sm text-foreground-muted">Editing</p>
                  <p className="font-medium text-foreground">{editingAdmin.user_name || editingAdmin.user_email}</p>
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Role</label>
                <select
                  value={formData.role_key}
                  onChange={(e) => setFormData({ ...formData, role_key: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  disabled={editingAdmin?.role_key === 'super_admin'}
                >
                  <option value="support">Support</option>
                  <option value="moderator">Moderator</option>
                  <option value="admin">Admin</option>
                  <option value="super_admin">Super Admin</option>
                </select>
                {editingAdmin?.role_key === 'super_admin' && (
                  <p className="text-xs text-amber-400 mt-1">Super Admin role cannot be changed</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Expires At (optional)</label>
                <input
                  type="datetime-local"
                  value={formData.expires_at}
                  onChange={(e) => setFormData({ ...formData, expires_at: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
                <p className="text-xs text-foreground-muted mt-1">Leave empty for permanent access</p>
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <button onClick={closeModal} className="px-4 py-2 text-foreground-muted hover:text-foreground">
                  Cancel
                </button>
                <button
                  onClick={saveAdmin}
                  disabled={saving || (!editingAdmin && !formData.user_email)}
                  className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingAdmin ? 'Update' : 'Add Admin'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Admins List */}
      {loading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="rounded-xl border border-border bg-card p-6 animate-pulse">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 bg-card-hover rounded-full" />
                <div className="flex-1">
                  <div className="h-5 w-48 bg-card-hover rounded mb-2" />
                  <div className="h-4 w-32 bg-card-hover rounded" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : filteredAdmins.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-12 text-center">
          <Shield className="h-12 w-12 text-foreground-muted mx-auto mb-4" />
          <p className="text-foreground-muted">{search ? 'No admins match your search' : 'No admins found'}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredAdmins.map((admin) => {
            const RoleIcon = ROLE_PERMISSIONS[admin.role_key]?.icon || Shield
            const isExpired = admin.expires_at && new Date(admin.expires_at) < new Date()
            
            return (
              <div key={admin.id} className={`rounded-xl border bg-card p-6 ${isExpired ? 'border-red-500/30 opacity-60' : 'border-border'}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className={`h-12 w-12 rounded-full flex items-center justify-center ${getRoleColor(admin.role_key)}`}>
                      <RoleIcon className="h-6 w-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-foreground">{admin.user_name || admin.user_email}</h3>
                        {isExpired && (
                          <span className="px-2 py-0.5 text-xs rounded-full bg-red-500/20 text-red-400">Expired</span>
                        )}
                      </div>
                      <p className="text-sm text-foreground-muted">{admin.user_email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${getRoleColor(admin.role_key)}`}>
                        {admin.role_key.replace('_', ' ')}
                      </span>
                      <p className="text-xs text-foreground-muted mt-1">
                        Since {new Date(admin.granted_at).toLocaleDateString()}
                      </p>
                      {admin.expires_at && (
                        <p className={`text-xs ${isExpired ? 'text-red-400' : 'text-amber-400'}`}>
                          {isExpired ? 'Expired' : 'Expires'}: {new Date(admin.expires_at).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => openEditModal(admin)}
                        className="p-2 rounded-lg text-foreground-muted hover:text-foreground hover:bg-surface transition-colors"
                        title="Edit role"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      {admin.role_key !== 'super_admin' && (
                        <button
                          onClick={() => removeAdmin(admin.id)}
                          className="p-2 rounded-lg text-red-400 hover:bg-red-500/20 transition-colors"
                          title="Remove admin"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
