'use client'

import { useState, useEffect, useMemo } from 'react'
import { Database, Table, RefreshCw, Search, CheckCircle, AlertTriangle, TrendingUp, HardDrive, Layers, BarChart3, ChevronDown, ChevronRight, ExternalLink, X, ChevronLeft, Loader2, Eye } from 'lucide-react'

interface TableInfo {
  name: string
  rows: number
  exists: boolean
}

interface Stats {
  totalTables: number
  totalRows: number
  largestTable: string
  largestTableRows: number
}

interface TableDetail {
  table: string
  count: number
  columns: string[]
  rows: Record<string, unknown>[]
  limit: number
  offset: number
}

const tableCategories: Record<string, string[]> = {
  'Users & Auth': ['user', 'user_profile', 'user_settings', 'user_admin_role'],
  'Habits': ['habit', 'habit_completion', 'habit_streak'],
  'Rewards & Gamification': ['reward_balance', 'reward_transaction', 'achievement_definition', 'user_achievement', 'badge_definition', 'user_badge'],
  'Billing & Subscriptions': ['subscription_plan', 'user_subscription', 'subscription_history', 'payment_order', 'payment_transaction', 'coupon', 'coupon_usage'],
  'Shop': ['shop_item', 'shop_transaction', 'user_inventory'],
  'Features': ['focus_session', 'journal_entry', 'notification', 'announcement', 'announcement_dismissal'],
  'Social': ['friendship'],
  'System': ['feature_flag', 'api_logs'],
}

const getCategoryForTable = (tableName: string): string => {
  for (const [category, tables] of Object.entries(tableCategories)) {
    if (tables.includes(tableName)) return category
  }
  return 'Other'
}

const getRowCountColor = (rows: number): string => {
  if (rows === 0) return 'text-gray-400'
  if (rows < 100) return 'text-blue-400'
  if (rows < 1000) return 'text-green-400'
  if (rows < 10000) return 'text-amber-400'
  return 'text-red-400'
}

