# Oracle Cloud Deployment Guide

**Last Updated:** December 25, 2025  
**Target:** Oracle VM.Standard.A1.Flex (Mumbai Region)  
**Cost:** $0/month (Always Free Tier)  

## Overview

This guide covers deploying Daily Habit OS to Oracle Cloud Infrastructure using the Always Free tier. The architecture uses a single VM running PostgreSQL and the Next.js application, with Supabase Auth for authentication.

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Oracle Cloud (Mumbai)                 │
│  ┌─────────────────────────────────────────────────┐   │
│  │           VM.Standard.A1.Flex                    │   │
│  │  ┌─────────────┐  ┌─────────────┐              │   │
│  │  │   Nginx     │  │  Next.js    │              │   │
│  │  │  (Reverse   │──│  App        │              │   │
│  │  │   Proxy)    │  │  (PM2)      │              │   │
│  │  └─────────────┘  └─────────────┘              │   │
│  │         │                │                      │   │
│  │         │         ┌──────┴──────┐              │   │
│  │         │         │ PostgreSQL  │              │   │
│  │         │         │   (Local)   │              │   │
│  │         │         └─────────────┘              │   │
│  └─────────┼────────────────────────────────────────┘   │
│            │                                             │
└────────────┼─────────────────────────────────────────────┘
             │
    ┌────────┴────────┐
    │  Supabase Auth  │
    │   (External)    │
    └─────────────────┘
```

## Oracle Cloud Setup

### 1. Create Oracle Cloud Account

1. Sign up at cloud.oracle.com
2. Complete identity verification
3. Select Mumbai (ap-mumbai-1) region
4. Access Always Free resources

### 2. Create Compute Instance

**Instance Configuration:**
- Shape: VM.Standard.A1.Flex
- OCPUs: 4 (Always Free allows up to 4)
- Memory: 24 GB (Always Free allows up to 24 GB)
- Boot Volume: 200 GB (Always Free allows up to 200 GB)
- Image: Oracle Linux 8 or Ubuntu 22.04

**Network Configuration:**
- VCN: Create new or use default
- Subnet: Public subnet
- Public IP: Assign ephemeral public IP
- Security List: Open ports 22, 80, 443

### 3. Security List Rules

**Ingress Rules:**
| Port | Protocol | Source | Description |
|------|----------|--------|-------------|
| 22 | TCP | 0.0.0.0/0 | SSH access |
| 80 | TCP | 0.0.0.0/0 | HTTP |
| 443 | TCP | 0.0.0.0/0 | HTTPS |

**Egress Rules:**
| Port | Protocol | Destination | Description |
|------|----------|-------------|-------------|
| All | All | 0.0.0.0/0 | Allow all outbound |

### 4. SSH Access

```bash
# Connect to instance
ssh -i ~/.ssh/oracle_key opc@<public-ip>

# For Ubuntu image
ssh -i ~/.ssh/oracle_key ubuntu@<public-ip>
```

## Server Setup

### 1. System Updates

```bash
# Oracle Linux
sudo dnf update -y
sudo dnf install -y git curl wget

# Ubuntu
sudo apt update && sudo apt upgrade -y
sudo apt install -y git curl wget
```

### 2. Install Node.js

```bash
# Install Node.js 20 LTS
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Verify installation
node --version  # v20.x.x
npm --version   # 10.x.x
```

### 3. Install PM2

```bash
# Install PM2 globally
sudo npm install -g pm2

# Setup PM2 startup script
pm2 startup
# Run the command it outputs
```

### 4. Install PostgreSQL

```bash
# Ubuntu
sudo apt install -y postgresql postgresql-contrib

# Start and enable PostgreSQL
sudo systemctl start postgresql
sudo systemctl enable postgresql

# Verify installation
sudo -u postgres psql -c "SELECT version();"
```

### 5. Configure PostgreSQL

```bash
# Access PostgreSQL
sudo -u postgres psql

