'use client'

import { useState, useEffect, useCallback } from 'react'
import { 
  CheckCircle, AlertTriangle, XCircle, Clock, Server, Database,
  Globe, Zap, RefreshCw, Bell, Shield, Mail, Calendar,
  Activity, ChevronDown, ChevronUp, Loader2
} from 'lucide-react'
import Link from 'next/link'

type ServiceStatus = 'operational' | 'degraded' | 'outage' | 'maintenance'

interface ServiceHealth {
  id: string
  name: string
  description: string
  icon: string
  status: ServiceStatus
  responseTime: number | null
  uptime: number
  uptimeHistory: { date: string; status: ServiceStatus }[]
}

interface IncidentUpdate {
  id: string
  message: string
  status: string
  time: string
}

interface Incident {
  id: string
  title: string
  status: 'investigating' | 'identified' | 'monitoring' | 'resolved'
  severity: 'minor' | 'major' | 'critical'
  createdAt: string
  resolvedAt: string | null
  affectedServices: string[]
  updates: IncidentUpdate[]
}

interface MaintenanceWindow {
  id: string
  title: string
  description: string
  scheduledStart: string
  scheduledEnd: string
  status: string
  affectedServices: string[]
}

interface StatusData {
  services: ServiceHealth[]
  incidents: Incident[]
  maintenance: MaintenanceWindow[]
  stats: {
    overallUptime: number
    avgResponseTime: number
    servicesCount: number
    activeIncidents: number
  }
  lastUpdated: string
}

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  globe: Globe,
  zap: Zap,
  database: Database,
  shield: Shield,
  bell: Bell,
  mail: Mail,
  calendar: Calendar,
  activity: Activity,
  server: Server,
}

const statusConfig: Record<ServiceStatus, { label: string; bgColor: string; textColor: string; dotColor: string; icon: React.ComponentType<{ className?: string }> }> = {
  operational: { label: 'Operational', bgColor: 'bg-green-500/10', textColor: 'text-green-400', dotColor: 'bg-green-400', icon: CheckCircle },
  degraded: { label: 'Degraded Performance', bgColor: 'bg-amber-500/10', textColor: 'text-amber-400', dotColor: 'bg-amber-400', icon: AlertTriangle },
  outage: { label: 'Major Outage', bgColor: 'bg-red-500/10', textColor: 'text-red-400', dotColor: 'bg-red-400', icon: XCircle },
  maintenance: { label: 'Under Maintenance', bgColor: 'bg-blue-500/10', textColor: 'text-blue-400', dotColor: 'bg-blue-400', icon: Clock },
}

const dayStatusColors: Record<ServiceStatus, string> = {
  operational: 'bg-green-400',
  degraded: 'bg-amber-400',
  outage: 'bg-red-400',
  maintenance: 'bg-blue-400',
}

const incidentStatusConfig: Record<string, { label: string; color: string }> = {
  investigating: { label: 'Investigating', color: 'bg-red-500/10 text-red-400 border-red-500/20' },
  identified: { label: 'Identified', color: 'bg-amber-500/10 text-amber-400 border-amber-500/20' },
  monitoring: { label: 'Monitoring', color: 'bg-blue-500/10 text-blue-400 border-blue-500/20' },
  resolved: { label: 'Resolved', color: 'bg-green-500/10 text-green-400 border-green-500/20' },
}

const severityConfig: Record<string, { label: string; color: string }> = {
  minor: { label: 'Minor', color: 'text-amber-400' },
  major: { label: 'Major', color: 'text-orange-400' },
  critical: { label: 'Critical', color: 'text-red-400' },
}

