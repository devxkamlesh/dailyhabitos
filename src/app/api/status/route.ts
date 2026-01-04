import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'
export const revalidate = 0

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

// Health check endpoints for each service
async function checkWebApp(): Promise<{ status: ServiceStatus; responseTime: number }> {
  const start = Date.now()
  try {
    const res = await fetch(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000', {
      method: 'HEAD',
      signal: AbortSignal.timeout(5000),
    })
    const responseTime = Date.now() - start
    return {
      status: res.ok ? 'operational' : 'degraded',
      responseTime,
    }
  } catch {
    return { status: 'outage', responseTime: Date.now() - start }
  }
}

async function checkAPI(): Promise<{ status: ServiceStatus; responseTime: number }> {
  const start = Date.now()
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/health`, {
      signal: AbortSignal.timeout(5000),
    })
    const responseTime = Date.now() - start
    return {
      status: res.ok ? 'operational' : 'degraded',
      responseTime,
    }
  } catch {
    return { status: 'outage', responseTime: Date.now() - start }
  }
}

async function checkDatabase(): Promise<{ status: ServiceStatus; responseTime: number }> {
  const start = Date.now()
  try {
    const supabase = createServiceClient()
    const { error } = await supabase.from('user').select('id').limit(1)
    const responseTime = Date.now() - start
    return {
      status: error ? 'degraded' : 'operational',
      responseTime,
    }
  } catch {
    return { status: 'outage', responseTime: Date.now() - start }
  }
}

async function checkAuth(): Promise<{ status: ServiceStatus; responseTime: number }> {
  const start = Date.now()
  try {
    const supabase = createServiceClient()
    // Just check if auth service responds
    const { error } = await supabase.auth.getSession()
    const responseTime = Date.now() - start
    // getSession returns null session for unauthenticated, which is fine
    return {
      status: error ? 'degraded' : 'operational',
      responseTime,
    }
  } catch {
    return { status: 'outage', responseTime: Date.now() - start }
  }
}

// Map service names to health check functions
const healthChecks: Record<string, () => Promise<{ status: ServiceStatus; responseTime: number }>> = {
  'Web Application': checkWebApp,
  'API': checkAPI,
  'Database': checkDatabase,
  'Authentication': checkAuth,
  // Services without direct health checks default to operational
}

// Run all health checks in parallel
async function runAllHealthChecks(): Promise<Record<string, { status: ServiceStatus; responseTime: number }>> {
  const results: Record<string, { status: ServiceStatus; responseTime: number }> = {}
  
  const checks = await Promise.all([
    checkWebApp().then(r => ({ name: 'Web Application', ...r })),
    checkAPI().then(r => ({ name: 'API', ...r })),
    checkDatabase().then(r => ({ name: 'Database', ...r })),
    checkAuth().then(r => ({ name: 'Authentication', ...r })),
  ])
  
  for (const check of checks) {
    results[check.name] = { status: check.status, responseTime: check.responseTime }
  }
  
  return results
}

export async function GET() {
  try {
    // Always run health checks first for real response times
    const liveChecksByName = await runAllHealthChecks()
    
    const supabase = createServiceClient()
    
    // Get all services
    const { data: services, error: servicesError } = await supabase
      .from('status_service')
      .select('*')
      .eq('is_active', true)
      .order('display_order')
    
    if (servicesError) {
      console.error('Failed to fetch services:', servicesError)
      // Return fallback data with real health checks
      return NextResponse.json({
        success: true,
        data: getFallbackDataWithChecks(liveChecksByName),
        fallback: true,
      })
    }

    // Get recent status checks (last 90 days)
    const ninetyDaysAgo = new Date()
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90)
    
    const { data: statusChecks } = await supabase
      .from('status_check')
      .select('*')
      .gte('checked_at', ninetyDaysAgo.toISOString())
      .order('checked_at', { ascending: false })

    // Get active incidents
    const { data: incidents } = await supabase
      .from('status_incident')
      .select(`
        *,
        updates:status_incident_update(*, created_at),
        affected_services:status_incident_service(service_id)
      `)
      .order('created_at', { ascending: false })
      .limit(10)

    // Get scheduled maintenance
    const { data: maintenance } = await supabase
      .from('status_maintenance')
      .select(`
        *,
        affected_services:status_maintenance_service(service_id)
      `)
      .gte('scheduled_end', new Date().toISOString())
      .order('scheduled_start')

    // Perform live health checks for key services (use pre-fetched results)
    const liveChecks: Record<string, { status: ServiceStatus; responseTime: number }> = {}
    
    for (const service of services || []) {
      if (liveChecksByName[service.name]) {
        liveChecks[service.id] = liveChecksByName[service.name]
      }
    }

    // Build service health data
    const serviceHealth: ServiceHealth[] = (services || []).map(service => {
      const serviceChecks = (statusChecks || []).filter(c => c.service_id === service.id)
      const liveCheck = liveChecks[service.id]
      
      // Calculate uptime from history
      const operationalChecks = serviceChecks.filter(c => c.status === 'operational').length
      const uptime = serviceChecks.length > 0 
        ? (operationalChecks / serviceChecks.length) * 100 
        : 99.9

      // Build 90-day history (group by day)
      const uptimeHistory = buildUptimeHistory(serviceChecks)

      // Current status: use live check if available, otherwise latest from DB
      let currentStatus: ServiceStatus = 'operational'
      if (liveCheck) {
        currentStatus = liveCheck.status
      } else if (serviceChecks.length > 0) {
        currentStatus = serviceChecks[0].status as ServiceStatus
      }

      // Check if service is under maintenance
      const isUnderMaintenance = (maintenance || []).some(m => 
        m.status === 'in_progress' && 
        m.affected_services?.some((s: { service_id: string }) => s.service_id === service.id)
      )
      if (isUnderMaintenance) {
        currentStatus = 'maintenance'
      }

      return {
        id: service.id,
        name: service.name,
        description: service.description,
        icon: service.icon,
        status: currentStatus,
        responseTime: liveCheck?.responseTime || null,
        uptime: Math.round(uptime * 100) / 100,
        uptimeHistory,
      }
    })

    // Calculate overall stats from live checks
    const responseTimes = Object.values(liveChecks)
      .map(c => c.responseTime)
      .filter((rt): rt is number => rt !== null && rt > 0)
    
    const avgResponseTime = responseTimes.length > 0
      ? responseTimes.reduce((sum, rt) => sum + rt, 0) / responseTimes.length
      : 0

    const overallUptime = serviceHealth.length > 0
      ? serviceHealth.reduce((sum, s) => sum + s.uptime, 0) / serviceHealth.length
      : 99.9

    const activeIncidents = (incidents || []).filter(i => i.status !== 'resolved')

    return NextResponse.json({
      success: true,
      data: {
        services: serviceHealth,
        incidents: (incidents || []).map(i => ({
          id: i.id,
          title: i.title,
          status: i.status,
          severity: i.severity,
          createdAt: i.created_at,
          resolvedAt: i.resolved_at,
          affectedServices: i.affected_services?.map((s: { service_id: string }) => s.service_id) || [],
          updates: (i.updates || [])
            .sort((a: { created_at: string }, b: { created_at: string }) => 
              new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
            )
            .map((u: { id: string; message: string; status: string; created_at: string }) => ({
              id: u.id,
              message: u.message,
              status: u.status,
              time: u.created_at,
            })),
        })),
        maintenance: (maintenance || []).map(m => ({
          id: m.id,
          title: m.title,
          description: m.description,
          scheduledStart: m.scheduled_start,
          scheduledEnd: m.scheduled_end,
          status: m.status,
          affectedServices: m.affected_services?.map((s: { service_id: string }) => s.service_id) || [],
        })),
        stats: {
          overallUptime: Math.round(overallUptime * 100) / 100,
          avgResponseTime: Math.round(avgResponseTime),
          servicesCount: serviceHealth.length,
          activeIncidents: activeIncidents.length,
        },
        lastUpdated: new Date().toISOString(),
      },
    })
  } catch (error) {
    console.error('Status API error:', error)
    // Try to at least run health checks for fallback
    try {
      const liveChecksByName = await runAllHealthChecks()
      return NextResponse.json({
        success: true,
        data: getFallbackDataWithChecks(liveChecksByName),
        fallback: true,
      })
    } catch {
      return NextResponse.json({
        success: true,
        data: getFallbackDataWithChecks({}),
        fallback: true,
      })
    }
  }
}

function buildUptimeHistory(checks: { checked_at: string; status: string }[]): { date: string; status: ServiceStatus }[] {
  const history: { date: string; status: ServiceStatus }[] = []
  const today = new Date()
  
  for (let i = 89; i >= 0; i--) {
    const date = new Date(today)
    date.setDate(date.getDate() - i)
    const dateStr = date.toISOString().split('T')[0]
    
    // Find checks for this day
    const dayChecks = checks.filter(c => c.checked_at.startsWith(dateStr))
    
    let status: ServiceStatus = 'operational'
    if (dayChecks.length === 0) {
      status = 'operational' // Assume operational if no data
    } else if (dayChecks.some(c => c.status === 'outage')) {
      status = 'outage'
    } else if (dayChecks.some(c => c.status === 'degraded')) {
      status = 'degraded'
    } else if (dayChecks.some(c => c.status === 'maintenance')) {
      status = 'maintenance'
    }
    
    history.push({ date: dateStr, status })
  }
  
  return history
}

function getFallbackDataWithChecks(liveChecks: Record<string, { status: ServiceStatus; responseTime: number }>) {
  const defaultServices = [
    { name: 'Web Application', description: 'Main web app and dashboard', icon: 'globe' },
    { name: 'API', description: 'REST API and backend services', icon: 'zap' },
    { name: 'Database', description: 'PostgreSQL database', icon: 'database' },
    { name: 'Authentication', description: 'Login and signup services', icon: 'shield' },
    { name: 'Push Notifications', description: 'Web push notifications', icon: 'bell' },
    { name: 'Email Service', description: 'Transactional emails', icon: 'mail' },
    { name: 'Calendar Sync', description: 'Google Calendar integration', icon: 'calendar' },
    { name: 'Real-time Updates', description: 'WebSocket connections', icon: 'activity' },
  ]

  const history = Array(90).fill(null).map((_, i) => {
    const date = new Date()
    date.setDate(date.getDate() - (89 - i))
    return { date: date.toISOString().split('T')[0], status: 'operational' as ServiceStatus }
  })

  const services = defaultServices.map((s, i) => {
    const check = liveChecks[s.name]
    return {
      id: `fallback-${i}`,
      ...s,
      status: check?.status || 'operational' as ServiceStatus,
      responseTime: check?.responseTime || null,
      uptime: 99.9,
      uptimeHistory: history,
    }
  })

  // Calculate real average response time from health checks
  const responseTimes = Object.values(liveChecks)
    .map(c => c.responseTime)
    .filter((rt): rt is number => rt !== null && rt > 0)
  
  const avgResponseTime = responseTimes.length > 0
    ? Math.round(responseTimes.reduce((sum, rt) => sum + rt, 0) / responseTimes.length)
    : 0

  return {
    services,
    incidents: [],
    maintenance: [],
    stats: {
      overallUptime: 99.9,
      avgResponseTime,
      servicesCount: defaultServices.length,
      activeIncidents: 0,
    },
    lastUpdated: new Date().toISOString(),
  }
}
