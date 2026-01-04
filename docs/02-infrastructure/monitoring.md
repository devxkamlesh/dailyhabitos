# Monitoring & Logging Setup

**Last Updated:** December 25, 2025  
**Target:** Oracle Cloud VM  
**Stack:** PM2 + Nginx Logs + PostgreSQL Monitoring + Custom Health Checks  

## Overview

Comprehensive monitoring setup for Daily Habit OS on Oracle Cloud, covering application health, database performance, system resources, and alerting.

## Monitoring Architecture

```
┌─────────────────────────────────────────────────────────┐
│                   Monitoring Stack                       │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐    │
│  │   PM2       │  │   Nginx     │  │  PostgreSQL │    │
│  │  Metrics    │  │   Logs      │  │   Stats     │    │
│  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘    │
│         │                │                │            │
│         └────────────────┼────────────────┘            │
│                          │                              │
│                   ┌──────┴──────┐                      │
│                   │   Health    │                      │
│                   │   Checks    │                      │
│                   └──────┬──────┘                      │
│                          │                              │
│                   ┌──────┴──────┐                      │
│                   │   Alerts    │                      │
│                   │  (Discord/  │                      │
│                   │   Email)    │                      │
│                   └─────────────┘                      │
└─────────────────────────────────────────────────────────┘
```

## Application Monitoring

### PM2 Monitoring

**PM2 Dashboard:**
```bash
# Real-time monitoring
pm2 monit

# Process list with metrics
pm2 list

# Detailed process info
pm2 show habitos

# Memory and CPU usage
pm2 status
```

**PM2 Metrics Configuration:**
```javascript
// ecosystem.config.js
module.exports = {
  apps: [{
    name: 'habitos',
    script: 'npm',
    args: 'start',
    instances: 2,
    exec_mode: 'cluster',
    max_memory_restart: '500M',
    
    // Monitoring
    monitoring: true,
    merge_logs: true,
    time: true,
    
    // Log files
    error_file: '/var/log/pm2/habitos-error.log',
    out_file: '/var/log/pm2/habitos-out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    
    // Restart policies
    exp_backoff_restart_delay: 100,
    max_restarts: 10,
    min_uptime: '10s',
    
    // Environment
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    }
  }]
}
```

### Health Check Endpoint

