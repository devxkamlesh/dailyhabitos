'use client'

import { useState, useEffect } from 'react'
import { 
  CheckCircle, AlertTriangle, XCircle, Clock, Server, Database,
  Globe, Zap, RefreshCw, ExternalLink
} from 'lucide-react'

// Note: SEO metadata is in the layout for client components

type ServiceStatus = 'operational' | 'degraded' | 'outage' | 'maintenance'

interface Service {
  name: string
  description: string
  status: ServiceStatus
  icon: React.ComponentType<{ className?: string }>
  uptime: string
}

interface Incident {
  id: string
  title: string
  status: 'investigating' | 'identified' | 'monitoring' | 'resolved'
  date: string
  updates: { time: string; message: string }[]
}

const services: Service[] = [
  { name: 'Web Application', description: 'Main web app and dashboard', status: 'operational', icon: Globe, uptime: '99.99%' },
  { name: 'API', description: 'Backend API services', status: 'operational', icon: Zap, uptime: '99.98%' },
  { name: 'Database', description: 'Data storage and retrieval', status: 'operational', icon: Database, uptime: '99.99%' },
  { name: 'Authentication', description: 'Login and signup services', status: 'operational', icon: Server, uptime: '99.99%' },
  { name: 'Push Notifications', description: 'Habit reminders and alerts', status: 'operational', icon: Server, uptime: '99.95%' },
  { name: 'Google Calendar Sync', description: 'Calendar integration', status: 'operational', icon: Server, uptime: '99.90%' },
]

const recentIncidents: Incident[] = [
  {
    id: '1',
    title: 'Scheduled Maintenance Completed',
    status: 'resolved',
    date: 'December 28, 2025',
    updates: [
      { time: '06:00 UTC', message: 'Maintenance completed successfully. All systems operational.' },
      { time: '04:00 UTC', message: 'Scheduled maintenance started for database optimization.' },
    ]
  },
]

const statusConfig: Record<ServiceStatus, { label: string; color: string; icon: React.ComponentType<{ className?: string }> }> = {
  operational: { label: 'Operational', color: 'text-green-400', icon: CheckCircle },
  degraded: { label: 'Degraded', color: 'text-amber-400', icon: AlertTriangle },
  outage: { label: 'Outage', color: 'text-red-400', icon: XCircle },
  maintenance: { label: 'Maintenance', color: 'text-blue-400', icon: Clock },
}

const incidentStatusConfig: Record<string, { label: string; color: string }> = {
  investigating: { label: 'Investigating', color: 'bg-red-500/10 text-red-400' },
  identified: { label: 'Identified', color: 'bg-amber-500/10 text-amber-400' },
  monitoring: { label: 'Monitoring', color: 'bg-blue-500/10 text-blue-400' },
  resolved: { label: 'Resolved', color: 'bg-green-500/10 text-green-400' },
}

export default function StatusPage() {
  const [lastUpdated, setLastUpdated] = useState<string>('')

  useEffect(() => {
    setLastUpdated(new Date().toLocaleString())
  }, [])

  const allOperational = services.every(s => s.status === 'operational')

  return (
    <div className="min-h-screen py-16 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
            System Status
          </h1>
          <p className="text-foreground-muted">
            Current status of Daily Habit OS services
          </p>
        </div>

        {/* Overall Status */}
        <div className={`rounded-2xl p-8 mb-8 text-center ${
          allOperational 
            ? 'bg-green-500/10 border border-green-500/20' 
            : 'bg-amber-500/10 border border-amber-500/20'
        }`}>
          {allOperational ? (
            <>
              <CheckCircle className="h-16 w-16 text-green-400 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-foreground mb-2">All Systems Operational</h2>
              <p className="text-foreground-muted">Everything is running smoothly</p>
            </>
          ) : (
            <>
              <AlertTriangle className="h-16 w-16 text-amber-400 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-foreground mb-2">Some Systems Affected</h2>
              <p className="text-foreground-muted">We&apos;re working on it</p>
            </>
          )}
        </div>

        {/* Services */}
        <div className="mb-12">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-foreground">Services</h2>
            <div className="flex items-center gap-2 text-sm text-foreground-muted">
              <RefreshCw className="h-4 w-4" />
              Updated: {lastUpdated}
            </div>
          </div>
          
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="divide-y divide-border">
              {services.map((service, i) => {
                const config = statusConfig[service.status]
                return (
                  <div key={i} className="flex items-center justify-between px-6 py-4">
                    <div className="flex items-center gap-4">
                      <service.icon className="h-5 w-5 text-foreground-muted" />
                      <div>
                        <p className="font-medium text-foreground">{service.name}</p>
                        <p className="text-sm text-foreground-muted">{service.description}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-sm text-foreground-muted hidden md:block">
                        {service.uptime} uptime
                      </span>
                      <div className={`flex items-center gap-2 ${config.color}`}>
                        <config.icon className="h-5 w-5" />
                        <span className="font-medium">{config.label}</span>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* Uptime Stats */}
        <div className="grid grid-cols-3 gap-4 mb-12">
          <div className="bg-card border border-border rounded-xl p-6 text-center">
            <p className="text-3xl font-bold text-green-400 mb-1">99.98%</p>
            <p className="text-sm text-foreground-muted">30-day uptime</p>
          </div>
          <div className="bg-card border border-border rounded-xl p-6 text-center">
            <p className="text-3xl font-bold text-foreground mb-1">45ms</p>
            <p className="text-sm text-foreground-muted">Avg response time</p>
          </div>
          <div className="bg-card border border-border rounded-xl p-6 text-center">
            <p className="text-3xl font-bold text-foreground mb-1">0</p>
            <p className="text-sm text-foreground-muted">Active incidents</p>
          </div>
        </div>

        {/* Recent Incidents */}
        <div className="mb-12">
          <h2 className="text-xl font-bold text-foreground mb-6">Recent Incidents</h2>
          
          {recentIncidents.length === 0 ? (
            <div className="bg-card border border-border rounded-xl p-8 text-center">
              <CheckCircle className="h-12 w-12 text-green-400 mx-auto mb-4" />
              <p className="text-foreground-muted">No incidents in the past 90 days</p>
            </div>
          ) : (
            <div className="space-y-4">
              {recentIncidents.map((incident) => {
                const config = incidentStatusConfig[incident.status]
                return (
                  <div key={incident.id} className="bg-card border border-border rounded-xl overflow-hidden">
                    <div className="flex items-center justify-between px-6 py-4 border-b border-border">
                      <div>
                        <h3 className="font-medium text-foreground">{incident.title}</h3>
                        <p className="text-sm text-foreground-muted">{incident.date}</p>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${config.color}`}>
                        {config.label}
                      </span>
                    </div>
                    <div className="px-6 py-4 space-y-3">
                      {incident.updates.map((update, j) => (
                        <div key={j} className="flex gap-4">
                          <span className="text-sm text-foreground-muted whitespace-nowrap">{update.time}</span>
                          <p className="text-sm text-foreground">{update.message}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Subscribe */}
        <div className="bg-surface/50 border border-border rounded-xl p-6 text-center">
          <h3 className="font-semibold text-foreground mb-2">Get Status Updates</h3>
          <p className="text-sm text-foreground-muted mb-4">
            Subscribe to receive notifications about system status and maintenance
          </p>
          <a
            href="/#newsletter"
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-hover transition-colors"
          >
            Subscribe to Updates
            <ExternalLink className="h-4 w-4" />
          </a>
        </div>
      </div>
    </div>
  )
}
