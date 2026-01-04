# Deploy Daily Habit OS to Oracle Cloud

**Production-Ready Deployment Guide**

> Complete guide for deploying Daily Habit OS to Oracle Cloud Infrastructure (OCI) with best practices for security, performance, and reliability.
o
---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Oracle Cloud VM Setup](#step-1-oracle-cloud-vm-setup)
3. [Server Configuration](#step-2-server-configuration)
4. [Security Hardening](#step-3-security-hardening)
5. [Application Deployment](#step-4-application-deployment)
6. [Nginx & SSL Setup](#step-5-nginx--ssl-setup)
7. [Process Management](#step-6-process-management)
8. [Database Configuration](#step-7-database-configuration)
9. [Monitoring & Logging](#step-8-monitoring--logging)
10. [Backup Strategy](#step-9-backup-strategy)
11. [Maintenance & Updates](#step-10-maintenance--updates)
12. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### Required Accounts
- Oracle Cloud account (Free Tier works)
- Supabase project (database)
- Domain name (recommended for SSL)
- GitHub account (for code deployment)

### Oracle Cloud Always Free Resources

Oracle provides **generous Always Free resources** that never expire:

| Resource | Always Free Limit |
|----------|-------------------|
| **ARM OCPUs (Ampere A1)** | 4 OCPUs total |
| **ARM Memory** | 24 GB total |
| **AMD Instances (E2.1.Micro)** | 2 instances (1GB each) |
| **Block Storage** | 200 GB total |
| **Outbound Data** | 10 TB/month |
| **Load Balancer** | 1 (10 Mbps) |
| **Object Storage** | 10 GB |

### VM Configuration Options

| Config | OCPUs | RAM | Storage | Best For |
|--------|-------|-----|---------|----------|
| **Minimal** | 1 | 6 GB | 50 GB | Testing, < 500 users |
| **Recommended** | 2 | 12 GB | 100 GB | Production, 500-5,000 users |
| **Maximum Free** | 4 | 24 GB | 200 GB | Scale, 5,000-15,000 users |

> 📊 See [ORACLE_CLOUD_CAPACITY_PLANNING.md](docs/ORACLE_CLOUD_CAPACITY_PLANNING.md) for detailed capacity analysis

---

## Step 1: Oracle Cloud VM Setup

### 1.1 Create Compute Instance

1. Log into [Oracle Cloud Console](https://cloud.oracle.com)
2. Navigate to **Compute > Instances > Create Instance**
3. Configure:
   - **Name**: `habitos-production`
   - **Image**: Ubuntu 22.04 (Canonical) - **Select ARM (Ampere)** for best free tier
   - **Shape**: VM.Standard.A1.Flex
     - OCPUs: 4 (or 2 for smaller setup)
     - Memory: 24 GB (or 12 GB)
   - **Networking**: Create new VCN or use existing
   - **Boot Volume**: 50 GB (can add block volume later)
   - **Add SSH Key**: Upload your public key

> ⚠️ **Important**: Select **Ampere (ARM)** shape for maximum free resources. AMD E2.1.Micro only provides 1GB RAM.

```bash
# Generate SSH key if needed (on local machine)
ssh-keygen -t ed25519 -C "habitos-oracle" -f ~/.ssh/oracle_habitos
cat ~/.ssh/oracle_habitos.pub  # Copy this to Oracle Cloud
```

### 1.2 Configure Network Security

In Oracle Cloud Console:
1. Go to **Networking > Virtual Cloud Networks**
2. Select your VCN > **Security Lists** > Default Security List
3. Add **Ingress Rules**:

| Source CIDR | Protocol | Dest Port | Description |
|-------------|----------|-----------|-------------|
| 0.0.0.0/0 | TCP | 22 | SSH |
| 0.0.0.0/0 | TCP | 80 | HTTP |
| 0.0.0.0/0 | TCP | 443 | HTTPS |

### 1.3 Reserve Public IP (Optional but Recommended)

1. Go to **Networking > Reserved Public IPs**
2. Create reserved IP
3. Attach to your instance

### 1.4 Connect to VM

```bash
# Connect via SSH
ssh -i ~/.ssh/oracle_habitos ubuntu@YOUR_VM_PUBLIC_IP

# Verify connection
whoami  # Should output: ubuntu
```

---

## Step 2: Server Configuration

### 2.1 Update System

```bash
# Update package lists
sudo apt update

# Upgrade all packages
sudo apt upgrade -y

# Install essential tools
sudo apt install -y curl wget git unzip htop nano ufw fail2ban
```

### 2.2 Install Node.js 20 LTS

```bash
# Install Node.js 20.x (LTS)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Verify installation
node -v   # Should be v20.x.x
npm -v    # Should be 10.x.x

# Install global packages
sudo npm install -g pm2
```

### 2.3 Create Application User

```bash
# Create dedicated user for the app
sudo useradd -m -s /bin/bash habitos

# Add to sudo group (optional, for maintenance)
sudo usermod -aG sudo habitos

# Set password
sudo passwd habitos

# Switch to app user
sudo su - habitos
```

### 2.4 Configure Swap (For Low Memory VMs)

```bash
# Create 2GB swap file
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile

# Make permanent
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab

# Verify
free -h
```

---

## Step 3: Security Hardening

### 3.1 Configure UFW Firewall

```bash
# Reset UFW to defaults
sudo ufw --force reset

# Set default policies
sudo ufw default deny incoming
sudo ufw default allow outgoing

# Allow SSH (IMPORTANT: Do this first!)
sudo ufw allow 22/tcp

# Allow HTTP and HTTPS
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# Enable firewall
sudo ufw enable

# Check status
sudo ufw status verbose
```

### 3.2 Configure Fail2Ban

```bash
# Create local config
sudo cp /etc/fail2ban/jail.conf /etc/fail2ban/jail.local

# Edit config
sudo nano /etc/fail2ban/jail.local
```

Add/modify these settings:
```ini
[DEFAULT]
bantime = 1h
findtime = 10m
maxretry = 5

[sshd]
enabled = true
port = 22
filter = sshd
logpath = /var/log/auth.log
maxretry = 3
bantime = 24h
```

```bash
# Restart fail2ban
sudo systemctl restart fail2ban
sudo systemctl enable fail2ban

# Check status
sudo fail2ban-client status sshd
```

### 3.3 SSH Hardening

```bash
# Edit SSH config
sudo nano /etc/ssh/sshd_config
```

Modify these settings:
```
PermitRootLogin no
PasswordAuthentication no
PubkeyAuthentication yes
MaxAuthTries 3
ClientAliveInterval 300
ClientAliveCountMax 2
```

```bash
# Restart SSH
sudo systemctl restart sshd
```

### 3.4 Automatic Security Updates

```bash
# Install unattended-upgrades
sudo apt install -y unattended-upgrades

# Enable automatic updates
sudo dpkg-reconfigure -plow unattended-upgrades
```

---

## Step 4: Application Deployment

### 4.1 Clone Repository

```bash
# Switch to app user
sudo su - habitos

# Create app directory
mkdir -p ~/apps
cd ~/apps

# Clone repository
git clone https://github.com/YOUR_USERNAME/daily-habit-os.git
cd daily-habit-os

# Install dependencies
npm ci --production=false
```

### 4.2 Create Environment File

```bash
# Create production environment file
nano .env.local
```

Add your production configuration:
```env
# ============================================
# PRODUCTION ENVIRONMENT VARIABLES
# ============================================

# Node Environment
NODE_ENV=production

# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key_here
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here

# Application URL (your domain or IP)
NEXT_PUBLIC_APP_URL=https://yourdomain.com

# Razorpay (Payment Gateway)
RAZORPAY_KEY_ID=rzp_live_xxxxxxxxxxxx
RAZORPAY_KEY_SECRET=your_razorpay_secret
NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_live_xxxxxxxxxxxx
RAZORPAY_WEBHOOK_SECRET=whsec_your_webhook_secret

# Cron Jobs Secret (generate with: openssl rand -hex 32)
CRON_SECRET=your_generated_cron_secret_here

# Push Notifications (VAPID Keys)
NEXT_PUBLIC_VAPID_PUBLIC_KEY=your_vapid_public_key
VAPID_PRIVATE_KEY=your_vapid_private_key
VAPID_SUBJECT=mailto:admin@yourdomain.com

# Email (Resend)
RESEND_API_KEY=re_xxxxxxxxxxxx
RESEND_FROM_EMAIL=Daily Habit OS <noreply@yourdomain.com>

# Google Calendar (Optional)
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
NEXT_PUBLIC_GOOGLE_API_KEY=your_google_api_key
```

```bash
# Secure the file
chmod 600 .env.local
```

### 4.3 Build Application

```bash
# Build for production
npm run build

# This creates optimized production build in .next folder
```

### 4.4 Test Locally

```bash
# Quick test (Ctrl+C to stop)
npm start

# Should see: Ready on http://localhost:3000
```

---

## Step 5: Nginx & SSL Setup

### 5.1 Install Nginx

```bash
# Exit to ubuntu user
exit

# Install Nginx
sudo apt install -y nginx

# Start and enable
sudo systemctl start nginx
sudo systemctl enable nginx
```

### 5.2 Install Certbot (SSL)

```bash
# Install Certbot
sudo apt install -y certbot python3-certbot-nginx
```

### 5.3 Configure Nginx

```bash
# Create site configuration
sudo nano /etc/nginx/sites-available/habitos
```

Add this configuration:
```nginx
# Rate limiting zone
limit_req_zone $binary_remote_addr zone=api:10m rate=10r/s;
limit_req_zone $binary_remote_addr zone=general:10m rate=30r/s;

# Upstream for Next.js
upstream habitos_upstream {
    server 127.0.0.1:3000;
    keepalive 64;
}

# Redirect HTTP to HTTPS
server {
    listen 80;
    listen [::]:80;
    server_name yourdomain.com www.yourdomain.com;
    
    # Allow Let's Encrypt verification
    location /.well-known/acme-challenge/ {
        root /var/www/html;
    }
    
    # Redirect all other traffic to HTTPS
    location / {
        return 301 https://$server_name$request_uri;
    }
}

# Main HTTPS server
server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name yourdomain.com www.yourdomain.com;

    # SSL certificates (will be added by Certbot)
    # ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    # ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;

    # SSL configuration
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_prefer_server_ciphers on;
    ssl_ciphers ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256:ECDHE-ECDSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-GCM-SHA384;
    ssl_session_cache shared:SSL:10m;
    ssl_session_timeout 1d;
    ssl_session_tickets off;

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    # Gzip compression
    gzip on;
    gzip_vary on;
    gzip_proxied any;
    gzip_comp_level 6;
    gzip_types text/plain text/css text/xml application/json application/javascript application/rss+xml application/atom+xml image/svg+xml;

    # Client body size (for file uploads)
    client_max_body_size 10M;

    # Logging
    access_log /var/log/nginx/habitos_access.log;
    error_log /var/log/nginx/habitos_error.log;

    # Static files caching
    location /_next/static {
        proxy_pass http://habitos_upstream;
        proxy_cache_valid 60m;
        add_header Cache-Control "public, max-age=31536000, immutable";
    }

    # Public static files
    location /static {
        proxy_pass http://habitos_upstream;
        proxy_cache_valid 60m;
        add_header Cache-Control "public, max-age=31536000, immutable";
    }

    # API routes with rate limiting
    location /api {
        limit_req zone=api burst=20 nodelay;
        
        proxy_pass http://habitos_upstream;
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

    # Cron routes (stricter rate limiting)
    location /api/cron {
        limit_req zone=api burst=5 nodelay;
        
        proxy_pass http://habitos_upstream;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Main application
    location / {
        limit_req zone=general burst=50 nodelay;
        
        proxy_pass http://habitos_upstream;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Health check endpoint
    location /health {
        proxy_pass http://habitos_upstream;
        access_log off;
    }
}
```

### 5.4 Enable Site & Get SSL

```bash
# Enable site
sudo ln -s /etc/nginx/sites-available/habitos /etc/nginx/sites-enabled/

# Remove default site
sudo rm /etc/nginx/sites-enabled/default

# Test configuration
sudo nginx -t

# If using domain, get SSL certificate
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# If using IP only (no SSL), modify config to use port 80 only
# and remove SSL-related lines

# Reload Nginx
sudo systemctl reload nginx
```

### 5.5 Auto-Renew SSL

```bash
# Test renewal
sudo certbot renew --dry-run

# Certbot auto-creates a cron job for renewal
```

---

## Step 6: Process Management

### 6.1 Configure PM2

```bash
# Switch to app user
sudo su - habitos
cd ~/apps/daily-habit-os

# Create PM2 ecosystem file
nano ecosystem.config.js
```

Add this configuration:
```javascript
module.exports = {
  apps: [{
    name: 'habitos',
    script: 'npm',
    args: 'start',
    cwd: '/home/habitos/apps/daily-habit-os',
    instances: 'max',
    exec_mode: 'cluster',
    autorestart: true,
    watch: false,
    max_memory_restart: '500M',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    error_file: '/home/habitos/logs/habitos-error.log',
    out_file: '/home/habitos/logs/habitos-out.log',
    log_file: '/home/habitos/logs/habitos-combined.log',
    time: true,
    merge_logs: true,
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z'
  }]
}
```

### 6.2 Create Log Directory

```bash
mkdir -p ~/logs
```

### 6.3 Start Application

```bash
# Start with PM2
pm2 start ecosystem.config.js

# Save PM2 process list
pm2 save

# Setup PM2 startup script (run as ubuntu user)
exit
sudo env PATH=$PATH:/usr/bin pm2 startup systemd -u habitos --hp /home/habitos
sudo su - habitos
pm2 save
```

### 6.4 PM2 Commands Reference

```bash
# View status
pm2 status

# View logs
pm2 logs habitos

# Restart application
pm2 restart habitos

# Reload (zero-downtime)
pm2 reload habitos

# Stop application
pm2 stop habitos

# Monitor resources
pm2 monit
```

---

## Step 7: Database Configuration

### 7.1 Supabase Setup

1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Select your project

### 7.2 Run V2 Migrations

```bash
# Option 1: Using Supabase CLI
npm install -g supabase
supabase login
supabase link --project-ref your-project-ref
supabase db push

# Option 2: Manual SQL execution
# Go to Supabase Dashboard > SQL Editor
# Run each migration file in order (001-031)
```

### 7.3 Configure Authentication URLs

In Supabase Dashboard > Authentication > URL Configuration:

| Setting | Value |
|---------|-------|
| Site URL | `https://yourdomain.com` |
| Redirect URLs | `https://yourdomain.com/**` |

### 7.4 Enable Required Extensions

In Supabase Dashboard > Database > Extensions, enable:
- `uuid-ossp`
- `pg_cron` (for scheduled jobs)
- `pg_net` (for HTTP requests from database)

### 7.5 Configure RLS Policies

Verify all RLS policies are enabled by checking each table in:
Supabase Dashboard > Table Editor > [Table] > RLS

---

## Step 8: Monitoring & Logging

### 8.1 Setup Log Rotation

```bash
# Create logrotate config
sudo nano /etc/logrotate.d/habitos
```

Add:
```
/home/habitos/logs/*.log {
    daily
    missingok
    rotate 14
    compress
    delaycompress
    notifempty
    create 0640 habitos habitos
    sharedscripts
    postrotate
        pm2 reloadLogs
    endscript
}
```

### 8.2 System Monitoring with htop

```bash
# Install htop
sudo apt install -y htop

# Run htop
htop
```

### 8.3 Disk Space Monitoring

```bash
# Check disk usage
df -h

# Find large files
sudo du -sh /home/habitos/apps/daily-habit-os/*
```

### 8.4 Setup Uptime Monitoring (Optional)

Consider using:
- [UptimeRobot](https://uptimerobot.com) (Free)
- [Better Uptime](https://betteruptime.com)
- [Pingdom](https://www.pingdom.com)

Configure to monitor: `https://yourdomain.com/api/health`

---

## Step 9: Backup Strategy

### 9.1 Application Backup Script

```bash
# Create backup script
sudo su - habitos
nano ~/scripts/backup.sh
```

Add:
```bash
#!/bin/bash

# Configuration
BACKUP_DIR="/home/habitos/backups"
APP_DIR="/home/habitos/apps/daily-habit-os"
DATE=$(date +%Y%m%d_%H%M%S)
RETENTION_DAYS=7

# Create backup directory
mkdir -p $BACKUP_DIR

# Backup .env.local (encrypted)
tar -czf $BACKUP_DIR/env_$DATE.tar.gz -C $APP_DIR .env.local

# Backup PM2 config
pm2 save
cp ~/.pm2/dump.pm2 $BACKUP_DIR/pm2_dump_$DATE.pm2

# Cleanup old backups
find $BACKUP_DIR -type f -mtime +$RETENTION_DAYS -delete

echo "Backup completed: $DATE"
```

```bash
# Make executable
chmod +x ~/scripts/backup.sh
mkdir -p ~/scripts ~/backups

# Add to crontab (daily at 2 AM)
crontab -e
# Add: 0 2 * * * /home/habitos/scripts/backup.sh >> /home/habitos/logs/backup.log 2>&1
```

### 9.2 Database Backup

Supabase handles database backups automatically:
- **Free Tier**: 7-day backup retention
- **Pro Tier**: 30-day backup retention with point-in-time recovery

For manual backup:
```bash
# Export via Supabase CLI
supabase db dump -f backup.sql
```

---

## Step 10: Maintenance & Updates

### 10.1 Update Application

```bash
# Switch to app user
sudo su - habitos
cd ~/apps/daily-habit-os

# Pull latest changes
git pull origin main

# Install dependencies
npm ci --production=false

# Build
npm run build

# Reload (zero-downtime)
pm2 reload habitos
```

### 10.2 Update System Packages

```bash
# Update packages (as ubuntu user)
sudo apt update && sudo apt upgrade -y

# Reboot if kernel updated
sudo reboot
```

### 10.3 Update Node.js

```bash
# Check current version
node -v

# Update to latest LTS
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Rebuild application
sudo su - habitos
cd ~/apps/daily-habit-os
rm -rf node_modules .next
npm ci --production=false
npm run build
pm2 restart habitos
```

### 10.4 Deployment Script

```bash
# Create deployment script
nano ~/scripts/deploy.sh
```

Add:
```bash
#!/bin/bash
set -e

APP_DIR="/home/habitos/apps/daily-habit-os"
LOG_FILE="/home/habitos/logs/deploy.log"

echo "$(date): Starting deployment..." >> $LOG_FILE

cd $APP_DIR

# Pull latest code
git pull origin main >> $LOG_FILE 2>&1

# Install dependencies
npm ci --production=false >> $LOG_FILE 2>&1

# Build
npm run build >> $LOG_FILE 2>&1

# Reload PM2 (zero-downtime)
pm2 reload habitos >> $LOG_FILE 2>&1

echo "$(date): Deployment completed!" >> $LOG_FILE
echo "Deployment successful!"
```

```bash
chmod +x ~/scripts/deploy.sh
```

---

## Troubleshooting

### Application Won't Start

```bash
# Check PM2 logs
pm2 logs habitos --lines 100

# Check if port is in use
sudo lsof -i :3000

# Check Node.js version
node -v

# Rebuild application
rm -rf .next node_modules
npm ci --production=false
npm run build
pm2 restart habitos
```

### Nginx Errors

```bash
# Test configuration
sudo nginx -t

# Check error logs
sudo tail -f /var/log/nginx/habitos_error.log

# Restart Nginx
sudo systemctl restart nginx
```

### SSL Certificate Issues

```bash
# Check certificate status
sudo certbot certificates

# Force renewal
sudo certbot renew --force-renewal

# Check Nginx SSL config
sudo nginx -t
```

### Database Connection Issues

```bash
# Test Supabase connection
curl -X GET "https://your-project.supabase.co/rest/v1/" \
  -H "apikey: your-anon-key" \
  -H "Authorization: Bearer your-anon-key"

# Check environment variables
cat .env.local | grep SUPABASE
```

### High Memory Usage

```bash
# Check memory
free -h

# Check PM2 memory
pm2 monit

# Restart application
pm2 restart habitos

# If persistent, increase swap
sudo fallocate -l 4G /swapfile2
sudo chmod 600 /swapfile2
sudo mkswap /swapfile2
sudo swapon /swapfile2
```

### Firewall Issues

```bash
# Check UFW status
sudo ufw status verbose

# Check Oracle Cloud security list
# Go to: Networking > VCN > Security Lists

# Test port connectivity
nc -zv YOUR_IP 443
```

---

## Quick Reference Commands

```bash
# Application
pm2 status                    # Check app status
pm2 logs habitos             # View logs
pm2 restart habitos          # Restart app
pm2 reload habitos           # Zero-downtime reload

# Nginx
sudo nginx -t                 # Test config
sudo systemctl reload nginx   # Reload config
sudo systemctl restart nginx  # Restart Nginx

# SSL
sudo certbot renew           # Renew certificates

# System
htop                         # Monitor resources
df -h                        # Check disk space
free -h                      # Check memory

# Logs
tail -f ~/logs/habitos-combined.log
sudo tail -f /var/log/nginx/habitos_error.log

# Deploy
~/scripts/deploy.sh          # Run deployment
```

---

## Security Checklist

- [ ] SSH key authentication only (no passwords)
- [ ] UFW firewall enabled
- [ ] Fail2Ban configured
- [ ] SSL/TLS enabled
- [ ] Security headers configured in Nginx
- [ ] Environment variables secured (chmod 600)
- [ ] Automatic security updates enabled
- [ ] Supabase RLS policies verified
- [ ] Rate limiting configured
- [ ] Regular backups scheduled

---

## Performance Checklist

- [ ] PM2 cluster mode enabled
- [ ] Nginx gzip compression enabled
- [ ] Static file caching configured
- [ ] Swap configured for low-memory VMs
- [ ] Database indexes verified
- [ ] CDN configured (optional)

---

**Deployment Complete!** 🎉

Your Daily Habit OS is now running in production on Oracle Cloud.

For support, check:
- Application logs: `pm2 logs habitos`
- Nginx logs: `/var/log/nginx/habitos_*.log`
- System logs: `journalctl -xe`