# Create database and user
CREATE DATABASE habitos;
CREATE USER habitos_user WITH ENCRYPTED PASSWORD 'your_secure_password';
GRANT ALL PRIVILEGES ON DATABASE habitos TO habitos_user;
\c habitos
GRANT ALL ON SCHEMA public TO habitos_user;
\q
```

**PostgreSQL Configuration (postgresql.conf):**
```ini
# /etc/postgresql/14/main/postgresql.conf
listen_addresses = 'localhost'
max_connections = 100
shared_buffers = 256MB
effective_cache_size = 768MB
maintenance_work_mem = 64MB
checkpoint_completion_target = 0.9
wal_buffers = 16MB
default_statistics_target = 100
random_page_cost = 1.1
effective_io_concurrency = 200
work_mem = 2621kB
min_wal_size = 1GB
max_wal_size = 4GB
```

### 6. Install Nginx

```bash
# Install Nginx
sudo apt install -y nginx

# Start and enable Nginx
sudo systemctl start nginx
sudo systemctl enable nginx
```

## Application Deployment

### 1. Clone Repository

```bash
# Create app directory
sudo mkdir -p /var/www/habitos
sudo chown $USER:$USER /var/www/habitos

# Clone repository
cd /var/www/habitos
git clone https://github.com/your-repo/daily-habit-os.git .
```

### 2. Install Dependencies

```bash
cd /var/www/habitos
npm ci --production
```

### 3. Environment Configuration

```bash
# Create .env.local file
cat > .env.local << 'EOF'
# Database (Local PostgreSQL)
DATABASE_URL=postgresql://habitos_user:your_secure_password@localhost:5432/habitos

# Supabase Auth (Keep for authentication)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_KEY=your_service_key

# Razorpay
RAZORPAY_KEY_ID=your_key_id
RAZORPAY_KEY_SECRET=your_key_secret

# App Configuration
NEXT_PUBLIC_APP_URL=https://your-domain.com
NODE_ENV=production
EOF
```

### 4. Build Application

```bash
npm run build
```

### 5. PM2 Configuration

```bash
# Create PM2 ecosystem file
cat > ecosystem.config.js << 'EOF'
module.exports = {
  apps: [{
    name: 'habitos',
    script: 'npm',
    args: 'start',
    cwd: '/var/www/habitos',
    instances: 2,
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    max_memory_restart: '500M',
    error_file: '/var/log/pm2/habitos-error.log',
    out_file: '/var/log/pm2/habitos-out.log',
    merge_logs: true,
    time: true
  }]
}
EOF

# Create log directory
sudo mkdir -p /var/log/pm2
sudo chown $USER:$USER /var/log/pm2

# Start application
pm2 start ecosystem.config.js
pm2 save
```

## Nginx Configuration

### 1. Create Site Configuration

```bash
sudo cat > /etc/nginx/sites-available/habitos << 'EOF'
server {
    listen 80;
    server_name your-domain.com www.your-domain.com;

    # Redirect HTTP to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com www.your-domain.com;

    # SSL Configuration (after certbot)
    ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256;
    ssl_prefer_server_ciphers off;

    # Security Headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;

    # Gzip Compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml;

    # Proxy to Next.js
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        proxy_read_timeout 60s;
        proxy_connect_timeout 60s;
    }

    # Static files caching
    location /_next/static {
        proxy_pass http://localhost:3000;
        proxy_cache_valid 60m;
        add_header Cache-Control "public, max-age=31536000, immutable";
    }

    # Health check endpoint
    location /health {
        access_log off;
        return 200 "healthy\n";
        add_header Content-Type text/plain;
    }
}
EOF

# Enable site
sudo ln -s /etc/nginx/sites-available/habitos /etc/nginx/sites-enabled/
sudo rm /etc/nginx/sites-enabled/default

# Test and reload
sudo nginx -t
sudo systemctl reload nginx
```

### 2. SSL Certificate (Let's Encrypt)

```bash
# Install Certbot
sudo apt install -y certbot python3-certbot-nginx