const formatNumber = (num: number): string => {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`
  return num.toString()
}

const formatCellValue = (value: unknown): string => {
  if (value === null || value === undefined) return '—'
  if (typeof value === 'boolean') return value ? '✓' : '✗'
  if (typeof value === 'object') return JSON.stringify(value).slice(0, 50) + (JSON.stringify(value).length > 50 ? '...' : '')
  if (typeof value === 'string' && value.length > 50) return value.slice(0, 50) + '...'
  return String(value)
}

export default function DatabasePage() {
  const [tables, setTables] = useState<TableInfo[]>([])
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [search, setSearch] = useState('')
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set(Object.keys(tableCategories)))
  const [viewMode, setViewMode] = useState<'category' | 'list' | 'grid'>('category')
  const [sortBy, setSortBy] = useState<'name' | 'rows'>('rows')
  
  // Table detail modal
  const [selectedTable, setSelectedTable] = useState<string | null>(null)
  const [tableDetail, setTableDetail] = useState<TableDetail | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailPage, setDetailPage] = useState(0)

  useEffect(() => { fetchDatabaseStats() }, [])

  async function fetchDatabaseStats() {
    try {
      const res = await fetch('/api/admin/database')
      if (res.ok) {
        const data = await res.json()
        if (data.success) {
          setTables(data.data.tables || [])
          setStats(data.data.stats || null)
        }
      }
    } catch (error) {
      console.error('Failed to fetch database stats:', error)
    } finally {
      setLoading(false)
    }
  }

  async function fetchTableDetail(tableName: string, page = 0) {
    setDetailLoading(true)
    try {
      const res = await fetch(`/api/admin/database/${tableName}?limit=20&offset=${page * 20}`)
      if (res.ok) {
        const data = await res.json()
        if (data.success) {
          setTableDetail(data.data)
          setDetailPage(page)
        }
      }
    } catch (error) {
      console.error('Failed to fetch table detail:', error)
    } finally {
      setDetailLoading(false)
    }
  }

  function openTableDetail(tableName: string) {
    setSelectedTable(tableName)
    setDetailPage(0)
    fetchTableDetail(tableName, 0)
  }

  function closeTableDetail() {
    setSelectedTable(null)
    setTableDetail(null)
  }

  async function handleRefresh() {
    setRefreshing(true)
    await fetchDatabaseStats()
    setRefreshing(false)
  }

  const toggleCategory = (category: string) => {
    setExpandedCategories(prev => {
      const next = new Set(prev)
      if (next.has(category)) next.delete(category)
      else next.add(category)
      return next
    })
  }

  const filteredTables = useMemo(() => {
    let result = tables
    if (search) result = result.filter(t => t.name.toLowerCase().includes(search.toLowerCase()))
    if (sortBy === 'name') result = [...result].sort((a, b) => a.name.localeCompare(b.name))
    else result = [...result].sort((a, b) => b.rows - a.rows)
    return result
  }, [tables, search, sortBy])

  const groupedTables = useMemo(() => {
    const groups: Record<string, TableInfo[]> = {}
    for (const table of filteredTables) {
      const category = getCategoryForTable(table.name)
      if (!groups[category]) groups[category] = []
      groups[category].push(table)
    }
    return groups
  }, [filteredTables])

  const categoryStats = useMemo(() => {
    const stats: Record<string, { tables: number; rows: number }> = {}
    for (const table of tables) {
      const category = getCategoryForTable(table.name)
      if (!stats[category]) stats[category] = { tables: 0, rows: 0 }
      stats[category].tables++
      stats[category].rows += table.rows
    }
    return stats
  }, [tables])

  const totalPages = tableDetail ? Math.ceil(tableDetail.count / 20) : 0

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Database className="h-7 w-7 text-primary" />
            Database Explorer
          </h1>
          <p className="text-foreground-muted">Monitor tables, rows, and browse data</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={handleRefresh} disabled={refreshing} className="flex items-center gap-2 px-4 py-2 border border-border rounded-lg hover:bg-card-hover">
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <a href={`https://supabase.com/dashboard`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90">
            <ExternalLink className="h-4 w-4" />
            Supabase
          </a>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-foreground-muted">Total Tables</p>
            <Layers className="h-4 w-4 text-foreground-muted" />
          </div>
          <p className="text-2xl font-bold text-foreground mt-1">{stats?.totalTables || tables.length}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-foreground-muted">Total Rows</p>
            <BarChart3 className="h-4 w-4 text-blue-400" />
          </div>
          <p className="text-2xl font-bold text-blue-400 mt-1">{formatNumber(stats?.totalRows || 0)}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-foreground-muted">Largest Table</p>
            <TrendingUp className="h-4 w-4 text-amber-400" />
          </div>
          <p className="text-2xl font-bold text-amber-400 mt-1 truncate">{stats?.largestTable || 'N/A'}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-foreground-muted">Status</p>
            <HardDrive className="h-4 w-4 text-green-400" />
          </div>
          <p className="text-2xl font-bold text-green-400 mt-1 flex items-center gap-2">
            <CheckCircle className="h-5 w-5" />Healthy
          </p>
        </div>
      </div>

      {/* Category Overview */}
      <div className="rounded-xl border border-border bg-card p-4">
        <h2 className="text-sm font-medium text-foreground mb-3">Category Distribution</h2>
        <div className="flex flex-wrap gap-2">
          {Object.entries(categoryStats).map(([category, data]) => (
            <div key={category} className="px-3 py-2 rounded-lg bg-card-hover border border-border">
              <p className="text-xs text-foreground-muted">{category}</p>
              <p className="text-sm font-medium text-foreground">{data.tables} tables · {formatNumber(data.rows)} rows</p>
            </div>
          ))}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground-muted" />
          <input type="text" placeholder="Search tables..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-2 rounded-lg border border-border bg-background text-foreground" />
        </div>
        <div className="flex gap-2">
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value as 'name' | 'rows')} className="px-3 py-2 rounded-lg border border-border bg-background text-foreground">
            <option value="rows">Sort by Rows</option>
            <option value="name">Sort by Name</option>
          </select>
          <div className="flex rounded-lg border border-border overflow-hidden">
            {(['category', 'list', 'grid'] as const).map(mode => (
              <button key={mode} onClick={() => setViewMode(mode)} className={`px-3 py-2 text-sm capitalize ${viewMode === mode ? 'bg-primary text-white' : 'bg-background text-foreground-muted hover:bg-card-hover'}`}>
                {mode}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Tables Display */}
      {loading ? (
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => <div key={i} className="rounded-xl border border-border bg-card p-4 animate-pulse h-16" />)}
        </div>
      ) : viewMode === 'category' ? (
        <div className="space-y-4">
          {Object.entries(groupedTables).map(([category, categoryTables]) => (
            <div key={category} className="rounded-xl border border-border bg-card overflow-hidden">
              <button onClick={() => toggleCategory(category)} className="w-full px-4 py-3 flex items-center justify-between bg-card-hover hover:bg-card-hover/80">
                <div className="flex items-center gap-3">
                  {expandedCategories.has(category) ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                  <span className="font-medium text-foreground">{category}</span>
                  <span className="text-xs text-foreground-muted bg-background px-2 py-0.5 rounded">{categoryTables.length}</span>
                </div>
                <span className="text-sm text-foreground-muted">{formatNumber(categoryTables.reduce((s, t) => s + t.rows, 0))} rows</span>
              </button>
              {expandedCategories.has(category) && (
                <div className="divide-y divide-border">
                  {categoryTables.map(table => (
                    <button key={table.name} onClick={() => openTableDetail(table.name)} className="w-full px-4 py-3 flex items-center justify-between hover:bg-card-hover/50 text-left">
                      <div className="flex items-center gap-3">
                        <Table className="h-4 w-4 text-foreground-muted" />
                        <code className="text-sm text-foreground">{table.name}</code>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className={`text-sm font-medium ${getRowCountColor(table.rows)}`}>{table.rows.toLocaleString()}</span>
                        <Eye className="h-4 w-4 text-foreground-muted" />
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredTables.map(table => (
            <button key={table.name} onClick={() => openTableDetail(table.name)} className="rounded-xl border border-border bg-card p-4 hover:border-primary/50 text-left">
              <div className="flex items-center gap-2 mb-2">
                <Table className="h-4 w-4 text-foreground-muted" />
                <code className="text-sm font-medium text-foreground truncate">{table.name}</code>
              </div>
              <p className={`text-2xl font-bold ${getRowCountColor(table.rows)}`}>{formatNumber(table.rows)}</p>
              <p className="text-xs text-foreground-muted">{getCategoryForTable(table.name)}</p>
            </button>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <table className="w-full">
            <thead className="bg-card-hover border-b border-border">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Table</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Category</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-foreground-muted uppercase">Rows</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-foreground-muted uppercase">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredTables.map(table => (
                <tr key={table.name} className="hover:bg-card-hover/50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Table className="h-4 w-4 text-foreground-muted" />
                      <code className="text-foreground">{table.name}</code>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-foreground-muted">{getCategoryForTable(table.name)}</td>
                  <td className={`px-4 py-3 text-right font-medium ${getRowCountColor(table.rows)}`}>{table.rows.toLocaleString()}</td>
                  <td className="px-4 py-3 text-center">
                    <button onClick={() => openTableDetail(table.name)} className="p-2 rounded-lg hover:bg-card-hover text-foreground-muted hover:text-foreground">
                      <Eye className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Table Detail Modal */}
      {selectedTable && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-xl w-full max-w-6xl max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-border">
              <div className="flex items-center gap-3">
                <Table className="h-5 w-5 text-primary" />
                <h2 className="text-lg font-semibold text-foreground">{selectedTable}</h2>
                {tableDetail && (
                  <span className="text-sm text-foreground-muted">({tableDetail.count.toLocaleString()} rows)</span>
                )}
              </div>
              <button onClick={closeTableDetail} className="p-2 rounded-lg hover:bg-card-hover text-foreground-muted hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <div className="flex-1 overflow-auto p-4">
              {detailLoading ? (
                <div className="flex items-center justify-center h-64">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
              ) : tableDetail && tableDetail.rows.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-card-hover border-b border-border sticky top-0">
                      <tr>
                        {tableDetail.columns.map(col => (
                          <th key={col} className="px-3 py-2 text-left text-xs font-semibold text-foreground-muted uppercase whitespace-nowrap">{col}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {tableDetail.rows.map((row, i) => (
                        <tr key={i} className="hover:bg-card-hover/50">
                          {tableDetail.columns.map(col => (
                            <td key={col} className="px-3 py-2 text-foreground whitespace-nowrap max-w-xs truncate" title={String(row[col])}>
                              {formatCellValue(row[col])}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="flex items-center justify-center h-64 text-foreground-muted">
                  No data in this table
                </div>
              )}
            </div>

            {tableDetail && totalPages > 1 && (
              <div className="flex items-center justify-between p-4 border-t border-border">
                <p className="text-sm text-foreground-muted">
                  Showing {detailPage * 20 + 1}-{Math.min((detailPage + 1) * 20, tableDetail.count)} of {tableDetail.count}
                </p>
                <div className="flex items-center gap-2">
                  <button onClick={() => fetchTableDetail(selectedTable, detailPage - 1)} disabled={detailPage === 0 || detailLoading} className="p-2 rounded-lg border border-border hover:bg-card-hover disabled:opacity-50">
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="text-sm text-foreground px-2">Page {detailPage + 1} of {totalPages}</span>
                  <button onClick={() => fetchTableDetail(selectedTable, detailPage + 1)} disabled={detailPage >= totalPages - 1 || detailLoading} className="p-2 rounded-lg border border-border hover:bg-card-hover disabled:opacity-50">
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Info */}
      <div className="rounded-xl border border-blue-500/30 bg-blue-500/5 p-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-blue-400 shrink-0 mt-0.5" />
          <div>
            <h3 className="font-medium text-blue-400">Tip</h3>
            <p className="text-sm text-foreground-muted">Click on any table to view its data. For full database management, use Supabase Studio.</p>
          </div>
        </div>
      </div>
    </div>
  )
}
