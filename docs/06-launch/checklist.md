# Oracle Cloud Deployment Checklist

**Last Updated:** December 25, 2025  
**Status:** Oracle Cloud Infrastructure Planning  
**Target:** Oracle VM.Standard.A1.Flex (Mumbai Region)

## Overview

Comprehensive deployment checklist for migrating from Supabase/Vercel to Oracle Cloud Infrastructure with self-hosted database on same VM.

**Architecture Decision:** Oracle Cloud + Self-hosted PostgreSQL + Supabase Auth Only

## Infrastructure Planning

### Oracle Cloud VM Specifications
- **Instance:** VM.Standard.A1.Flex (ARM-based)
- **Region:** Mumbai (ap-mumbai-1)
- **CPU:** 4 OCPU (Always Free tier)
- **Memory:** 24 GB RAM (Always Free tier)
- **Storage:** 200 GB Block Volume (Always Free tier)
- **Network:** 10 Gbps bandwidth

### Cost Analysis
- **Always Free Tier:** $0/month for first 10,000 users
- **Scaling:** Predictable costs when upgrading
- **Data Transfer:** Free within region
- **Backup Storage:** Included in Always Free

## Database Migration Strategy

### Current State (Supabase)
- **Database:** Hosted PostgreSQL
- **Auth:** Supabase Auth (keep this)
- **Storage:** Supabase Storage
- **Real-time:** Supabase Realtime
- **Edge Functions:** Supabase Functions

### Target State (Oracle Cloud)
- **Database:** Self-hosted PostgreSQL on Oracle VM
- **Auth:** Supabase Auth (external service)
- **Storage:** Oracle Object Storage
- **Real-time:** Custom WebSocket implementation
- **Functions:** Docker containers on Oracle VM

### Migration Steps

#### Phase 1: Database Migration
- [ ] Set up PostgreSQL on Oracle VM
- [ ] Export current Supabase database schema
- [ ] Import schema to Oracle PostgreSQL
- [ ] Migrate data with zero-downtime strategy
- [ ] Update connection strings in application

#### Phase 2: Storage Migration
- [ ] Set up Oracle Object Storage bucket
- [ ] Migrate existing files from Supabase Storage
- [ ] Update file upload/download logic
- [ ] Test file operations

#### Phase 3: Real-time Migration
- [ ] Implement custom WebSocket server
- [ ] Replace Supabase Realtime subscriptions
- [ ] Test real-time features (notifications, live updates)

#### Phase 4: Function Migration
- [ ] Convert Supabase Edge Functions to Docker containers
- [ ] Deploy containers on Oracle VM
- [ ] Update API endpoints
- [ ] Test all serverless functionality

## Docker Containerization

### Application Containers
```yaml
# docker-compose.yml structure
services:
  app:
    image: daily-habit-os:latest
    ports:
      - "3000:3000"
    environment:
      - DATABASE_URL=postgresql://localhost:5432/habitos
      - SUPABASE_AUTH_URL=https://your-project.supabase.co/auth/v1
    depends_on:
      - postgres
      - redis

  postgres:
    image: postgres:15-alpine
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    environment:
      - POSTGRES_DB=habitos
      - POSTGRES_USER=habitos
      - POSTGRES_PASSWORD=${DB_PASSWORD}

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/ssl/certs
    depends_on:
      - app
```

### Container Optimization
- [ ] Multi-stage Docker builds for smaller images
- [ ] ARM64 compatibility for Oracle ARM instances
- [ ] Health checks for all containers
- [ ] Resource limits and monitoring

## Network Security

### Firewall Configuration
```bash
# Oracle Cloud Security List Rules
# HTTP/HTTPS
Ingress: 0.0.0.0/0 -> 80/tcp
Ingress: 0.0.0.0/0 -> 443/tcp

# SSH (restricted to admin IPs)
Ingress: YOUR_IP/32 -> 22/tcp

# Database (internal only)
Ingress: 10.0.0.0/16 -> 5432/tcp

# Redis (internal only)  
Ingress: 10.0.0.0/16 -> 6379/tcp
```