```typescript
// app/api/health/route.ts
import { NextResponse } from 'next/server'
import pool from '@/lib/db/postgres'

export const dynamic = 'force-dynamic'

interface HealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy'
  timestamp: string
  uptime: number
  version: string
  services: {
    database: 'connected' | 'disconnected'
    cache: 'connected' | 'disconnected'
    auth: 'connected' | 'disconnected'
  }
  metrics: {
    memory: {
      used: number
      total: number
      percentage: number
    }
    responseTime: number
  }
}

export async function GET() {
  const startTime = Date.now()
  const health: HealthStatus = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    version: process.env.npm_package_version || '1.0.0',
    services: {
      database: 'disconnected',
      cache: 'disconnected',
      auth: 'disconnected'
    },
    metrics: {
      memory: {
        used: 0,
        total: 0,
        percentage: 0
      },
      responseTime: 0
    }
  }

  try {
    // Check database
    await pool.query('SELECT 1')
    health.services.database = 'connected'
  } catch {
    health.status = 'degraded'
  }

  // Check Supabase Auth
  try {
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/health`,
      { method: 'GET', headers: { 'apikey': process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY! } }
    )
    if (response.ok) health.services.auth = 'connected'
  } catch {
    health.status = 'degraded'
  }

  // Memory metrics
  const memUsage = process.memoryUsage()
  health.metrics.memory = {
    used: Math.round(memUsage.heapUsed / 1024 / 1024),
    total: Math.round(memUsage.heapTotal / 1024 / 1024),
    percentage: Math.round((memUsage.heapUsed / memUsage.heapTotal) * 100)
  }

  // Response time
  health.metrics.responseTime = Date.now() - startTime

  // Determine overall status
  const connectedServices = Object.values(health.services).filter(s => s === 'connected').length
  if (connectedServices === 0) health.status = 'unhealthy'
  else if (connectedServices < 3) health.status = 'degraded'

  const statusCode = health.status === 'unhealthy' ? 503 : 200
  return NextResponse.json(health, { status: statusCode })
}
```

### Detailed Metrics Endpoint

```typescript
// app/api/metrics/route.ts
import { NextResponse } from 'next/server'
import { validateAdminAuth } from '@/lib/middleware/auth'
import pool from '@/lib/db/postgres'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  // Admin only
  const authResult = await validateAdminAuth(request)
  if (!authResult.success) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
  }

  const metrics = {
    timestamp: new Date().toISOString(),
    application: {
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      cpu: process.cpuUsage(),
      nodeVersion: process.version
    },
    database: {
      poolSize: 0,
      activeConnections: 0,
      idleConnections: 0,
      waitingClients: 0
    },
    business: {
      totalUsers: 0,
      activeToday: 0,
      habitsCompleted: 0,
      revenue: 0
    }
  }

  try {
    // Database pool stats
    metrics.database = {
      poolSize: pool.totalCount,
      activeConnections: pool.totalCount - pool.idleCount,
      idleConnections: pool.idleCount,
      waitingClients: pool.waitingCount
    }

    // Business metrics
    const today = new Date().toISOString().split('T')[0]
    
    const [usersResult, activeResult, completionsResult] = await Promise.all([
      pool.query('SELECT COUNT(*) FROM profiles'),
      pool.query('SELECT COUNT(DISTINCT user_id) FROM habit_logs WHERE date = $1', [today]),
      pool.query('SELECT COUNT(*) FROM habit_logs WHERE date = $1 AND completed = true', [today])
    ])

    metrics.business = {
      totalUsers: parseInt(usersResult.rows[0].count),
      activeToday: parseInt(activeResult.rows[0].count),
      habitsCompleted: parseInt(completionsResult.rows[0].count),
      revenue: 0 // Add revenue query if needed
    }
  } catch (error) {
    console.error('Metrics error:', error)
  }

  return NextResponse.json(metrics)
}
```

## Log Management

### Application Logging

```typescript
// lib/middleware/logging.ts
export const logger = {
  info: (message: string, meta?: object) => {
    console.log(JSON.stringify({
      level: 'info',
      timestamp: new Date().toISOString(),
      message,
      ...meta
    }))
  },
  
  error: (message: string, error?: Error | unknown, meta?: object) => {
    console.error(JSON.stringify({
      level: 'error',
      timestamp: new Date().toISOString(),
      message,
      error: error instanceof Error ? {
        name: error.name,
        message: error.message,
        stack: error.stack
      } : error,
      ...meta
    }))
  },
  
  warn: (message: string, meta?: object) => {
    console.warn(JSON.stringify({
      level: 'warn',
      timestamp: new Date().toISOString(),
      message,
      ...meta
    }))
  },
  
  request: (req: Request, requestId: string) => {
    const url = new URL(req.url)
    console.log(JSON.stringify({
      level: 'info',
      timestamp: new Date().toISOString(),
      type: 'request',
      requestId,
      method: req.method,
      path: url.pathname,
      query: url.search
    }))
  }
}

export function generateRequestId(): string {
  return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}
