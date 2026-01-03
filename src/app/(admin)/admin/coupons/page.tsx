'use client'

import { useEffect, useState, useMemo } from 'react'
import { Ticket, Plus, Edit, Trash2, Eye, EyeOff, X, RefreshCw, Percent, IndianRupee, Calendar, Users, Copy, Check } from 'lucide-react'

interface Coupon {
  id: string
  code: string
  description: string | null
  discount_type: 'percentage' | 'fixed'
  discount_value: number
  max_uses: number | null
  uses_count: number
  max_uses_per_user: number
  min_order_amount: number | null
  is_active: boolean
  starts_at: string | null
  expires_at: string | null
  applicable_plans: string[]
  applicable_cycles: string[]
  created_at: string
}

export default function CouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null)
  const [saving, setSaving] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [filter, setFilter] = useState<'all' | 'active' | 'inactive' | 'expired'>('all')

  const [formData, setFormData] = useState({
    code: '',
    description: '',
    discount_type: 'percentage' as 'percentage' | 'fixed',
    discount_value: 10,
    max_uses: '',
    max_uses_per_user: 1,
    min_order_amount: '',
    is_active: true,
    starts_at: '',
    expires_at: '',
    applicable_plans: [] as string[],
    applicable_cycles: ['monthly', 'yearly'],
  })

  useEffect(() => { fetchCoupons() }, [])

  async function fetchCoupons() {
    try {
      const res = await fetch('/api/admin/coupons')
      if (res.ok) {
        const data = await res.json()
        if (data.success) setCoupons(data.data || [])
      }
    } catch (error) {
      console.error('Failed to fetch coupons:', error)
    } finally {
      setLoading(false)
    }
  }

  async function handleRefresh() {
    setRefreshing(true)
    await fetchCoupons()
    setRefreshing(false)
  }

  async function saveCoupon() {
    setSaving(true)
    try {
      const url = editingCoupon ? `/api/admin/coupons/${editingCoupon.id}` : '/api/admin/coupons'
      const method = editingCoupon ? 'PATCH' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          max_uses: formData.max_uses ? parseInt(formData.max_uses) : null,
          min_order_amount: formData.min_order_amount ? parseInt(formData.min_order_amount) : null,
        }),
      })
      const data = await res.json()
      if (data.success) {
        fetchCoupons()
        closeModal()
      }
    } finally {
      setSaving(false)
    }
  }

  async function toggleActive(coupon: Coupon) {
    await fetch(`/api/admin/coupons/${coupon.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_active: !coupon.is_active }),
    })
    setCoupons(coupons.map(c => c.id === coupon.id ? { ...c, is_active: !c.is_active } : c))
  }

  async function deleteCoupon(id: string) {
    if (!confirm('Delete this coupon?')) return
    await fetch(`/api/admin/coupons/${id}`, { method: 'DELETE' })
    setCoupons(coupons.filter(c => c.id !== id))
  }

  function openEdit(coupon: Coupon) {
    setEditingCoupon(coupon)
    setFormData({
      code: coupon.code,
      description: coupon.description || '',
      discount_type: coupon.discount_type,
      discount_value: coupon.discount_value,
      max_uses: coupon.max_uses?.toString() || '',
      max_uses_per_user: coupon.max_uses_per_user,
      min_order_amount: coupon.min_order_amount?.toString() || '',
      is_active: coupon.is_active,
      starts_at: coupon.starts_at ? new Date(coupon.starts_at).toISOString().slice(0, 16) : '',
      expires_at: coupon.expires_at ? new Date(coupon.expires_at).toISOString().slice(0, 16) : '',
      applicable_plans: coupon.applicable_plans || [],
      applicable_cycles: coupon.applicable_cycles || ['monthly', 'yearly'],
    })
    setShowModal(true)
  }

  function closeModal() {
    setShowModal(false)
    setEditingCoupon(null)
    setFormData({ code: '', description: '', discount_type: 'percentage', discount_value: 10, max_uses: '', max_uses_per_user: 1, min_order_amount: '', is_active: true, starts_at: '', expires_at: '', applicable_plans: [], applicable_cycles: ['monthly', 'yearly'] })
  }

  function copyCode(code: string, id: string) {
    navigator.clipboard.writeText(code)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const isExpired = (coupon: Coupon) => coupon.expires_at && new Date(coupon.expires_at) < new Date()

  const stats = useMemo(() => ({
    total: coupons.length,
    active: coupons.filter(c => c.is_active && !isExpired(c)).length,
    inactive: coupons.filter(c => !c.is_active).length,
    expired: coupons.filter(c => isExpired(c)).length,
  }), [coupons])

  const filteredCoupons = useMemo(() => {
    switch (filter) {
      case 'active': return coupons.filter(c => c.is_active && !isExpired(c))
      case 'inactive': return coupons.filter(c => !c.is_active)
      case 'expired': return coupons.filter(c => isExpired(c))
      default: return coupons
    }
  }, [coupons, filter])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Ticket className="h-7 w-7 text-primary" />
            Coupons
          </h1>
          <p className="text-foreground-muted">Manage discount codes</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={handleRefresh} disabled={refreshing} className="p-2 rounded-lg border border-border hover:bg-card-hover">
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
          <button onClick={() => setShowModal(true)} className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90">
            <Plus className="h-4 w-4" />
            New Coupon
          </button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-sm text-foreground-muted">Total</p>
          <p className="text-2xl font-bold text-foreground">{stats.total}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-sm text-foreground-muted">Active</p>
          <p className="text-2xl font-bold text-green-400">{stats.active}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-sm text-foreground-muted">Inactive</p>
          <p className="text-2xl font-bold text-gray-400">{stats.inactive}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-sm text-foreground-muted">Expired</p>
          <p className="text-2xl font-bold text-red-400">{stats.expired}</p>
        </div>
      </div>

      <div className="flex gap-2 border-b border-border">
        {(['all', 'active', 'inactive', 'expired'] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)} className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${filter === f ? 'border-primary text-primary' : 'border-transparent text-foreground-muted hover:text-foreground'}`}>
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-foreground">{editingCoupon ? 'Edit Coupon' : 'Create Coupon'}</h2>
              <button onClick={closeModal} className="text-foreground-muted hover:text-foreground"><X className="h-5 w-5" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Code *</label>
                <input type="text" value={formData.code} onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })} placeholder="SAVE20" className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground uppercase" />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Description</label>
                <input type="text" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} placeholder="20% off on yearly plans" className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Discount Type</label>
                  <select value={formData.discount_type} onChange={(e) => setFormData({ ...formData, discount_type: e.target.value as 'percentage' | 'fixed' })} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground">
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed Amount (₹)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Discount Value *</label>
                  <input type="number" value={formData.discount_value} onChange={(e) => setFormData({ ...formData, discount_value: parseInt(e.target.value) || 0 })} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Max Uses (total)</label>
                  <input type="number" value={formData.max_uses} onChange={(e) => setFormData({ ...formData, max_uses: e.target.value })} placeholder="Unlimited" className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Max Uses Per User</label>
                  <input type="number" value={formData.max_uses_per_user} onChange={(e) => setFormData({ ...formData, max_uses_per_user: parseInt(e.target.value) || 1 })} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Min Order Amount (₹)</label>
                <input type="number" value={formData.min_order_amount} onChange={(e) => setFormData({ ...formData, min_order_amount: e.target.value })} placeholder="No minimum" className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Start Date</label>
                  <input type="datetime-local" value={formData.starts_at} onChange={(e) => setFormData({ ...formData, starts_at: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Expiry Date</label>
                  <input type="datetime-local" value={formData.expires_at} onChange={(e) => setFormData({ ...formData, expires_at: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Applicable Cycles</label>
                <div className="flex gap-4">
                  {['monthly', 'yearly'].map(cycle => (
                    <label key={cycle} className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" checked={formData.applicable_cycles.includes(cycle)} onChange={(e) => setFormData({ ...formData, applicable_cycles: e.target.checked ? [...formData.applicable_cycles, cycle] : formData.applicable_cycles.filter(c => c !== cycle) })} className="rounded" />
                      <span className="text-sm capitalize">{cycle}</span>
                    </label>
                  ))}
                </div>
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={formData.is_active} onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })} className="rounded" />
                <span className="text-sm">Active</span>
              </label>
              <div className="flex justify-end gap-2 pt-4 border-t border-border">
                <button onClick={closeModal} className="px-4 py-2 text-foreground-muted hover:text-foreground">Cancel</button>
                <button onClick={saveCoupon} disabled={saving || !formData.code || !formData.discount_value} className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50">
                  {saving ? 'Saving...' : editingCoupon ? 'Update' : 'Create'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="space-y-4">{[...Array(3)].map((_, i) => <div key={i} className="rounded-xl border border-border bg-card p-6 animate-pulse h-24" />)}</div>
      ) : filteredCoupons.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-12 text-center">
          <Ticket className="h-12 w-12 text-foreground-muted mx-auto mb-4" />
          <p className="text-foreground-muted">{filter === 'all' ? 'No coupons yet' : `No ${filter} coupons`}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredCoupons.map((coupon) => {
            const expired = isExpired(coupon)
            return (
              <div key={coupon.id} className={`rounded-xl border bg-card p-6 ${!coupon.is_active ? 'opacity-60 border-gray-500/30' : expired ? 'border-red-500/30' : 'border-border'}`}>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2 flex-wrap">
                      <button onClick={() => copyCode(coupon.code, coupon.id)} className="flex items-center gap-2 px-3 py-1 bg-card-hover rounded-lg font-mono font-bold text-foreground hover:bg-primary/20">
                        {coupon.code}
                        {copiedId === coupon.id ? <Check className="h-4 w-4 text-green-400" /> : <Copy className="h-4 w-4 text-foreground-muted" />}
                      </button>
                      <span className={`px-2 py-0.5 rounded text-xs font-medium flex items-center gap-1 ${coupon.discount_type === 'percentage' ? 'bg-blue-500/20 text-blue-400' : 'bg-green-500/20 text-green-400'}`}>
                        {coupon.discount_type === 'percentage' ? <Percent className="h-3 w-3" /> : <IndianRupee className="h-3 w-3" />}
                        {coupon.discount_value}{coupon.discount_type === 'percentage' ? '%' : ''} off
                      </span>
                      {expired && <span className="px-2 py-0.5 rounded text-xs font-medium bg-red-500/20 text-red-400">Expired</span>}
                    </div>
                    {coupon.description && <p className="text-sm text-foreground-muted mb-2">{coupon.description}</p>}
                    <div className="flex items-center gap-4 text-xs text-foreground-muted flex-wrap">
                      <span className="flex items-center gap-1"><Users className="h-3 w-3" />Used: {coupon.uses_count}{coupon.max_uses ? `/${coupon.max_uses}` : ''}</span>
                      {coupon.expires_at && <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />Expires: {new Date(coupon.expires_at).toLocaleDateString('en-IN')}</span>}
                      {coupon.applicable_cycles.length > 0 && <span>Cycles: {coupon.applicable_cycles.join(', ')}</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => toggleActive(coupon)} className={`p-2 rounded-lg ${coupon.is_active ? 'text-green-400 hover:bg-green-500/20' : 'text-gray-400 hover:bg-gray-500/20'}`}>
                      {coupon.is_active ? <Eye className="h-5 w-5" /> : <EyeOff className="h-5 w-5" />}
                    </button>
                    <button onClick={() => openEdit(coupon)} className="p-2 rounded-lg text-foreground-muted hover:bg-card-hover"><Edit className="h-5 w-5" /></button>
                    <button onClick={() => deleteCoupon(coupon.id)} className="p-2 rounded-lg text-red-400 hover:bg-red-500/20"><Trash2 className="h-5 w-5" /></button>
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
