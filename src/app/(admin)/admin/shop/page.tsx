'use client'

import { useEffect, useState } from 'react'
import { ShoppingBag, Plus, Search, Edit, Trash2, Eye, EyeOff, Coins, Gem, X } from 'lucide-react'

interface ShopItem {
  id: string
  name: string
  description: string | null
  category: string
  item_type: string
  price_coins: number
  price_gems: number
  rarity: 'common' | 'rare' | 'epic' | 'legendary'
  is_active: boolean
  is_limited: boolean
  stock: number | null
  preview_url: string | null
  created_at: string
}

export default function ShopPage() {
  const [items, setItems] = useState<ShopItem[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [editingItem, setEditingItem] = useState<ShopItem | null>(null)
  const [saving, setSaving] = useState(false)

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: 'themes',
    item_type: 'theme',
    price_coins: 100,
    price_gems: 0,
    rarity: 'common' as 'common' | 'rare' | 'epic' | 'legendary',
    is_active: true,
    is_limited: false,
    stock: null as number | null,
  })

  useEffect(() => {
    fetchItems()
  }, [])

  async function fetchItems() {
    try {
      const res = await fetch('/api/admin/shop')
      const data = await res.json()
      if (data.success) setItems(data.data || [])
    } catch (error) {
      console.error('Failed to fetch shop items:', error)
    } finally {
      setLoading(false)
    }
  }

  async function saveItem() {
    setSaving(true)
    try {
      const url = editingItem ? `/api/admin/shop/${editingItem.id}` : '/api/admin/shop'
      const method = editingItem ? 'PATCH' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })
      const data = await res.json()
      if (data.success) {
        fetchItems()
        closeModal()
      }
    } finally {
      setSaving(false)
    }
  }

  async function toggleActive(item: ShopItem) {
    try {
      await fetch(`/api/admin/shop/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: !item.is_active }),
      })
      setItems(items.map(i => i.id === item.id ? { ...i, is_active: !i.is_active } : i))
    } catch (error) {
      console.error('Failed to toggle item:', error)
    }
  }

  async function deleteItem(id: string) {
    if (!confirm('Are you sure you want to delete this item?')) return
    try {
      await fetch(`/api/admin/shop/${id}`, { method: 'DELETE' })
      setItems(items.filter(i => i.id !== id))
    } catch (error) {
      console.error('Failed to delete item:', error)
    }
  }

  function openEdit(item: ShopItem) {
    setEditingItem(item)
    setFormData({
      name: item.name,
      description: item.description || '',
      category: item.category,
      item_type: item.item_type,
      price_coins: item.price_coins,
      price_gems: item.price_gems,
      rarity: item.rarity,
      is_active: item.is_active,
      is_limited: item.is_limited,
      stock: item.stock,
    })
    setShowCreate(true)
  }

  function closeModal() {
    setShowCreate(false)
    setEditingItem(null)
    setFormData({
      name: '',
      description: '',
      category: 'themes',
      item_type: 'theme',
      price_coins: 100,
      price_gems: 0,
      rarity: 'common',
      is_active: true,
      is_limited: false,
      stock: null,
    })
  }

  const getRarityColor = (rarity: string) => {
    const colors = {
      common: 'text-gray-400 bg-gray-500/20',
      rare: 'text-blue-400 bg-blue-500/20',
      epic: 'text-purple-400 bg-purple-500/20',
      legendary: 'text-amber-400 bg-amber-500/20',
    }
    return colors[rarity as keyof typeof colors] || colors.common
  }

  const categories = [...new Set(items.map(i => i.category))]
  const filteredItems = items.filter(i =>
    (i.name.toLowerCase().includes(search.toLowerCase()) || i.description?.toLowerCase().includes(search.toLowerCase())) &&
    (!categoryFilter || i.category === categoryFilter)
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Shop Management</h1>
          <p className="text-foreground-muted">Manage shop items and pricing</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add Item
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground-muted" />
          <input
            type="text"
            placeholder="Search items..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-border bg-card text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-4 py-2 rounded-lg border border-border bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="">All Categories</option>
          {categories.map(cat => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
      </div>

      {/* Create/Edit Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-foreground">
                {editingItem ? 'Edit Item' : 'Add Shop Item'}
              </h2>
              <button onClick={closeModal} className="text-foreground-muted hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={2}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="themes">Themes</option>
                    <option value="icons">Icons</option>
                    <option value="badges">Badges</option>
                    <option value="boosts">Boosts</option>
                    <option value="frames">Frames</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Rarity</label>
                  <select
                    value={formData.rarity}
                    onChange={(e) => setFormData({ ...formData, rarity: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="common">Common</option>
                    <option value="rare">Rare</option>
                    <option value="epic">Epic</option>
                    <option value="legendary">Legendary</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Price (Coins)</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.price_coins}
                    onChange={(e) => setFormData({ ...formData, price_coins: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Price (Gems)</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.price_gems}
                    onChange={(e) => setFormData({ ...formData, price_gems: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    className="rounded border-border"
                  />
                  <span className="text-sm text-foreground">Active</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formData.is_limited}
                    onChange={(e) => setFormData({ ...formData, is_limited: e.target.checked })}
                    className="rounded border-border"
                  />
                  <span className="text-sm text-foreground">Limited Edition</span>
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <button onClick={closeModal} className="px-4 py-2 text-foreground-muted hover:text-foreground">
                  Cancel
                </button>
                <button
                  onClick={saveItem}
                  disabled={saving || !formData.name}
                  className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingItem ? 'Update' : 'Create'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Items Grid */}
      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="rounded-xl border border-border bg-card p-6 animate-pulse">
              <div className="h-32 bg-card-hover rounded-lg mb-4" />
              <div className="h-5 w-32 bg-card-hover rounded mb-2" />
              <div className="h-4 w-48 bg-card-hover rounded" />
            </div>
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-12 text-center">
          <ShoppingBag className="h-12 w-12 text-foreground-muted mx-auto mb-4" />
          <p className="text-foreground-muted">No shop items found</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((item) => (
            <div key={item.id} className={`rounded-xl border bg-card overflow-hidden ${item.is_active ? 'border-border' : 'border-red-500/30 opacity-60'}`}>
              <div className="h-32 bg-gradient-to-br from-card-hover to-card flex items-center justify-center">
                <ShoppingBag className="h-12 w-12 text-foreground-muted" />
              </div>
              <div className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h3 className="font-semibold text-foreground">{item.name}</h3>
                    <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${getRarityColor(item.rarity)}`}>
                      {item.rarity}
                    </span>
                  </div>
                  <span className="text-xs text-foreground-muted">{item.category}</span>
                </div>
                {item.description && (
                  <p className="text-sm text-foreground-muted mb-3 line-clamp-2">{item.description}</p>
                )}
                <div className="flex items-center gap-3 mb-4">
                  {item.price_coins > 0 && (
                    <span className="flex items-center gap-1 text-amber-400">
                      <Coins className="h-4 w-4" />
                      {item.price_coins}
                    </span>
                  )}
                  {item.price_gems > 0 && (
                    <span className="flex items-center gap-1 text-purple-400">
                      <Gem className="h-4 w-4" />
                      {item.price_gems}
                    </span>
                  )}
                  {item.is_limited && (
                    <span className="text-xs text-red-400">Limited</span>
                  )}
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-border">
                  <button
                    onClick={() => toggleActive(item)}
                    className={`p-2 rounded-lg transition-colors ${item.is_active ? 'text-green-400 hover:bg-green-500/20' : 'text-gray-400 hover:bg-gray-500/20'}`}
                  >
                    {item.is_active ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                  </button>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEdit(item)}
                      className="p-2 rounded-lg text-foreground-muted hover:text-foreground hover:bg-card-hover transition-colors"
                    >
                      <Edit className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => deleteItem(item.id)}
                      className="p-2 rounded-lg text-red-400 hover:bg-red-500/20 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