```

### Log Rotation

```bash
# /etc/logrotate.d/habitos
/var/log/pm2/*.log {
    daily
    rotate 7
    compress
    delaycompress
    missingok
    notifempty
    create 0640 ubuntu ubuntu
    postrotate
        pm2 reloadLogs
    endscript
}

/var/log/nginx/*.log {
    daily
    rotate 14
    compress
    delaycompress
    missingok
    notifempty
    create 0640 www-data adm
    postrotate
        [ -f /var/run/nginx.pid ] && kill -USR1 `cat /var/run/nginx.pid`
    endscript
}
```

### Centralized Log Viewing

```bash
# View all application logs
pm2 logs habitos --lines 100

# View error logs only
pm2 logs habitos --err --lines 50

# Follow logs in real-time
pm2 logs habitos --raw

# View nginx access logs
sudo tail -f /var/log/nginx/access.log

# View nginx error logs
sudo tail -f /var/log/nginx/error.log

# View PostgreSQL logs
sudo tail -f /var/log/postgresql/postgresql-14-main.log
```

## Database Monitoring

### PostgreSQL Statistics

```sql
-- Active connections
SELECT count(*) FROM pg_stat_activity WHERE state = 'active';

-- Connection by state
SELECT state, count(*) 
FROM pg_stat_activity 
GROUP BY state;

-- Slow queries (> 1 second)
SELECT pid, now() - pg_stat_activity.query_start AS duration, query, state
FROM pg_stat_activity
WHERE (now() - pg_stat_activity.query_start) > interval '1 second'
AND state != 'idle';

-- Table sizes
SELECT 
    relname AS table_name,
    pg_size_pretty(pg_total_relation_size(relid)) AS total_size
FROM pg_catalog.pg_statio_user_tables
ORDER BY pg_total_relation_size(relid) DESC
LIMIT 10;

-- Index usage
SELECT 
    schemaname,
    relname,
    indexrelname,
    idx_scan,
    idx_tup_read,
    idx_tup_fetch
FROM pg_stat_user_indexes
ORDER BY idx_scan DESC
LIMIT 10;

-- Cache hit ratio
SELECT 
    sum(heap_blks_read) as heap_read,
    sum(heap_blks_hit)  as heap_hit,
    sum(heap_blks_hit) / (sum(heap_blks_hit) + sum(heap_blks_read)) as ratio
FROM pg_statio_user_tables;
```

### Database Monitoring Script

```bash
#!/bin/bash
# /home/ubuntu/db_monitor.sh

echo "=== PostgreSQL Health Check ==="
echo "Timestamp: $(date)"
echo ""

# Connection count
echo "Active Connections:"
sudo -u postgres psql -c "SELECT count(*) FROM pg_stat_activity WHERE state = 'active';"

# Database size
echo "Database Size:"
sudo -u postgres psql -c "SELECT pg_size_pretty(pg_database_size('habitos'));"

# Slow queries
echo "Slow Queries (> 1s):"
sudo -u postgres psql -c "SELECT count(*) FROM pg_stat_activity WHERE (now() - query_start) > interval '1 second' AND state != 'idle';"

# Cache hit ratio
echo "Cache Hit Ratio:"
sudo -u postgres psql -c "SELECT round(sum(heap_blks_hit) / (sum(heap_blks_hit) + sum(heap_blks_read)) * 100, 2) as cache_hit_ratio FROM pg_statio_user_tables;"
```

## System Monitoring

### System Health Script

```bash
#!/bin/bash
# /home/ubuntu/system_monitor.sh

echo "=== System Health Check ==="
echo "Timestamp: $(date)"
echo ""

# CPU Usage
echo "CPU Usage:"
top -bn1 | grep "Cpu(s)" | awk '{print "  User: " $2 "%, System: " $4 "%, Idle: " $8 "%"}'

# Memory Usage
echo "Memory Usage:"
free -h | awk '/^Mem:/ {print "  Used: " $3 " / " $2 " (" int($3/$2*100) "%)"}'

# Disk Usage
echo "Disk Usage:"
df -h / | awk 'NR==2 {print "  Used: " $3 " / " $2 " (" $5 ")"}'

# Load Average
echo "Load Average:"
uptime | awk -F'load average:' '{print "  " $2}'

# PM2 Status
echo "PM2 Processes:"
pm2 jlist | jq -r '.[] | "  \(.name): \(.pm2_env.status) (CPU: \(.monit.cpu)%, MEM: \(.monit.memory / 1024 / 1024 | floor)MB)"'

# Nginx Status
echo "Nginx Status:"
systemctl is-active nginx | awk '{print "  " $0}'

# PostgreSQL Status
echo "PostgreSQL Status:"
systemctl is-active postgresql | awk '{print "  " $0}'
```

### Cron Jobs for Monitoring

```bash
# Add to crontab
crontab -e

# System health check every 5 minutes
*/5 * * * * /home/ubuntu/system_monitor.sh >> /var/log/system_health.log 2>&1

# Database health check every 15 minutes
*/15 * * * * /home/ubuntu/db_monitor.sh >> /var/log/db_health.log 2>&1

# Log rotation check daily
0 0 * * * /usr/sbin/logrotate /etc/logrotate.conf
```

## Alerting

### Discord Webhook Alerts

```bash
#!/bin/bash
# /home/ubuntu/alert.sh

DISCORD_WEBHOOK="https://discord.com/api/webhooks/YOUR_WEBHOOK_URL"

