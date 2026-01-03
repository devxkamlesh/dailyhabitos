'use client'

import { useEffect, useState, useMemo } from 'react'
import { ShoppingCart, RefreshCw, Search, IndianRupee, Clock, CheckCircle, XCircle, AlertTriangle, RotateCcw, User, Calendar, CreditCard, ExternalLink } from 'lucide-react'

interface Order {
  id: string
  user_id: string
  provider_order_id: string
  amount: number
  currency: string
  status: 'created' | 'paid' | 'failed' | 'expired' | 'refunded'
  plan_key: string
  billing_cycle: string
  payment_provider: string
  created_at: string
  updated_at: string
  user: {
    id: string
    email: string
    user_profile: { display_name: string } | null
  } | null
  payment_transaction: {
    id: string
    provider_payment_id: string
    amount: number
    status: string
    created_at: string
  }[]
}

interface Stats {
  total: number
  created: number
  paid: number
  failed: number
  expired: number
  refunded: number
  totalRevenue: number
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([])
  const [stats, setStats] = useState<Stats>({ total: 0, created: 0, paid: 0, failed: 0, expired: 0, refunded: 0, totalRevenue: 0 })
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [filter, setFilter] = useState<string>('all')
  const [search, setSearch] = useState('')

  useEffect(() => {
    fetchOrders()
  }, [filter])

  async function fetchOrders() {
    try {
      const params = new URLSearchParams()
      if (filter !== 'all') params.set('status', filter)
      const res = await fetch(`/api/admin/orders?${params}`)
      if (res.ok) {
        const data = await res.json()
        if (data.success) {
          setOrders(data.data || [])
          setStats(data.stats || { total: 0, created: 0, paid: 0, failed: 0, expired: 0, refunded: 0, totalRevenue: 0 })
        }
      }
    } catch (error) {
      console.error('Failed to fetch orders:', error)
    } finally {
      setLoading(false)
    }
  }

  async function handleRefresh() {
    setRefreshing(true)
    await fetchOrders()
    setRefreshing(false)
  }

  const filteredOrders = useMemo(() => {
    if (!search) return orders
    const q = search.toLowerCase()
    return orders.filter(o => 
      o.provider_order_id.toLowerCase().includes(q) ||
      o.user?.email?.toLowerCase().includes(q) ||
      o.user?.user_profile?.display_name?.toLowerCase().includes(q) ||
      o.plan_key.toLowerCase().includes(q)
    )
  }, [orders, search])

  const getStatusConfig = (status: string) => {
    const configs: Record<string, { color: string; bg: string; icon: typeof CheckCircle }> = {
      created: { color: 'text-blue-400', bg: 'bg-blue-500/20', icon: Clock },
      paid: { color: 'text-green-400', bg: 'bg-green-500/20', icon: CheckCircle },
      failed: { color: 'text-red-400', bg: 'bg-red-500/20', icon: XCircle },
      expired: { color: 'text-gray-400', bg: 'bg-gray-500/20', icon: AlertTriangle },
      refunded: { color: 'text-amber-400', bg: 'bg-amber-500/20', icon: RotateCcw },
    }
    return configs[status] || configs.created
  }

