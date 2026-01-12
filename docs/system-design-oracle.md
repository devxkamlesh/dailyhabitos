# System Design: Daily Habit OS on Oracle Cloud

**Complete System Architecture & Data Flow**

> Comprehensive system design for deploying Daily Habit OS on Oracle Cloud Infrastructure with detailed component interactions, data flows, and scalability patterns.

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [System Components](#system-components)
3. [Data Flow Diagrams](#data-flow-diagrams)
4. [Network Architecture](#network-architecture)
5. [Security Architecture](#security-architecture)
6. [Scalability Patterns](#scalability-patterns)
7. [Monitoring & Observability](#monitoring--observability)
8. [Disaster Recovery](#disaster-recovery)

---

## Architecture Overview

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         USERS (Global)                          │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                    CLOUDFLARE (CDN + WAF)                       │
│  • DDoS Protection  • SSL/TLS  • Edge Caching  • Rate Limiting  │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│              ORACLE CLOUD INFRASTRUCTURE (OCI)                  │
│                                                                 │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │              Load Balancer (Always Free)                  │  │
│  │         • Health Checks  • SSL Termination                │  │
│  └─────────────────────┬─────────────────────────────────────┘  │
│                        │                                        │
│         ┌──────────────┼──────────────┐                         │
│         ▼              ▼              ▼                         │
│  ┌──────────┐   ┌──────────┐   ┌──────────┐                     │
│  │  App VM  │   │  App VM  │   │  App VM  │                     │
│  │  (ARM)   │   │  (ARM)   │   │  (ARM)   │                     │
│  │ 2 OCPU   │   │ 1 OCPU   │   │ 1 OCPU   │                     │
│  │ 12 GB    │   │  6 GB    │   │  6 GB    │                   │
│  └────┬─────┘   └────┬─────┘   └────┬─────┘                   │
│       │              │              │                           │
│       └──────────────┼──────────────┘                           │
│                      │                                           │
│  ┌───────────────────┴────────────────────────────────────────┐│
│  │              Block Storage (200 GB Free)                   ││
│  │  • Application Files  • Logs  • Backups                    ││
│  └────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                    SUPABASE (Database Layer)                    │
│  • PostgreSQL  • Auth  • Storage  • Realtime  • Edge Functions │
└─────────────────────────────────────────────────────────────────┘
```

### Technology Stack


| Layer | Technology | Purpose |
|-------|------------|---------|
| **Frontend** | Next.js 15 (React 19) | Server-side rendering, routing |
| **Backend** | Next.js API Routes | RESTful APIs, serverless functions |
| **Runtime** | Node.js 20 LTS | JavaScript runtime |
| **Process Manager** | PM2 | Process management, clustering |
| **Web Server** | Nginx | Reverse proxy, SSL, caching |
| **Database** | Supabase (PostgreSQL) | Primary data store |
| **Auth** | Supabase Auth | Authentication & authorization |
| **Storage** | Supabase Storage | File uploads, avatars |
| **Cache** | Redis (optional) | Session cache, rate limiting |
| **CDN** | Cloudflare | Static assets, edge caching |
| **Monitoring** | Grafana + Prometheus | Metrics, alerts, dashboards |

---

## System Components

### 1. Application Layer

#### Next.js Application
```
┌─────────────────────────────────────────────────────────┐
│                   Next.js Application                   │
│                                                         │
│  ┌─────────────────────────────────────────────────┐   │
│  │              Server Components                  │   │
│  │  • Dashboard  • Habits  • Focus  • Journal     │   │
│  │  • Analytics  • Shop  • Social  • Settings     │   │
│  └─────────────────────────────────────────────────┘   │
│                                                         │
│  ┌─────────────────────────────────────────────────┐   │
│  │              Client Components                  │   │
│  │  • Interactive UI  • Real-time updates         │   │
│  │  • Animations  • Form handling                  │   │
│  └─────────────────────────────────────────────────┘   │
│                                                         │
│  ┌─────────────────────────────────────────────────┐   │
│  │                 API Routes                      │   │
│  │  /api/habits/*     - Habit management          │   │
│  │  /api/focus/*      - Focus timer               │   │
│  │  /api/journal/*    - Journal entries           │   │
│  │  /api/analytics/*  - Analytics data            │   │
│  │  /api/shop/*       - Shop & purchases          │   │
│  │  /api/social/*     - Social features           │   │
│  │  /api/cron/*       - Scheduled jobs            │   │
│  │  /api/webhooks/*   - External integrations     │   │
│  └─────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
```

#### PM2 Process Management
```javascript
// ecosystem.config.js
module.exports = {
  apps: [{
    name: 'habitos',
    script: 'npm',
    args: 'start',
    instances: 4,  // Match OCPU count
    exec_mode: 'cluster',
    max_memory_restart: '2G',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    }
  }]
}
```

### 2. Web Server Layer (Nginx)

```nginx
# High-level Nginx configuration
upstream habitos_app {
    least_conn;  # Load balancing algorithm
    server 127.0.0.1:3000;
    server 127.0.0.1:3001;
    server 127.0.0.1:3002;
    server 127.0.0.1:3003;
    keepalive 64;
}

server {
    listen 443 ssl http2;
    server_name dailyhabitos.online;
    
    # SSL Configuration
    ssl_certificate /etc/letsencrypt/live/dailyhabitos.online/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/dailyhabitos.online/privkey.pem;
    
    # Caching
    location /_next/static {
        proxy_pass http://habitos_app;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
    
    # API Routes
    location /api {
        proxy_pass http://habitos_app;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
    }
    
    # Main Application
    location / {
        proxy_pass http://habitos_app;
    }
}
```

### 3. Database Layer (Supabase)

```
┌─────────────────────────────────────────────────────────┐
│                  Supabase PostgreSQL                    │
│                                                         │
│  ┌─────────────────────────────────────────────────┐   │
│  │              Core Tables                        │   │
│  │  • users                                        │   │
│  │  • profiles                                     │   │
│  │  • habits                                       │   │
│  │  • habit_completions                           │   │
│  │  • focus_sessions                              │   │
│  │  • journal_entries                             │   │
│  │  • gamification (levels, achievements, etc)    │   │
│  │  • shop (items, purchases, inventory)          │   │
│  │  • social (friends, leaderboards)              │   │
│  └─────────────────────────────────────────────────┘   │
│                                                         │
│  ┌─────────────────────────────────────────────────┐   │
│  │           Row Level Security (RLS)              │   │
│  │  • User isolation                               │   │
│  │  • Role-based access                            │   │
│  │  • Data privacy                                 │   │
│  └─────────────────────────────────────────────────┘   │
│                                                         │
│  ┌─────────────────────────────────────────────────┐   │
│  │              Realtime Features                  │   │
│  │  • Live leaderboard updates                     │   │
│  │  • Friend activity notifications                │   │
│  │  • Achievement unlocks                          │   │
│  └─────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
```

---

## Data Flow Diagrams

### 1. User Authentication Flow

```
┌──────┐                                                    ┌──────────┐
│ User │                                                    │ Supabase │
└──┬───┘                                                    └────┬─────┘
   │                                                             │
   │ 1. Visit /login                                            │
   ├──────────────────────────────────────────────────────────►│
   │                                                             │
   │ 2. Enter credentials                                       │
   ├──────────────────────────────────────────────────────────►│
   │                                                             │
   │                                    3. Validate credentials │
   │                                    4. Generate JWT token   │
   │◄────────────────────────────────────────────────────────────┤
   │                                                             │
   │ 5. Store token in httpOnly cookie                          │
   │                                                             │
   │ 6. Redirect to /dashboard                                  │
   │                                                             │
   │ 7. Request dashboard (with cookie)                         │
   ├──────────────────────────────────────────────────────────►│
   │                                                             │
   │                                    8. Verify JWT           │
   │                                    9. Fetch user data      │
   │◄────────────────────────────────────────────────────────────┤
   │                                                             │
   │ 10. Render dashboard                                       │
   │                                                             │
```

### 2. Habit Completion Flow

```
┌──────┐    ┌─────────┐    ┌──────────┐    ┌──────────┐
│ User │    │ Next.js │    │ Supabase │    │ Gamif.   │
└──┬───┘    └────┬────┘    └────┬─────┘    └────┬─────┘
   │             │              │               │
   │ 1. Click   │              │               │
   │  "Complete"│              │               │
   ├────────────►│              │               │
   │             │              │               │
   │             │ 2. POST      │               │
   │             │ /api/habits/ │               │
   │             │ complete     │               │
   │             ├─────────────►│               │
   │             │              │               │
   │             │              │ 3. Insert    │
   │             │              │ completion   │
   │             │              │ record       │
   │             │              │               │
   │             │              │ 4. Update    │
   │             │              │ streak       │
   │             │              │               │
   │             │              │ 5. Calculate │
   │             │              │ XP & coins   │
   │             │              ├──────────────►│
   │             │              │               │
   │             │              │ 6. Check     │
   │             │              │ achievements │
   │             │              │◄──────────────┤
   │             │              │               │
   │             │ 7. Return    │               │
   │             │ updated data │               │
   │             │◄─────────────┤               │
   │             │              │               │
   │ 8. Update  │              │               │
   │ UI with    │              │               │
   │ animation  │              │               │
   │◄────────────┤              │               │
   │             │              │               │
```

### 3. Analytics Data Flow

```
┌──────┐    ┌─────────┐    ┌──────────┐    ┌─────────┐
│ User │    │ Next.js │    │ Supabase │    │ Cache   │
└──┬───┘    └────┬────┘    └────┬─────┘    └────┬────┘
   │             │              │               │
   │ 1. Visit   │              │               │
   │ /analytics │              │               │
   ├────────────►│              │               │
   │             │              │               │
   │             │ 2. Check     │               │
   │             │ cache        │               │
   │             ├──────────────┼──────────────►│
   │             │              │               │
   │             │              │ 3. Cache miss │
   │             │◄─────────────┼───────────────┤
   │             │              │               │
   │             │ 4. Query     │               │
   │             │ aggregated   │               │
   │             │ data         │               │
   │             ├─────────────►│               │
   │             │              │               │
   │             │              │ 5. Complex   │
   │             │              │ aggregation  │
   │             │              │ (GROUP BY,   │
   │             │              │ window fns)  │
   │             │              │               │
   │             │ 6. Return    │               │
   │             │ analytics    │               │
   │             │◄─────────────┤               │
   │             │              │               │
   │             │ 7. Cache     │               │
   │             │ result       │               │
   │             │ (5 min TTL)  │               │
   │             ├──────────────┼──────────────►│
   │             │              │               │
   │ 8. Render  │              │               │
   │ charts     │              │               │
   │◄────────────┤              │               │
   │             │              │               │
```

### 4. Cron Job Flow (Daily Reset)

```
┌──────────┐    ┌─────────┐    ┌──────────┐    ┌──────────┐
│ Cron     │    │ Next.js │    │ Supabase │    │ Notif.   │
│ Service  │    │ API     │    │          │    │ Service  │
└────┬─────┘    └────┬────┘    └────┬─────┘    └────┬─────┘
     │               │              │               │
     │ 1. Trigger   │              │               │
     │ at 00:00 UTC │              │               │
     ├──────────────►│              │               │
     │               │              │               │
     │               │ 2. Verify    │               │
     │               │ CRON_SECRET  │               │
     │               │              │               │
     │               │ 3. Query     │               │
     │               │ users with   │               │
     │               │ incomplete   │               │
     │               │ habits       │               │
     │               ├─────────────►│               │
     │               │              │               │
     │               │ 4. Return    │               │
     │               │ user list    │               │
     │               │◄─────────────┤               │
     │               │              │               │
     │               │ 5. Check     │               │
     │               │ streak       │               │
     │               │ freeze       │               │
     │               │ inventory    │               │
     │               ├─────────────►│               │
     │               │              │               │
     │               │ 6. Update    │               │
     │               │ streaks      │               │
     │               │ (break or    │               │
     │               │ use freeze)  │               │
     │               ├─────────────►│               │
     │               │              │               │
     │               │ 7. Send      │               │
     │               │ notifications│               │
     │               ├──────────────┼──────────────►│
     │               │              │               │
     │ 8. Return    │              │               │
     │ success      │              │               │
     │◄──────────────┤              │               │
     │               │              │               │
```

---

## Network Architecture

### VCN (Virtual Cloud Network) Design

```
┌─────────────────────────────────────────────────────────────────┐
│                    Oracle Cloud VCN (10.0.0.0/16)              │
│                                                                 │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │          Public Subnet (10.0.1.0/24)                      │ │
│  │                                                           │ │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐   │ │
│  │  │ Load Balancer│  │   Bastion    │  │   NAT GW     │   │ │
│  │  │ 10.0.1.10    │  │   10.0.1.20  │  │  10.0.1.30   │   │ │
│  │  └──────────────┘  └──────────────┘  └──────────────┘   │ │
│  │                                                           │ │
│  └───────────────────────────────────────────────────────────┘ │
│                                                                 │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │         Private Subnet (10.0.2.0/24)                      │ │
│  │                                                           │ │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐   │ │
│  │  │   App VM 1   │  │   App VM 2   │  │   App VM 3   │   │ │
│  │  │  10.0.2.10   │  │  10.0.2.11   │  │  10.0.2.12   │   │ │
│  │  │  (Primary)   │  │  (Replica)   │  │  (Replica)   │   │ │
│  │  └──────────────┘  └──────────────┘  └──────────────┘   │ │
│  │                                                           │ │
│  └───────────────────────────────────────────────────────────┘ │
│                                                                 │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │         Storage Subnet (10.0.3.0/24)                      │ │
│  │                                                           │ │
│  │  ┌──────────────┐  ┌──────────────┐                      │ │
│  │  │ Block Volume │  │ Object Store │                      │ │
│  │  │   (200 GB)   │  │   (10 GB)    │                      │ │
│  │  └──────────────┘  └──────────────┘                      │ │
│  │                                                           │ │
│  └───────────────────────────────────────────────────────────┘ │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
                         │
                         ▼
              ┌──────────────────────┐
              │  Internet Gateway    │
              └──────────────────────┘
```

### Security Groups & Rules


| Security List | Direction | Source/Dest | Protocol | Port | Purpose |
|---------------|-----------|-------------|----------|------|---------|
| **Public-SL** | Ingress | 0.0.0.0/0 | TCP | 80 | HTTP |
| **Public-SL** | Ingress | 0.0.0.0/0 | TCP | 443 | HTTPS |
| **Public-SL** | Ingress | YOUR_IP/32 | TCP | 22 | SSH (Admin) |
| **Private-SL** | Ingress | 10.0.1.0/24 | TCP | 3000-3003 | App Ports |
| **Private-SL** | Ingress | 10.0.2.0/24 | TCP | All | Inter-VM |
| **Private-SL** | Egress | 0.0.0.0/0 | TCP | 443 | HTTPS Out |
| **Private-SL** | Egress | 0.0.0.0/0 | TCP | 5432 | PostgreSQL |

---

## Security Architecture

### Defense in Depth Strategy

```
┌─────────────────────────────────────────────────────────────────┐
│                        Layer 7: Application                     │
│  • Input validation  • SQL injection prevention                 │
│  • XSS protection  • CSRF tokens  • Rate limiting               │
└─────────────────────────────────────────────────────────────────┘
                         ▲
┌─────────────────────────────────────────────────────────────────┐
│                      Layer 6: Authentication                    │
│  • JWT tokens  • Session management  • MFA support              │
│  • OAuth providers  • Password policies                         │
└─────────────────────────────────────────────────────────────────┘
                         ▲
┌─────────────────────────────────────────────────────────────────┐
│                      Layer 5: Authorization                     │
│  • Row Level Security (RLS)  • Role-based access                │
│  • API key validation  • Webhook signatures                     │
└─────────────────────────────────────────────────────────────────┘
                         ▲
┌─────────────────────────────────────────────────────────────────┐
│                        Layer 4: Transport                       │
│  • TLS 1.3  • SSL certificates  • HSTS headers                  │
│  • Secure cookies  • Certificate pinning                        │
└─────────────────────────────────────────────────────────────────┘
                         ▲
┌─────────────────────────────────────────────────────────────────┐
│                        Layer 3: Network                         │
│  • Security Lists  • Network ACLs  • Private subnets            │
│  • VPN access  • Bastion hosts                                  │
└─────────────────────────────────────────────────────────────────┘
                         ▲
┌─────────────────────────────────────────────────────────────────┐
│                         Layer 2: Host                           │
│  • UFW firewall  • Fail2Ban  • SSH key auth only                │
│  • Automatic updates  • Minimal packages                        │
└─────────────────────────────────────────────────────────────────┘
                         ▲
┌─────────────────────────────────────────────────────────────────┐
│                        Layer 1: Physical                        │
│  • Oracle Cloud data centers  • Physical security               │
│  • Redundant power  • Network isolation                         │
└─────────────────────────────────────────────────────────────────┘
```

### Security Implementation Checklist

**Infrastructure Security:**
- [x] Private subnets for application servers
- [x] Bastion host for SSH access
- [x] Security lists with minimal required ports
- [x] Network ACLs for subnet isolation
- [x] Reserved public IP for stability

**Application Security:**
- [x] Environment variables in secure files (chmod 600)
- [x] Secrets rotation policy
- [x] API rate limiting (10 req/s per IP)
- [x] CORS configuration
- [x] Security headers (CSP, HSTS, X-Frame-Options)

**Database Security:**
- [x] Row Level Security (RLS) enabled
- [x] Prepared statements (SQL injection prevention)
- [x] Connection pooling with limits
- [x] Encrypted connections (SSL)
- [x] Regular backups with encryption

**Authentication Security:**
- [x] JWT with short expiration (1 hour)
- [x] Refresh tokens with rotation
- [x] Password hashing (bcrypt)
- [x] Email verification required
- [x] Account lockout after failed attempts

---

## Scalability Patterns

### Horizontal Scaling Strategy

#### Phase 1: Single Instance (0-5K users)
```
┌─────────────────────────────────────────┐
│         Load Balancer (Free)            │
└──────────────┬──────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────┐
│      VM.Standard.A1.Flex                │
│      4 OCPUs, 24 GB RAM                 │
│      PM2 Cluster (4 instances)          │
│      Capacity: ~5,000 concurrent users  │
└─────────────────────────────────────────┘

Cost: $0/month (Always Free)
```

#### Phase 2: Multi-Instance (5K-20K users)
```
┌─────────────────────────────────────────┐
│         Load Balancer (Free)            │
└──────┬──────────┬──────────┬────────────┘
       │          │          │
       ▼          ▼          ▼
┌──────────┐ ┌──────────┐ ┌──────────┐
│ VM 1     │ │ VM 2     │ │ VM 3     │
│ 2 OCPU   │ │ 1 OCPU   │ │ 1 OCPU   │
│ 12 GB    │ │ 6 GB     │ │ 6 GB     │
└──────────┘ └──────────┘ └──────────┘

Total: 4 OCPUs, 24 GB (Still Free!)
Capacity: ~20,000 concurrent users
Cost: $0/month
```

#### Phase 3: Paid Scaling (20K+ users)
```
┌─────────────────────────────────────────┐
│    Load Balancer (Flexible, 100 Mbps)  │
└──────┬──────────┬──────────┬────────────┘
       │          │          │
       ▼          ▼          ▼
┌──────────┐ ┌──────────┐ ┌──────────┐
│ VM 1     │ │ VM 2     │ │ VM 3     │
│ 4 OCPU   │ │ 4 OCPU   │ │ 4 OCPU   │
│ 24 GB    │ │ 24 GB    │ │ 24 GB    │
│ (Free)   │ │ (Paid)   │ │ (Paid)   │
└──────────┘ └──────────┘ └──────────┘

Total: 12 OCPUs, 72 GB
Capacity: ~60,000 concurrent users
Cost: ~$240/month (2 paid instances)
```

### Vertical Scaling Options

| User Load | OCPUs | RAM | Storage | Monthly Cost |
|-----------|-------|-----|---------|--------------|
| 0-5K | 4 | 24 GB | 200 GB | $0 (Free) |
| 5K-10K | 8 | 48 GB | 400 GB | $120 |
| 10K-20K | 16 | 96 GB | 800 GB | $240 |
| 20K-50K | 32 | 192 GB | 1.6 TB | $480 |
| 50K+ | 64 | 384 GB | 3.2 TB | $960 |

### Caching Strategy

```
┌─────────────────────────────────────────────────────────────────┐
│                        Caching Layers                           │
│                                                                 │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │  Layer 1: CDN (Cloudflare)                                │ │
│  │  • Static assets (JS, CSS, images)                        │ │
│  │  • Cache-Control: public, max-age=31536000, immutable     │ │
│  │  • Edge caching in 300+ locations                         │ │
│  └───────────────────────────────────────────────────────────┘ │
│                         ▼                                       │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │  Layer 2: Nginx (Server-side)                             │ │
│  │  • Proxy cache for API responses                          │ │
│  │  • Static file serving                                    │ │
│  │  • Gzip compression                                       │ │
│  └───────────────────────────────────────────────────────────┘ │
│                         ▼                                       │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │  Layer 3: Application (Next.js)                           │ │
│  │  • React Server Components caching                        │ │
│  │  • API route caching                                      │ │
│  │  • Incremental Static Regeneration (ISR)                 │ │
│  └───────────────────────────────────────────────────────────┘ │
│                         ▼                                       │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │  Layer 4: Redis (Optional)                                │ │
│  │  • Session storage                                        │ │
│  │  • Rate limiting counters                                 │ │
│  │  • Leaderboard cache (sorted sets)                       │ │
│  │  • Analytics aggregations (5 min TTL)                    │ │
│  └───────────────────────────────────────────────────────────┘ │
│                         ▼                                       │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │  Layer 5: Database (Supabase)                             │ │
│  │  • Connection pooling                                     │ │
│  │  • Query result caching                                   │ │
│  │  • Materialized views for analytics                      │ │
│  └───────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

### Database Optimization

**Indexing Strategy:**
```sql
-- User lookups
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_profiles_user_id ON profiles(user_id);

-- Habit queries
CREATE INDEX idx_habits_user_id ON habits(user_id);
CREATE INDEX idx_habit_completions_user_date ON habit_completions(user_id, completed_at);
CREATE INDEX idx_habit_completions_habit_id ON habit_completions(habit_id);

-- Analytics queries
CREATE INDEX idx_habit_completions_date ON habit_completions(completed_at);
CREATE INDEX idx_focus_sessions_user_date ON focus_sessions(user_id, started_at);

-- Leaderboard queries
CREATE INDEX idx_profiles_level_xp ON profiles(level DESC, total_xp DESC);
CREATE INDEX idx_profiles_streak ON profiles(global_streak DESC);

-- Composite indexes for common queries
CREATE INDEX idx_habits_user_active ON habits(user_id, is_active) WHERE is_active = true;
```

**Query Optimization:**
```sql
-- Use materialized views for expensive analytics
CREATE MATERIALIZED VIEW daily_stats AS
SELECT 
  user_id,
  DATE(completed_at) as date,
  COUNT(*) as completions,
  SUM(xp_earned) as total_xp
FROM habit_completions
GROUP BY user_id, DATE(completed_at);

-- Refresh periodically
REFRESH MATERIALIZED VIEW CONCURRENTLY daily_stats;
```

---

## Monitoring & Observability

### Monitoring Stack

```
┌─────────────────────────────────────────────────────────────────┐
│                      Monitoring Architecture                    │
│                                                                 │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │                    Grafana Dashboard                       │ │
│  │  • Real-time metrics  • Custom dashboards                 │ │
│  │  • Alerting rules  • Visualization                        │ │
│  └─────────────────────────┬─────────────────────────────────┘ │
│                            │                                    │
│                            ▼                                    │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │                    Prometheus                              │ │
│  │  • Metrics collection  • Time-series DB                   │ │
│  │  • Query language (PromQL)  • Alertmanager                │ │
│  └─────────────────────────┬─────────────────────────────────┘ │
│                            │                                    │
│         ┌──────────────────┼──────────────────┐                │
│         ▼                  ▼                  ▼                │
│  ┌────────────┐    ┌────────────┐    ┌────────────┐          │
│  │   Node     │    │   Nginx    │    │   PM2      │          │
│  │  Exporter  │    │  Exporter  │    │  Exporter  │          │
│  └────────────┘    └────────────┘    └────────────┘          │
│         │                  │                  │                │
│         ▼                  ▼                  ▼                │
│  ┌────────────┐    ┌────────────┐    ┌────────────┐          │
│  │  System    │    │   Web      │    │   App      │          │
│  │  Metrics   │    │  Server    │    │  Process   │          │
│  └────────────┘    └────────────┘    └────────────┘          │
└─────────────────────────────────────────────────────────────────┘
```

### Key Metrics to Monitor

**System Metrics:**
- CPU usage (target: <70%)
- Memory usage (target: <80%)
- Disk I/O (IOPS, throughput)
- Network traffic (in/out)
- Disk space (alert at 80%)

**Application Metrics:**
- Request rate (req/s)
- Response time (p50, p95, p99)
- Error rate (target: <0.1%)
- Active connections
- PM2 process health

**Business Metrics:**
- Active users (DAU, MAU)
- Habit completions per day
- Focus session duration
- Journal entries created
- Shop purchases
- User retention rate

### Alert Rules

```yaml
# prometheus/alerts.yml
groups:
  - name: system
    rules:
      - alert: HighCPUUsage
        expr: node_cpu_usage > 80
        for: 5m
        annotations:
          summary: "High CPU usage detected"
          
      - alert: HighMemoryUsage
        expr: node_memory_usage > 85
        for: 5m
        annotations:
          summary: "High memory usage detected"
          
      - alert: DiskSpaceLow
        expr: node_disk_free < 20
        for: 10m
        annotations:
          summary: "Disk space running low"

  - name: application
    rules:
      - alert: HighErrorRate
        expr: rate(http_requests_total{status=~"5.."}[5m]) > 0.01
        for: 5m
        annotations:
          summary: "High error rate detected"
          
      - alert: SlowResponseTime
        expr: http_request_duration_p95 > 2000
        for: 5m
        annotations:
          summary: "Slow response times detected"
          
      - alert: PM2ProcessDown
        expr: pm2_process_up == 0
        for: 1m
        annotations:
          summary: "PM2 process is down"
```

### Logging Strategy

```
┌─────────────────────────────────────────────────────────────────┐
│                        Logging Architecture                     │
│                                                                 │
│  Application Logs                                               │
│  ├─ /var/log/habitos/app.log         (Application events)      │
│  ├─ /var/log/habitos/error.log       (Errors & exceptions)     │
│  ├─ /var/log/habitos/access.log      (HTTP requests)           │
│  └─ /var/log/habitos/cron.log        (Scheduled jobs)          │
│                                                                 │
│  System Logs                                                    │
│  ├─ /var/log/nginx/access.log        (Web server access)       │
│  ├─ /var/log/nginx/error.log         (Web server errors)       │
│  ├─ /var/log/syslog                  (System events)           │
│  └─ /var/log/auth.log                (Authentication)          │
│                                                                 │
│  Log Rotation (daily, keep 14 days)                            │
│  Log Aggregation (optional: ELK stack, Loki)                   │
│  Log Analysis (grep, awk, custom scripts)                      │
└─────────────────────────────────────────────────────────────────┘
```

---

## Disaster Recovery

### Backup Strategy

**1. Application Backups**
```bash
# Daily automated backup script
#!/bin/bash
BACKUP_DIR="/mnt/backups"
DATE=$(date +%Y%m%d)

# Backup application files
tar -czf $BACKUP_DIR/app_$DATE.tar.gz \
  /home/habitos/apps/daily-habit-os/.env.local \
  /home/habitos/apps/daily-habit-os/ecosystem.config.js

# Backup Nginx config
tar -czf $BACKUP_DIR/nginx_$DATE.tar.gz \
  /etc/nginx/sites-available/habitos

# Backup PM2 config
pm2 save
cp ~/.pm2/dump.pm2 $BACKUP_DIR/pm2_$DATE.pm2

# Upload to Object Storage
oci os object put --bucket-name habitos-backups \
  --file $BACKUP_DIR/app_$DATE.tar.gz

# Cleanup old backups (keep 30 days)
find $BACKUP_DIR -type f -mtime +30 -delete
```

**2. Database Backups**
- Supabase automatic backups (7-day retention on free tier)
- Manual exports before major changes
- Point-in-time recovery (Pro tier)

**3. Infrastructure Backups**
```bash
# Create boot volume backup
oci bv boot-volume-backup create \
  --boot-volume-id <BOOT_VOLUME_ID> \
  --display-name "habitos-backup-$(date +%Y%m%d)"

# Create block volume backup
oci bv backup create \
  --volume-id <VOLUME_ID> \
  --display-name "habitos-data-backup-$(date +%Y%m%d)"
```

### Recovery Procedures

**Scenario 1: Application Failure**
```bash
# 1. Check PM2 status
pm2 status

# 2. Restart application
pm2 restart habitos

# 3. If restart fails, restore from backup
cd /home/habitos/apps/daily-habit-os
git pull origin main
npm ci
npm run build
pm2 reload habitos
```

**Scenario 2: Server Failure**
```bash
# 1. Create new instance from boot volume backup
oci compute instance launch \
  --availability-domain <AD> \
  --compartment-id <COMPARTMENT_ID> \
  --shape VM.Standard.A1.Flex \
  --source-boot-volume-id <BACKUP_BOOT_VOLUME_ID>

# 2. Update DNS to point to new IP
# 3. Verify application is running
curl https://dailyhabitos.online/api/health
```

**Scenario 3: Database Corruption**
```bash
# 1. Contact Supabase support
# 2. Restore from automatic backup
# 3. Verify data integrity
# 4. Resume application
```

### High Availability Setup (Optional)

```
┌─────────────────────────────────────────────────────────────────┐
│                    Multi-Region Setup                           │
│                                                                 │
│  ┌──────────────────────┐         ┌──────────────────────┐     │
│  │   Region 1 (Primary) │         │  Region 2 (Standby)  │     │
│  │                      │         │                      │     │
│  │  ┌────────────────┐  │         │  ┌────────────────┐  │     │
│  │  │  Load Balancer │  │         │  │  Load Balancer │  │     │
│  │  └────────┬───────┘  │         │  └────────┬───────┘  │     │
│  │           │          │         │           │          │     │
│  │     ┌─────┴─────┐    │         │     ┌─────┴─────┐    │     │
│  │     ▼           ▼    │         │     ▼           ▼    │     │
│  │  ┌─────┐    ┌─────┐  │         │  ┌─────┐    ┌─────┐  │     │
│  │  │ VM1 │    │ VM2 │  │         │  │ VM1 │    │ VM2 │  │     │
│  │  └─────┘    └─────┘  │         │  └─────┘    └─────┘  │     │
│  │                      │         │                      │     │
│  └──────────────────────┘         └──────────────────────┘     │
│           │                                    │                │
│           └────────────────┬───────────────────┘                │
│                            ▼                                    │
│                  ┌──────────────────┐                           │
│                  │  Supabase (HA)   │                           │
│                  │  Multi-region    │                           │
│                  └──────────────────┘                           │
└─────────────────────────────────────────────────────────────────┘

RTO (Recovery Time Objective): < 5 minutes
RPO (Recovery Point Objective): < 1 minute
```

---

## Performance Optimization

### Next.js Optimizations

```javascript
// next.config.mjs
export default {
  // Enable SWC minification
  swcMinify: true,
  
  // Optimize images
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    minimumCacheTTL: 60,
  },
  
  // Enable compression
  compress: true,
  
  // Optimize fonts
  optimizeFonts: true,
  
  // Production source maps (disabled for performance)
  productionBrowserSourceMaps: false,
  
  // Experimental features
  experimental: {
    optimizeCss: true,
    optimizePackageImports: ['lucide-react', 'recharts'],
  },
}
```

### Database Query Optimization

```sql
-- Use EXPLAIN ANALYZE to identify slow queries
EXPLAIN ANALYZE
SELECT h.*, COUNT(hc.id) as completion_count
FROM habits h
LEFT JOIN habit_completions hc ON h.id = hc.habit_id
WHERE h.user_id = 'user-uuid'
GROUP BY h.id;

-- Add covering indexes
CREATE INDEX idx_habits_user_covering 
ON habits(user_id) 
INCLUDE (name, description, frequency, is_active);

-- Use partial indexes for common filters
CREATE INDEX idx_active_habits 
ON habits(user_id, created_at) 
WHERE is_active = true;
```

### CDN Configuration (Cloudflare)

```
Cache Rules:
├─ Static Assets (/_next/static/*): Cache for 1 year
├─ Images (/images/*): Cache for 30 days
├─ API Routes (/api/*): No cache
├─ HTML Pages: Cache for 5 minutes with stale-while-revalidate
└─ Fonts: Cache for 1 year

Security Rules:
├─ Rate Limiting: 100 req/min per IP
├─ DDoS Protection: Automatic
├─ WAF Rules: OWASP Core Ruleset
└─ Bot Management: Challenge on suspicious activity
```

---

## Cost Optimization

### Free Tier Maximization

**Current Setup (Free):**
- 4 ARM OCPUs (split across 1-4 VMs)
- 24 GB RAM total
- 200 GB block storage
- 10 TB outbound data
- 1 load balancer
- **Total Cost: $0/month**
- **Capacity: 5,000-20,000 users**

**When to Scale (Paid):**
- Users > 20,000
- CPU usage consistently > 80%
- Memory usage > 90%
- Storage > 180 GB
- Outbound data > 9 TB/month

### Cost Projection

| Users | Setup | Monthly Cost | Cost per User |
|-------|-------|--------------|---------------|
| 0-5K | 1x Free VM | $0 | $0 |
| 5K-20K | 3x Free VMs | $0 | $0 |
| 20K-50K | 1 Free + 2 Paid | $240 | $0.008 |
| 50K-100K | 1 Free + 4 Paid | $480 | $0.006 |
| 100K+ | Custom | $960+ | $0.005 |

---

## Deployment Checklist

### Pre-Deployment
- [ ] Oracle Cloud account created
- [ ] Domain name registered
- [ ] Supabase project created
- [ ] SSL certificate ready
- [ ] Environment variables prepared
- [ ] Backup strategy defined

### Infrastructure Setup
- [ ] VCN created with subnets
- [ ] Security lists configured
- [ ] Compute instances launched
- [ ] Block volumes attached
- [ ] Load balancer configured
- [ ] Reserved IP assigned

### Application Deployment
- [ ] Node.js 20 installed
- [ ] Application cloned from Git
- [ ] Dependencies installed
- [ ] Environment variables set
- [ ] Production build created
- [ ] PM2 configured and running

### Security Hardening
- [ ] UFW firewall enabled
- [ ] Fail2Ban configured
- [ ] SSH key-only authentication
- [ ] SSL/TLS certificates installed
- [ ] Security headers configured
- [ ] Rate limiting enabled

### Monitoring Setup
- [ ] Prometheus installed
- [ ] Grafana dashboards created
- [ ] Alert rules configured
- [ ] Log rotation enabled
- [ ] Backup scripts scheduled
- [ ] Health checks configured

### Post-Deployment
- [ ] DNS updated
- [ ] SSL verified
- [ ] Load testing completed
- [ ] Monitoring verified
- [ ] Backup tested
- [ ] Documentation updated

---

## Conclusion

This system design provides a comprehensive, production-ready architecture for deploying Daily Habit OS on Oracle Cloud Infrastructure. The design leverages Oracle's generous Always Free tier while providing clear paths for scaling to handle millions of users.

**Key Highlights:**
- **Cost-Effective**: Start at $0/month, scale affordably
- **Scalable**: Handle 5K-20K users on free tier
- **Secure**: Multi-layer security with defense in depth
- **Reliable**: 99.9% uptime with proper monitoring
- **Performant**: Sub-second response times with caching
- **Observable**: Comprehensive monitoring and logging

**Next Steps:**
1. Follow [DEPLOY_ORACLE_CLOUD.md](./DEPLOY_ORACLE_CLOUD.md) for deployment
2. Implement monitoring stack
3. Set up automated backups
4. Configure alerts
5. Load test the system
6. Document runbooks

For advanced high-traffic architecture, see [ADVANCED_SYSTEM_DESIGN.md](./ADVANCED_SYSTEM_DESIGN.md).
