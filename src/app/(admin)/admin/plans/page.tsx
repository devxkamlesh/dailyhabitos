'use client'

import { useEffect, useState } from 'react'
import { CreditCard, Plus, Edit, Trash2, Eye, EyeOff, X, Star, RefreshCw, IndianRupee } from 'lucide-react'

interface Plan {
  id: string
  key: string
  name: string
  description: string | null
  price_monthly: number
  price_yearly: number
  currency: string
  features: Record<string, boolean>
  limits: Record<string, number>
  is_active: boolean
  is_featured: boolean
  sort_order: number
  created_at: string
}

export default function PlansPage() {
  const [plans, setPlans] = useState<Plan[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [editingPlan, setEditingPlan] = useState<Plan | null>(null)
  const [saving, setSaving] = useState(false)

  const [formData, setFormData] = useState({
    key: '',
    name: '',
    description: '',
    price_monthly: 0,
    price_yearly: 0,
    currency: 'INR',
    features: '{}',
    limits: '{}',
    is_active: true,
    is_featured: false,
    sort_order: 0,
  })

  const inactiveCount = plans.filter(p => !p.is_active).length

  useEffect(() => { fetchPlans() }, [])

  async function fetchPlans() {
    try {
      const res = await fetch('/api/admin/plans')
      if (res.ok) {
        const data = await res.json()
        if (data.success) setPlans(data.data || [])
      }
    } catch (error) {
      console.error('Failed to fetch plans:', error)
    } finally {
      setLoading(false)
    }
  }

  async function handleRefresh() {
    setRefreshing(true)
    await fetchPlans()
    setRefreshing(false)
  }

  async function savePlan() {
    setSaving(true)
    try {
      let features = {}, limits = {}
      try { 
        features = JSON.parse(formData.features) 
      } catch (error) {
        console.error('Invalid features JSON:', error)
      }
      try { 
        limits = JSON.parse(formData.limits) 
      } catch (error) {
        console.error('Invalid limits JSON:', error)
      }

      const url = editingPlan ? `/api/admin/plans/${editingPlan.id}` : '/api/admin/plans'
      const method = editingPlan ? 'PATCH' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, features, limits }),
      })
      const data = await res.json()
      if (data.success) {
        fetchPlans()
        closeModal()
      }
    } finally {
      setSaving(false)
    }
  }

  async function toggleActive(plan: Plan) {
    await fetch(`/api/admin/plans/${plan.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_active: !plan.is_active }),
    })
    setPlans(plans.map(p => p.id === plan.id ? { ...p, is_active: !p.is_active } : p))
  }

  async function deletePlan(id: string) {
    if (!confirm('Delete this plan? Users on this plan will be affected.')) return
    await fetch(`/api/admin/plans/${id}`, { method: 'DELETE' })
    setPlans(plans.filter(p => p.id !== id))
  }

  async function activateAll() {
    if (!confirm('Activate all plans?')) return
    for (const plan of plans.filter(p => !p.is_active)) {
      await fetch(`/api/admin/plans/${plan.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: true }),
      })
    }
    setPlans(plans.map(p => ({ ...p, is_active: true })))
  }

  async function deactivateAll() {
    if (!confirm('Deactivate all plans?')) return
    for (const plan of plans.filter(p => p.is_active)) {
      await fetch(`/api/admin/plans/${plan.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: false }),
      })
    }
    setPlans(plans.map(p => ({ ...p, is_active: false })))
  }

  function openEdit(plan: Plan) {
    setEditingPlan(plan)
    setFormData({
      key: plan.key,
      name: plan.name,
      description: plan.description || '',
      price_monthly: plan.price_monthly,
      price_yearly: plan.price_yearly,
      currency: plan.currency,
      features: JSON.stringify(plan.features, null, 2),
      limits: JSON.stringify(plan.limits, null, 2),
      is_active: plan.is_active,
      is_featured: plan.is_featured,
      sort_order: plan.sort_order,
    })
    setShowModal(true)
  }

  function closeModal() {
    setShowModal(false)
    setEditingPlan(null)
    setFormData({ key: '', name: '', description: '', price_monthly: 0, price_yearly: 0, currency: 'INR', features: '{}', limits: '{}', is_active: true, is_featured: false, sort_order: 0 })
  }

  const formatPrice = (amount: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0 }).format(amount)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <CreditCard className="h-7 w-7 text-primary" />
            Subscription Plans
          </h1>
          <p className="text-foreground-muted">Configure pricing and features</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={handleRefresh} disabled={refreshing} className="p-2 rounded-lg border border-border hover:bg-card-hover">
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
          {inactiveCount > 0 && (
            <button onClick={activateAll} className="flex items-center gap-2 px-3 py-2 text-sm border border-green-500/50 text-green-400 rounded-lg hover:bg-green-500/10">
              <Eye className="h-4 w-4" />
              Activate All ({inactiveCount})
            </button>
          )}
          {plans.length > 0 && inactiveCount < plans.length && (
            <button onClick={deactivateAll} className="flex items-center gap-2 px-3 py-2 text-sm border border-border text-foreground-muted rounded-lg hover:bg-card-hover">
              <EyeOff className="h-4 w-4" />
              Deactivate All
            </button>
          )}
          <button onClick={() => setShowModal(true)} className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90">
            <Plus className="h-4 w-4" />
            New Plan
          </button>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-foreground">{editingPlan ? 'Edit Plan' : 'Create Plan'}</h2>
              <button onClick={closeModal} className="text-foreground-muted hover:text-foreground"><X className="h-5 w-5" /></button>
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Key *</label>
                  <input type="text" value={formData.key} onChange={(e) => setFormData({ ...formData, key: e.target.value })} placeholder="pro" disabled={!!editingPlan} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground disabled:opacity-50" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Name *</label>
                  <input type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="Pro Plan" className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Description</label>
                <textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} rows={2} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Monthly Price (₹)</label>
                  <input type="number" value={formData.price_monthly} onChange={(e) => setFormData({ ...formData, price_monthly: parseInt(e.target.value) || 0 })} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Yearly Price (₹)</label>
                  <input type="number" value={formData.price_yearly} onChange={(e) => setFormData({ ...formData, price_yearly: parseInt(e.target.value) || 0 })} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Features (JSON)</label>
                <textarea value={formData.features} onChange={(e) => setFormData({ ...formData, features: e.target.value })} rows={3} placeholder='{"unlimited_habits": true}' className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground font-mono text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Limits (JSON)</label>
                <textarea value={formData.limits} onChange={(e) => setFormData({ ...formData, limits: e.target.value })} rows={3} placeholder='{"max_habits": 10}' className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground font-mono text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Sort Order</label>
                  <input type="number" value={formData.sort_order} onChange={(e) => setFormData({ ...formData, sort_order: parseInt(e.target.value) || 0 })} className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground" />
                </div>
                <div className="flex items-center gap-4 pt-6">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={formData.is_active} onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })} className="rounded" />
                    <span className="text-sm">Active</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={formData.is_featured} onChange={(e) => setFormData({ ...formData, is_featured: e.target.checked })} className="rounded" />
                    <span className="text-sm">Featured</span>
                  </label>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-4 border-t border-border">
                <button onClick={closeModal} className="px-4 py-2 text-foreground-muted hover:text-foreground">Cancel</button>
                <button onClick={savePlan} disabled={saving || !formData.key || !formData.name} className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50">
                  {saving ? 'Saving...' : editingPlan ? 'Update' : 'Create'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(3)].map((_, i) => <div key={i} className="rounded-xl border border-border bg-card p-6 animate-pulse h-48" />)}
        </div>
      ) : plans.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-12 text-center">
          <CreditCard className="h-12 w-12 text-foreground-muted mx-auto mb-4" />
          <p className="text-foreground-muted">No plans configured</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {plans.map((plan) => (
            <div key={plan.id} className={`rounded-xl border bg-card p-6 ${!plan.is_active ? 'opacity-60 border-gray-500/30' : plan.is_featured ? 'border-primary' : 'border-border'}`}>
              <div className="flex items-start justify-between mb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-semibold text-foreground">{plan.name}</h3>
                    {plan.is_featured && <Star className="h-4 w-4 text-amber-400 fill-amber-400" />}
                  </div>
                  <code className="text-xs text-foreground-muted bg-card-hover px-1 rounded">{plan.key}</code>
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => toggleActive(plan)} className={`p-1.5 rounded-lg ${plan.is_active ? 'text-green-400 hover:bg-green-500/20' : 'text-gray-400 hover:bg-gray-500/20'}`}>
                    {plan.is_active ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                  </button>
                  <button onClick={() => openEdit(plan)} className="p-1.5 rounded-lg text-foreground-muted hover:bg-card-hover"><Edit className="h-4 w-4" /></button>
                  <button onClick={() => deletePlan(plan.id)} className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/20"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
              {plan.description && <p className="text-sm text-foreground-muted mb-4">{plan.description}</p>}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-foreground-muted">Monthly</span>
                  <span className="font-semibold text-foreground flex items-center"><IndianRupee className="h-3 w-3" />{plan.price_monthly}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-foreground-muted">Yearly</span>
                  <span className="font-semibold text-foreground flex items-center"><IndianRupee className="h-3 w-3" />{plan.price_yearly}</span>
                </div>
              </div>
              {Object.keys(plan.features).length > 0 && (
                <div className="mt-4 pt-4 border-t border-border">
                  <p className="text-xs text-foreground-muted mb-2">Features:</p>
                  <div className="flex flex-wrap gap-1">
                    {Object.entries(plan.features).slice(0, 4).map(([k, v]) => (
                      <span key={k} className={`px-1.5 py-0.5 rounded text-xs ${v ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>{k}</span>
                    ))}
                    {Object.keys(plan.features).length > 4 && <span className="text-xs text-foreground-muted">+{Object.keys(plan.features).length - 4} more</span>}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