### SSL/TLS Configuration
- [ ] Obtain SSL certificates (Let's Encrypt or Cloudflare)
- [ ] Configure Nginx for HTTPS termination
- [ ] Set up automatic certificate renewal
- [ ] Test SSL configuration

## Database Configuration

### PostgreSQL Setup
```sql
-- Create database and user
CREATE DATABASE habitos;
CREATE USER habitos WITH ENCRYPTED PASSWORD 'secure_password';
GRANT ALL PRIVILEGES ON DATABASE habitos TO habitos;

-- Performance tuning for 24GB RAM
ALTER SYSTEM SET shared_buffers = '6GB';
ALTER SYSTEM SET effective_cache_size = '18GB';
ALTER SYSTEM SET maintenance_work_mem = '1GB';
ALTER SYSTEM SET checkpoint_completion_target = 0.9;
ALTER SYSTEM SET wal_buffers = '16MB';
ALTER SYSTEM SET default_statistics_target = 100;
```

### Backup Strategy
- [ ] Set up automated daily backups
- [ ] Configure point-in-time recovery
- [ ] Test backup restoration process
- [ ] Set up backup monitoring

### Performance Optimization
- [ ] Configure connection pooling (PgBouncer)
- [ ] Set up read replicas if needed
- [ ] Optimize queries and indexes
- [ ] Monitor database performance

## Application Configuration

### Environment Variables
```bash
# Database
DATABASE_URL=postgresql://habitos:password@localhost:5432/habitos
REDIS_URL=redis://localhost:6379

# Supabase Auth (keep external)
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_KEY=your_service_key

# Oracle Object Storage
ORACLE_NAMESPACE=your_namespace
ORACLE_BUCKET=habitos-storage
ORACLE_ACCESS_KEY=your_access_key
ORACLE_SECRET_KEY=your_secret_key

# Payment Gateway
RAZORPAY_KEY_ID=your_key_id
RAZORPAY_KEY_SECRET=your_key_secret

# Application
NEXTAUTH_SECRET=your_nextauth_secret
NEXTAUTH_URL=https://your-domain.com
```

### Code Changes Required

#### Database Connection
```typescript
// lib/database/connection.ts
import { Pool } from 'pg'

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
})

export { pool }
```

#### File Storage
```typescript
// lib/storage/oracle.ts
import { ObjectStorageClient } from 'oci-objectstorage'

const client = new ObjectStorageClient({
  authenticationDetailsProvider: {
    // Oracle Cloud credentials
  }
})

export async function uploadFile(file: File, path: string) {
  // Oracle Object Storage implementation
}
```

#### Real-time Updates
```typescript
// lib/realtime/websocket.ts
import { WebSocketServer } from 'ws'

const wss = new WebSocketServer({ port: 8080 })

export function broadcastUpdate(userId: string, data: any) {
  // Custom WebSocket implementation
}
```

## Monitoring and Logging

### Application Monitoring
- [ ] Set up Prometheus for metrics collection
- [ ] Configure Grafana for visualization
- [ ] Set up alerting for critical issues
- [ ] Monitor application performance

### Infrastructure Monitoring
- [ ] Oracle Cloud monitoring integration
- [ ] VM resource monitoring (CPU, memory, disk)
- [ ] Network monitoring
- [ ] Database performance monitoring

### Logging Strategy
- [ ] Centralized logging with Loki or ELK stack
- [ ] Application log aggregation
- [ ] Database query logging
- [ ] Security event logging

## Deployment Pipeline

### CI/CD with GitHub Actions
```yaml
# .github/workflows/deploy.yml
name: Deploy to Oracle Cloud

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Build Docker images
        run: |
          docker build -t habitos:${{ github.sha }} .
          
      - name: Deploy to Oracle Cloud
        run: |
          # SSH to Oracle VM
          # Pull latest images
          # Update docker-compose
          # Restart services
```

### Deployment Steps
- [ ] Set up GitHub Actions runner
- [ ] Configure deployment secrets
- [ ] Test deployment pipeline
- [ ] Set up rollback procedures

## Performance Optimization

### Application Level
- [ ] Implement Redis caching
- [ ] Optimize database queries
- [ ] Set up CDN for static assets
- [ ] Enable gzip compression

### Infrastructure Level
- [ ] Configure Nginx caching
- [ ] Set up load balancing (if needed)
- [ ] Optimize Docker containers
- [ ] Monitor resource usage

## Security Hardening

### VM Security
- [ ] Disable root login
- [ ] Set up SSH key authentication
- [ ] Configure fail2ban
- [ ] Regular security updates

### Application Security
- [ ] Implement rate limiting with Redis
- [ ] Set up Web Application Firewall
- [ ] Configure CORS properly
- [ ] Implement security headers

### Database Security
- [ ] Configure PostgreSQL authentication
- [ ] Set up database firewall rules
- [ ] Enable audit logging
- [ ] Regular security patches

## Testing Strategy

### Pre-deployment Testing
- [ ] Load testing with realistic traffic
- [ ] Security penetration testing
- [ ] Database migration testing
- [ ] Backup/restore testing

### Post-deployment Testing
- [ ] Smoke tests for all features
- [ ] Performance benchmarking
- [ ] Security validation
- [ ] User acceptance testing

## Rollback Plan

### Emergency Rollback
- [ ] Document rollback procedures
- [ ] Test rollback process
- [ ] Set up monitoring alerts
- [ ] Prepare communication plan

### Data Recovery
- [ ] Database rollback procedures
- [ ] File storage recovery
- [ ] Configuration rollback
- [ ] Service restoration

## Go-Live Checklist

### Pre-Go-Live
- [ ] All infrastructure provisioned
- [ ] All applications deployed and tested
- [ ] Monitoring and alerting operational
- [ ] Backup systems verified

### Go-Live Day
- [ ] Execute deployment plan
- [ ] Monitor system health
- [ ] Verify all features working
- [ ] Communicate status to stakeholders

### Post-Go-Live
- [ ] Monitor for 24 hours
- [ ] Address any issues immediately
- [ ] Collect performance metrics
- [ ] Plan optimization improvements

## Cost Optimization

### Always Free Tier Maximization
- [ ] Stay within 4 OCPU limit
- [ ] Monitor storage usage (200GB limit)
- [ ] Optimize bandwidth usage
- [ ] Use Oracle Object Storage efficiently

### Scaling Strategy
- [ ] Plan for paid tier transition
- [ ] Implement auto-scaling policies
- [ ] Monitor cost metrics
- [ ] Optimize resource allocation

## Documentation Updates

### Technical Documentation
- [ ] Update deployment guides
- [ ] Document new architecture
- [ ] Update API documentation
- [ ] Create troubleshooting guides

### Operational Documentation
- [ ] Update monitoring procedures
- [ ] Document backup/restore processes
- [ ] Create incident response plans
- [ ] Update security procedures

## Success Criteria

### Performance Targets
- [ ] Page load time < 2 seconds
- [ ] API response time < 500ms
- [ ] Database query time < 100ms
- [ ] 99.9% uptime

### Business Targets
- [ ] Zero data loss during migration
- [ ] No service interruption > 1 hour
- [ ] All features working as expected
- [ ] User satisfaction maintained

## Timeline

### Week 1-2: Infrastructure Setup
- Oracle Cloud account setup
- VM provisioning and configuration
- Basic Docker setup

### Week 3-4: Database Migration
- PostgreSQL setup and optimization
- Data migration and testing
- Connection string updates

### Week 5-6: Application Migration
- Code changes for Oracle integration
- Storage and real-time migration
- Testing and optimization

### Week 7-8: Go-Live Preparation
- Final testing and security review
- Monitoring setup
- Go-live execution

**Total Timeline:** 8 weeks

---

**Prepared by:** Kiro (Senior Engineering Auditor)  
**Review Date:** December 25, 2025  
**Next Review:** After infrastructure setup

## Related Documentation

- [[../02-infrastructure/oracle-cloud|Oracle Cloud Infrastructure]]
- [[../01-architecture/database|Database Architecture]]
- [[../05-security/checklist|Security Checklist]]
- [[readiness|Launch Readiness Assessment]]