send_alert() {
    local level=$1
    local message=$2
    local color=0
    
    case $level in
        "critical") color=15158332 ;;  # Red
        "warning") color=16776960 ;;   # Yellow
        "info") color=3447003 ;;       # Blue
    esac
    
    curl -H "Content-Type: application/json" \
         -d "{\"embeds\": [{\"title\": \"Habitos Alert\", \"description\": \"$message\", \"color\": $color, \"timestamp\": \"$(date -u +%Y-%m-%dT%H:%M:%SZ)\"}]}" \
         $DISCORD_WEBHOOK
}

# Check application health
health_response=$(curl -s http://localhost:3000/api/health)
health_status=$(echo $health_response | jq -r '.status')

if [ "$health_status" = "unhealthy" ]; then
    send_alert "critical" "Application is UNHEALTHY! Services may be down."
elif [ "$health_status" = "degraded" ]; then
    send_alert "warning" "Application is DEGRADED. Some services may be affected."
fi

# Check disk space
disk_usage=$(df / | awk 'NR==2 {print $5}' | sed 's/%//')
if [ $disk_usage -gt 90 ]; then
    send_alert "critical" "Disk usage is at ${disk_usage}%! Immediate action required."
elif [ $disk_usage -gt 80 ]; then
    send_alert "warning" "Disk usage is at ${disk_usage}%. Consider cleanup."
fi

# Check memory
mem_usage=$(free | awk '/^Mem:/ {printf "%.0f", $3/$2*100}')
if [ $mem_usage -gt 90 ]; then
    send_alert "critical" "Memory usage is at ${mem_usage}%!"
elif [ $mem_usage -gt 80 ]; then
    send_alert "warning" "Memory usage is at ${mem_usage}%."
fi
```

### Alert Cron Job

```bash
# Run alert check every 5 minutes
*/5 * * * * /home/ubuntu/alert.sh >> /var/log/alerts.log 2>&1
```

## Uptime Monitoring

### External Uptime Check

Use free services like:
- UptimeRobot (uptimerobot.com)
- Freshping (freshping.io)
- StatusCake (statuscake.com)

**Configuration:**
- Monitor URL: `https://your-domain.com/api/health`
- Check interval: 5 minutes
- Alert on: HTTP status != 200
- Timeout: 30 seconds

### Internal Health Check Script

```bash
#!/bin/bash
# /home/ubuntu/uptime_check.sh

HEALTH_URL="http://localhost:3000/api/health"
LOG_FILE="/var/log/uptime.log"

response=$(curl -s -o /dev/null -w "%{http_code}" $HEALTH_URL)
timestamp=$(date '+%Y-%m-%d %H:%M:%S')

if [ "$response" = "200" ]; then
    echo "$timestamp - OK (HTTP $response)" >> $LOG_FILE
else
    echo "$timestamp - FAIL (HTTP $response)" >> $LOG_FILE
    # Trigger alert
    /home/ubuntu/alert.sh
fi
```

## Performance Metrics

### Key Metrics to Track

| Metric | Target | Alert Threshold |
|--------|--------|-----------------|
| Response Time (p95) | < 500ms | > 1000ms |
| Error Rate | < 1% | > 5% |
| CPU Usage | < 70% | > 90% |
| Memory Usage | < 80% | > 90% |
| Disk Usage | < 80% | > 90% |
| DB Connections | < 80 | > 90 |
| Cache Hit Ratio | > 95% | < 90% |

### Response Time Tracking

```typescript
// middleware.ts - Add response time header
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
  const start = Date.now()
  const response = NextResponse.next()
  
  response.headers.set('X-Response-Time', `${Date.now() - start}ms`)
  
  return response
}
```

## Dashboard Summary

### Quick Status Commands

```bash
# All-in-one status check
alias habitos-status='echo "=== PM2 ===" && pm2 status && echo "\n=== Nginx ===" && systemctl status nginx --no-pager && echo "\n=== PostgreSQL ===" && systemctl status postgresql --no-pager && echo "\n=== Health ===" && curl -s localhost:3000/api/health | jq'

# Quick logs
alias habitos-logs='pm2 logs habitos --lines 50'

# Quick restart
alias habitos-restart='pm2 restart habitos && sudo systemctl reload nginx'
```

## Related Documentation

- [[oracle-cloud]] - Oracle Cloud deployment
- [[docker-compose]] - Container configuration
- [[../06-launch/checklist]] - Launch checklist
- [[../05-security/checklist]] - Security requirements