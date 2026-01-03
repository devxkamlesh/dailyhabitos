'use client'

import { useEffect, useState, useMemo } from 'react'
import { Receipt, RefreshCw, Search, IndianRupee, CheckCircle, XCircle, RotateCcw, User, Calendar, CreditCard, ExternalLink, Hash } from 'lucide-react'

interface Transaction {
  id: string
  user_id: string
  order_id: string
  provider_payment_id: string
  provider_signature: string | null
  amount: number
  currency: string
  status: 'captured' | 'failed' | 'refunded'
  metadata: Record<string, unknown> | null
  created_at: string
  user: {
    id: string
    email: string
    user_profile: { display_name: string } | null
  } | null
  order: {
    id: string
    provider_order_id: string
    plan_key: string
    billing_cycle: string
    payment_provider: string
  } | null
}

interface Stats {
  total: number
  captured: number
  failed: number
  refunded: number
  totalCaptured: number
  totalRefunded: number
}

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [stats, setStats] = useState<Stats>({ total: 0, captured: 0, failed: 0, refunded: 0, totalCaptured: 0, totalRefunded: 0 })
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [filter, setFilter] = useState<string>('all')
  const [search, setSearch] = useState('')

  useEffect(() => {
    fetchTransactions()
  }, [filter])

  async function fetchTransactions() {
    try {
      const params = new URLSearchParams()
      if (filter !== 'all') params.set('status', filter)
      const res = await fetch(`/api/admin/transactions?${params}`)
      if (res.ok) {
        const data = await res.json()
        if (data.success) {
          setTransactions(data.data || [])
          setStats(data.stats || { total: 0, captured: 0, failed: 0, refunded: 0, totalCaptured: 0, totalRefunded: 0 })
        }
      }
    } catch (error) {
      console.error('Failed to fetch transactions:', error)
    } finally {
      setLoading(false)
    }
  }

  async function handleRefresh() {
    setRefreshing(true)
    await fetchTransactions()
    setRefreshing(false)
  }

  const filteredTransactions = useMemo(() => {
    if (!search) return transactions
    const q = search.toLowerCase()
    return transactions.filter(t => 
      t.provider_payment_id.toLowerCase().includes(q) ||
      t.user?.email?.toLowerCase().includes(q) ||
      t.user?.user_profile?.display_name?.toLowerCase().includes(q) ||
      t.order?.provider_order_id?.toLowerCase().includes(q) ||
      t.order?.plan_key?.toLowerCase().includes(q)
    )
  }, [transactions, search])

  const getStatusConfig = (status: string) => {
    const configs: Record<string, { color: string; bg: string; icon: typeof CheckCircle }> = {
      captured: { color: 'text-green-400', bg: 'bg-green-500/20', icon: CheckCircle },
      failed: { color: 'text-red-400', bg: 'bg-red-500/20', icon: XCircle },
      refunded: { color: 'text-amber-400', bg: 'bg-amber-500/20', icon: RotateCcw },
    }
    return configs[status] || configs.captured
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
            <Receipt className="h-7 w-7 text-primary" />
            Transactions
          </h1>
          <p className="text-foreground-muted">Payment transactions history</p>
        </div>
        <button onClick={handleRefresh} disabled={refreshing} className="p-2 rounded-lg border border-border hover:bg-card-hover">
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-foreground-muted">Total</p>
            <Receipt className="h-4 w-4 text-foreground-muted" />
          </div>
          <p className="text-2xl font-bold text-foreground mt-1">{stats.total}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-foreground-muted">Captured</p>
            <CheckCircle className="h-4 w-4 text-green-400" />
          </div>
          <p className="text-2xl font-bold text-green-400 mt-1">{stats.captured}</p>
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
            <IndianRupee className="h-4 w-4 text-green-400" />
          </div>
          <p className="text-2xl font-bold text-green-400 mt-1">{formatAmount(stats.totalCaptured)}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-foreground-muted">Refunded</p>
            <IndianRupee className="h-4 w-4 text-amber-400" />
          </div>
          <p className="text-2xl font-bold text-amber-400 mt-1">{formatAmount(stats.totalRefunded)}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground-muted" />
          <input
            type="text"
            placeholder="Search by payment ID, order ID, email, or plan..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
        <div className="flex gap-2 border-b sm:border-b-0 border-border overflow-x-auto">
          {['all', 'captured', 'failed', 'refunded'].map(f => (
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

      {/* Transactions List */}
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
      ) : filteredTransactions.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-12 text-center">
          <Receipt className="h-12 w-12 text-foreground-muted mx-auto mb-4" />
          <p className="text-foreground-muted">{search ? 'No transactions match your search' : 'No transactions found'}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredTransactions.map((transaction) => {
            const statusConfig = getStatusConfig(transaction.status)
            const StatusIcon = statusConfig.icon

            return (
              <div key={transaction.id} className="rounded-xl border border-border bg-card p-6">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2 flex-wrap">
                      <code className="text-sm font-mono text-foreground bg-card-hover px-2 py-0.5 rounded">
                        {transaction.provider_payment_id}
                      </code>
                      <span className={`px-2 py-0.5 rounded text-xs font-medium flex items-center gap-1 ${statusConfig.bg} ${statusConfig.color}`}>
                        <StatusIcon className="h-3 w-3" />
                        {transaction.status}
                      </span>
                      {transaction.order && (
                        <>
                          <span className={`px-2 py-0.5 rounded text-xs font-medium ${getPlanBadge(transaction.order.plan_key)}`}>
                            {transaction.order.plan_key}
                          </span>
                          <span className="px-2 py-0.5 rounded text-xs font-medium bg-card-hover text-foreground-muted">
                            {transaction.order.billing_cycle}
                          </span>
                        </>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-4 text-sm text-foreground-muted flex-wrap">
                      {transaction.user && (
                        <span className="flex items-center gap-1">
                          <User className="h-3 w-3" />
                          {transaction.user.user_profile?.display_name || transaction.user.email}
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {new Date(transaction.created_at).toLocaleString('en-IN')}
                      </span>
                      {transaction.order && (
                        <span className="flex items-center gap-1">
                          <CreditCard className="h-3 w-3" />
                          {transaction.order.payment_provider}
                        </span>
                      )}
                    </div>

                    {transaction.order && (
                      <div className="mt-2 text-xs text-foreground-muted flex items-center gap-1">
                        <Hash className="h-3 w-3" />
                        Order: <code className="bg-card-hover px-1 rounded">{transaction.order.provider_order_id}</code>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className={`text-xl font-bold ${transaction.status === 'refunded' ? 'text-amber-400' : transaction.status === 'captured' ? 'text-green-400' : 'text-red-400'}`}>
                        {transaction.status === 'refunded' ? '-' : ''}{formatAmount(transaction.amount, transaction.currency)}
                      </p>
                      <p className="text-xs text-foreground-muted">{transaction.currency}</p>
                    </div>
                    {transaction.user && (
                      <a
                        href={`/admin/users/${transaction.user.id}`}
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