function UptimeBar({ history }: { history: { date: string; status: ServiceStatus }[] }) {
  const [hoveredDay, setHoveredDay] = useState<number | null>(null)
  
  return (
    <div className="flex gap-[2px] h-8 items-end">
      {history.map((day, i) => {
        const date = new Date(day.date)
        const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
        
        return (
          <div
            key={i}
            className="relative group flex-1"
            onMouseEnter={() => setHoveredDay(i)}
            onMouseLeave={() => setHoveredDay(null)}
          >
            <div
              className={`w-full h-8 rounded-sm ${dayStatusColors[day.status]} opacity-80 hover:opacity-100 transition-opacity cursor-pointer`}
            />
            {hoveredDay === i && (
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-card border border-border rounded-lg shadow-xl z-10 whitespace-nowrap">
                <p className="text-xs font-medium text-foreground">{dateStr}</p>
                <p className={`text-xs ${statusConfig[day.status]?.textColor || 'text-foreground-muted'}`}>
                  {day.status === 'operational' ? '100% uptime' : day.status}
                </p>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

function ServiceCard({ service }: { service: ServiceHealth }) {
  const config = statusConfig[service.status]
  const IconComponent = iconMap[service.icon] || Server
  
  return (
    <div className="bg-card border border-border rounded-xl p-6 hover:border-border-hover transition-colors">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-surface">
            <IconComponent className="h-5 w-5 text-foreground-muted" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground">{service.name}</h3>
            <p className="text-sm text-foreground-muted">{service.description}</p>
          </div>
        </div>
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full ${config.bgColor}`}>
          <div className={`w-2 h-2 rounded-full ${config.dotColor}`} />
          <span className={`text-sm font-medium ${config.textColor}`}>{config.label}</span>
        </div>
      </div>
      
      <div className="mb-3">
        <UptimeBar history={service.uptimeHistory} />
      </div>
      
      <div className="flex items-center justify-between text-sm">
        <span className="text-foreground-muted">90 days ago</span>
        <div className="flex items-center gap-4">
          {service.responseTime && (
            <span className="text-foreground-muted">{service.responseTime}ms</span>
          )}
          <span className="text-foreground-muted font-medium">{service.uptime}% uptime</span>
        </div>
        <span className="text-foreground-muted">Today</span>
      </div>
    </div>
  )
}

function IncidentCard({ incident, services }: { incident: Incident; services: ServiceHealth[] }) {
  const [expanded, setExpanded] = useState(false)
  const statusConf = incidentStatusConfig[incident.status]
  const severityConf = severityConfig[incident.severity]
  
  const affectedServiceNames = incident.affectedServices
    .map(id => services.find(s => s.id === id)?.name)
    .filter(Boolean)
    .join(', ')

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    })
  }

  const formatTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      timeZoneName: 'short',
    })
  }
  
  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-6 py-4 hover:bg-surface/50 transition-colors"
      >
        <div className="flex items-center gap-4">
          <div className={`w-3 h-3 rounded-full ${incident.status === 'resolved' ? 'bg-green-400' : 'bg-amber-400'}`} />
          <div className="text-left">
            <h3 className="font-medium text-foreground">{incident.title}</h3>
            <div className="flex items-center gap-3 mt-1">
              <span className="text-sm text-foreground-muted">{formatDate(incident.createdAt)}</span>
              <span className={`text-xs ${severityConf.color}`}>• {severityConf.label}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className={`px-3 py-1 rounded-full text-xs font-medium border ${statusConf.color}`}>
            {statusConf.label}
          </span>
          {expanded ? (
            <ChevronUp className="h-5 w-5 text-foreground-muted" />
          ) : (
            <ChevronDown className="h-5 w-5 text-foreground-muted" />
          )}
        </div>
      </button>
      
      {expanded && (
        <div className="px-6 pb-4 border-t border-border">
          {affectedServiceNames && (
            <div className="py-3 mb-3 border-b border-border">
              <p className="text-sm text-foreground-muted">
                Affected: {affectedServiceNames}
              </p>
            </div>
          )}
          <div className="space-y-4">
            {incident.updates.map((update, j) => (
              <div key={update.id || j} className="flex gap-4">
                <div className="flex flex-col items-center">
                  <div className={`w-2 h-2 rounded-full mt-2 ${
                    update.status === 'resolved' ? 'bg-green-400' :
                    update.status === 'monitoring' ? 'bg-blue-400' :
                    update.status === 'identified' ? 'bg-amber-400' : 'bg-red-400'
                  }`} />
                  {j < incident.updates.length - 1 && (
                    <div className="w-px h-full bg-border mt-1" />
                  )}
                </div>
                <div className="flex-1 pb-4">
                  <p className="text-sm font-medium text-foreground-muted">{formatTime(update.time)}</p>
                  <p className="text-sm text-foreground mt-1">{update.message}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function MaintenanceCard({ maintenance, services }: { maintenance: MaintenanceWindow; services: ServiceHealth[] }) {
  const affectedServiceNames = maintenance.affectedServices
    .map(id => services.find(s => s.id === id)?.name)
    .filter(Boolean)
    .join(', ')

  const formatDateTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZoneName: 'short',
    })
  }

  return (
    <div className="bg-blue-500/5 border border-blue-500/20 rounded-xl p-6">
      <div className="flex items-start gap-4">
        <div className="p-2 rounded-lg bg-blue-500/10">
          <Clock className="h-5 w-5 text-blue-400" />
        </div>
        <div className="flex-1">
          <h3 className="font-semibold text-foreground">{maintenance.title}</h3>
          {maintenance.description && (
            <p className="text-sm text-foreground-muted mt-1">{maintenance.description}</p>
          )}
          <div className="flex flex-wrap gap-4 mt-3 text-sm">
            <span className="text-foreground-muted">
              Start: <span className="text-foreground">{formatDateTime(maintenance.scheduledStart)}</span>
            </span>
            <span className="text-foreground-muted">
              End: <span className="text-foreground">{formatDateTime(maintenance.scheduledEnd)}</span>
            </span>
          </div>
          {affectedServiceNames && (
            <p className="text-sm text-foreground-muted mt-2">
              Affected: {affectedServiceNames}
            </p>
          )}
        </div>
        <span className={`px-3 py-1 rounded-full text-xs font-medium ${
          maintenance.status === 'in_progress' 
            ? 'bg-blue-500/20 text-blue-400' 
            : 'bg-surface text-foreground-muted'
        }`}>
          {maintenance.status === 'in_progress' ? 'In Progress' : 'Scheduled'}
        </span>
      </div>
    </div>
  )
}

export default function StatusPage() {
  const [data, setData] = useState<StatusData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  const fetchStatus = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    
    try {
      const res = await fetch('/api/status', { cache: 'no-store' })
      const json = await res.json()
      
      if (json.success) {
        setData(json.data)
        setError(null)
      } else {
        setError('Failed to fetch status')
      }
    } catch (err) {
      setError('Failed to connect to status API')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    fetchStatus()
    
    // Auto-refresh every 5 minutes (reduced from 60s for better performance)
    const interval = setInterval(() => fetchStatus(true), 300000)
    return () => clearInterval(interval)
  }, [fetchStatus])

  const formatLastUpdated = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZoneName: 'short',
    })
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-4" />
          <p className="text-foreground-muted">Loading status...</p>
        </div>
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <AlertTriangle className="h-12 w-12 text-amber-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-foreground mb-2">Unable to load status</h2>
          <p className="text-foreground-muted mb-4">{error}</p>
          <button
            onClick={() => fetchStatus()}
            className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-hover transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    )
  }

  const allOperational = data.services.every(s => s.status === 'operational')
  const activeIncidents = data.incidents.filter(i => i.status !== 'resolved')
  const upcomingMaintenance = data.maintenance.filter(m => m.status === 'scheduled')

  return (
    <div className="min-h-screen py-12 px-4">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="text-center mb-10">
          <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-3">
            Daily Habitos Status
          </h1>
          <p className="text-foreground-muted text-lg">
            Real-time system status and incident history
          </p>
        </div>

        {/* Overall Status Banner */}
        <div className={`rounded-2xl p-8 mb-10 border ${
          allOperational 
            ? 'bg-green-500/5 border-green-500/20' 
            : 'bg-amber-500/5 border-amber-500/20'
        }`}>
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              {allOperational ? (
                <div className="p-3 rounded-full bg-green-500/10">
                  <CheckCircle className="h-10 w-10 text-green-400" />
                </div>
              ) : (
                <div className="p-3 rounded-full bg-amber-500/10">
                  <AlertTriangle className="h-10 w-10 text-amber-400" />
                </div>
              )}
              <div>
                <h2 className="text-2xl font-bold text-foreground">
                  {allOperational ? 'All Systems Operational' : 'Partial System Outage'}
                </h2>
                <p className="text-foreground-muted">
                  {allOperational 
                    ? 'All services are running smoothly' 
                    : 'Some services are experiencing issues'}
                </p>
              </div>
            </div>
            <button
              onClick={() => fetchStatus(true)}
              disabled={refreshing}
              className="flex items-center gap-2 text-sm text-foreground-muted hover:text-foreground transition-colors"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
              <span>{refreshing ? 'Refreshing...' : `Updated: ${formatLastUpdated(data.lastUpdated)}`}</span>
            </button>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
          <div className="bg-card border border-border rounded-xl p-5 text-center">
            <p className="text-3xl font-bold text-green-400">{data.stats.overallUptime}%</p>
            <p className="text-sm text-foreground-muted mt-1">Overall Uptime</p>
          </div>
          <div className="bg-card border border-border rounded-xl p-5 text-center">
            <p className="text-3xl font-bold text-foreground">{data.stats.servicesCount}</p>
            <p className="text-sm text-foreground-muted mt-1">Services Monitored</p>
          </div>
          <div className="bg-card border border-border rounded-xl p-5 text-center">
            <p className="text-3xl font-bold text-foreground">
              {data.stats.avgResponseTime > 0 ? `${data.stats.avgResponseTime}ms` : '—'}
            </p>
            <p className="text-sm text-foreground-muted mt-1">Avg Response</p>
          </div>
          <div className="bg-card border border-border rounded-xl p-5 text-center">
            <p className={`text-3xl font-bold ${data.stats.activeIncidents > 0 ? 'text-amber-400' : 'text-green-400'}`}>
              {data.stats.activeIncidents}
            </p>
            <p className="text-sm text-foreground-muted mt-1">Active Incidents</p>
          </div>
        </div>

        {/* Upcoming Maintenance */}
        {upcomingMaintenance.length > 0 && (
          <div className="mb-10">
            <h2 className="text-xl font-bold text-foreground mb-6">Scheduled Maintenance</h2>
            <div className="space-y-4">
              {upcomingMaintenance.map(m => (
                <MaintenanceCard key={m.id} maintenance={m} services={data.services} />
              ))}
            </div>
          </div>
        )}

        {/* Active Incidents */}
        {activeIncidents.length > 0 && (
          <div className="mb-10">
            <h2 className="text-xl font-bold text-foreground mb-6">Active Incidents</h2>
            <div className="space-y-4">
              {activeIncidents.map(incident => (
                <IncidentCard key={incident.id} incident={incident} services={data.services} />
              ))}
            </div>
          </div>
        )}

        {/* Services Grid */}
        <div className="mb-12">
          <h2 className="text-xl font-bold text-foreground mb-6">Service Status</h2>
          <div className="grid gap-4">
            {data.services.map(service => (
              <ServiceCard key={service.id} service={service} />
            ))}
          </div>
        </div>

        {/* Status Legend */}
        <div className="flex flex-wrap items-center justify-center gap-6 mb-12 p-4 bg-surface/50 rounded-xl">
          {Object.entries(statusConfig).map(([key, config]) => (
            <div key={key} className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${config.dotColor}`} />
              <span className="text-sm text-foreground-muted">{config.label}</span>
            </div>
          ))}
        </div>

        {/* Incident History */}
        <div className="mb-12">
          <h2 className="text-xl font-bold text-foreground mb-6">Incident History</h2>
          
          {data.incidents.length === 0 ? (
            <div className="bg-card border border-border rounded-xl p-12 text-center">
              <CheckCircle className="h-16 w-16 text-green-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-foreground mb-2">No Recent Incidents</h3>
              <p className="text-foreground-muted">No incidents reported in the past 90 days</p>
            </div>
          ) : (
            <div className="space-y-4">
              {data.incidents.filter(i => i.status === 'resolved').map(incident => (
                <IncidentCard key={incident.id} incident={incident} services={data.services} />
              ))}
            </div>
          )}
        </div>

        {/* Subscribe Section */}
        <div className="bg-gradient-to-br from-primary/10 to-accent-purple/10 border border-primary/20 rounded-2xl p-8 text-center">
          <Bell className="h-12 w-12 text-primary mx-auto mb-4" />
          <h3 className="text-xl font-bold text-foreground mb-2">Stay Updated</h3>
          <p className="text-foreground-muted mb-6 max-w-md mx-auto">
            Get notified about scheduled maintenance and service disruptions
          </p>
          <Link
            href="/#newsletter"
            className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-white font-medium rounded-xl hover:bg-primary-hover transition-colors"
          >
            Subscribe to Updates
          </Link>
        </div>

        {/* Footer Info */}
        <div className="mt-12 text-center text-sm text-foreground-muted">
          <p>
            For urgent issues, contact us at{' '}
            <a href="mailto:support@dailyhabitos.online" className="text-primary hover:underline">
              support@dailyhabitos.online
            </a>
          </p>
        </div>
      </div>
    </div>
  )
}