  const formatAmount = (amount: number, currency: string = 'INR') => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      minimumFractionDigits: 0,
    }).format(amount)
  }

  const getPlanBadge = (plan: string) => {
    const colors: Record<string, string> = {
      free: 'bg-gray-500/20 text-gray-400',
      pro: 'bg-blue-500/20 text-blue-400',
      max: 'bg-purple-500/20 text-purple-400',
      premium: 'bg-amber-500/20 text-amber-400',
    }
    return colors[plan] || 'bg-gray-500/20 text-gray-400'
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <ShoppingCart className="h-7 w-7 text-primary" />
            Orders
          </h1>
          <p className="text-foreground-muted">Payment orders and transactions</p>
        </div>
        <button onClick={handleRefresh} disabled={refreshing} className="p-2 rounded-lg border border-border hover:bg-card-hover">
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-foreground-muted">Total Orders</p>
            <ShoppingCart className="h-4 w-4 text-foreground-muted" />
          </div>
          <p className="text-2xl font-bold text-foreground mt-1">{stats.total}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-foreground-muted">Paid</p>
            <CheckCircle className="h-4 w-4 text-green-400" />
          </div>
          <p className="text-2xl font-bold text-green-400 mt-1">{stats.paid}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-foreground-muted">Pending</p>
            <Clock className="h-4 w-4 text-blue-400" />
          </div>
          <p className="text-2xl font-bold text-blue-400 mt-1">{stats.created}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-foreground-muted">Failed</p>
            <XCircle className="h-4 w-4 text-red-400" />
          </div>
          <p className="text-2xl font-bold text-red-400 mt-1">{stats.failed}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-foreground-muted">Refunded</p>
            <RotateCcw className="h-4 w-4 text-amber-400" />
          </div>
          <p className="text-2xl font-bold text-amber-400 mt-1">{stats.refunded}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-foreground-muted">Revenue</p>
            <IndianRupee className="h-4 w-4 text-primary" />
          </div>
          <p className="text-2xl font-bold text-primary mt-1">{formatAmount(stats.totalRevenue)}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground-muted" />
          <input
            type="text"
            placeholder="Search by order ID, email, name, or plan..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
        <div className="flex gap-2 border-b sm:border-b-0 border-border overflow-x-auto">
          {['all', 'created', 'paid', 'failed', 'expired', 'refunded'].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 text-sm font-medium whitespace-nowrap border-b-2 sm:border-b-0 sm:rounded-lg transition-colors ${
                filter === f 
                  ? 'border-primary text-primary sm:bg-primary/10' 
                  : 'border-transparent text-foreground-muted hover:text-foreground sm:hover:bg-card-hover'
              }`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Orders List */}
      {loading ? (
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="rounded-xl border border-border bg-card p-6 animate-pulse">
              <div className="h-5 w-48 bg-card-hover rounded mb-3" />
              <div className="h-4 w-full bg-card-hover rounded mb-2" />
              <div className="h-4 w-3/4 bg-card-hover rounded" />
            </div>
          ))}
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-12 text-center">
          <ShoppingCart className="h-12 w-12 text-foreground-muted mx-auto mb-4" />
          <p className="text-foreground-muted">{search ? 'No orders match your search' : 'No orders found'}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const statusConfig = getStatusConfig(order.status)
            const StatusIcon = statusConfig.icon
            const transaction = order.payment_transaction?.[0]

            return (
              <div key={order.id} className="rounded-xl border border-border bg-card p-6">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2 flex-wrap">
                      <code className="text-sm font-mono text-foreground bg-card-hover px-2 py-0.5 rounded">
                        {order.provider_order_id}
                      </code>
                      <span className={`px-2 py-0.5 rounded text-xs font-medium flex items-center gap-1 ${statusConfig.bg} ${statusConfig.color}`}>
                        <StatusIcon className="h-3 w-3" />
                        {order.status}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-xs font-medium ${getPlanBadge(order.plan_key)}`}>
                        {order.plan_key}
                      </span>
                      <span className="px-2 py-0.5 rounded text-xs font-medium bg-card-hover text-foreground-muted">
                        {order.billing_cycle}
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-4 text-sm text-foreground-muted flex-wrap">
                      {order.user && (
                        <span className="flex items-center gap-1">
                          <User className="h-3 w-3" />
                          {order.user.user_profile?.display_name || order.user.email}
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {new Date(order.created_at).toLocaleString('en-IN')}
                      </span>
                      <span className="flex items-center gap-1">
                        <CreditCard className="h-3 w-3" />
                        {order.payment_provider}
                      </span>
                    </div>

                    {transaction && (
                      <div className="mt-2 text-xs text-foreground-muted">
                        Payment ID: <code className="bg-card-hover px-1 rounded">{transaction.provider_payment_id}</code>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-xl font-bold text-foreground">{formatAmount(order.amount, order.currency)}</p>
                      <p className="text-xs text-foreground-muted">{order.currency}</p>
                    </div>
                    {order.user && (
                      <a
                        href={`/admin/users/${order.user.id}`}
                        className="p-2 rounded-lg text-foreground-muted hover:text-foreground hover:bg-card-hover"
                        title="View User"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    )}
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