# Obtain certificate
sudo certbot --nginx -d your-domain.com -d www.your-domain.com

# Auto-renewal (already configured by certbot)
sudo certbot renew --dry-run
```

## Database Migration

### 1. Export from Supabase

```bash
# Using Supabase CLI
supabase db dump -f supabase_backup.sql

# Or using pg_dump
pg_dump -h db.your-project.supabase.co -U postgres -d postgres > supabase_backup.sql
```

### 2. Import to Oracle PostgreSQL

```bash
# Import backup
sudo -u postgres psql habitos < supabase_backup.sql

# Verify tables
sudo -u postgres psql habitos -c "\dt"
```

### 3. Update Application Connection

Update `.env.local` to use local PostgreSQL instead of Supabase for data operations while keeping Supabase Auth.

## Supabase Auth Integration

### Keep Supabase Auth

The application continues to use Supabase Auth for:
- User authentication (login/signup)
- JWT token validation
- Password reset
- OAuth providers

### Configuration

```typescript
// lib/supabase/server.ts - Keep existing auth client
// lib/db/postgres.ts - New direct PostgreSQL client for data

import { Pool } from 'pg'

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
})

export default pool
```

## Backup Strategy

### PostgreSQL Backups

```bash
# Create backup script
cat > /home/ubuntu/backup.sh << 'EOF'
#!/bin/bash
BACKUP_DIR="/var/backups/postgres"
DATE=$(date +%Y%m%d_%H%M%S)
mkdir -p $BACKUP_DIR

# Create backup
pg_dump -U habitos_user habitos | gzip > $BACKUP_DIR/habitos_$DATE.sql.gz

# Keep only last 7 days
find $BACKUP_DIR -name "*.sql.gz" -mtime +7 -delete
EOF

chmod +x /home/ubuntu/backup.sh

# Add to crontab (daily at 2 AM)
(crontab -l 2>/dev/null; echo "0 2 * * * /home/ubuntu/backup.sh") | crontab -
```

### Application Backups

```bash
# Backup uploads and config
tar -czf /var/backups/habitos_app_$(date +%Y%m%d).tar.gz \
  /var/www/habitos/.env.local \
  /var/www/habitos/public/uploads
```

## Deployment Updates

### Manual Deployment

```bash
cd /var/www/habitos
git pull origin main
npm ci --production
npm run build
pm2 restart habitos
```

### Automated Deployment Script

```bash
cat > /home/ubuntu/deploy.sh << 'EOF'
#!/bin/bash
set -e

cd /var/www/habitos
echo "Pulling latest changes..."
git pull origin main

echo "Installing dependencies..."
npm ci --production

echo "Building application..."
npm run build

echo "Restarting application..."
pm2 restart habitos

echo "Deployment complete!"
EOF

chmod +x /home/ubuntu/deploy.sh
```

## Troubleshooting

### Common Issues

**Application not starting:**
```bash
pm2 logs habitos --lines 100
```

**Database connection issues:**
```bash
sudo -u postgres psql -c "SELECT 1"
```

**Nginx errors:**
```bash
sudo nginx -t
sudo tail -f /var/log/nginx/error.log
```

**SSL certificate issues:**
```bash
sudo certbot certificates
sudo certbot renew --force-renewal
```

## Cost Summary

| Resource | Always Free Allocation | Usage |
|----------|----------------------|-------|
| Compute | 4 OCPUs, 24 GB RAM | Full |
| Boot Volume | 200 GB | ~50 GB |
| Outbound Data | 10 TB/month | Variable |
| Object Storage | 20 GB | Backups |

**Total Monthly Cost:** $0 (within Always Free limits)

## Related Documentation

- [[docker-compose]] - Container configuration
- [[monitoring]] - Monitoring setup
- [[../06-launch/checklist]] - Launch checklist
- [[../05-security/checklist]] - Security requirements