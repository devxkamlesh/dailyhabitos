# Deploy Daily Habit OS to Google Cloud Platform (GCP)

**Production-Ready Deployment Guide**

> Complete guide for deploying Daily Habit OS to Google Cloud Platform with best practices for security, performance, and reliability.

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [GCP VM Setup](#step-1-gcp-vm-setup)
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
- Google Cloud account with billing enabled
- Supabase project (database)
- Domain name (recommended for SSL)
- GitHub account (for code deployment)

### GCP Free Tier Resources

Google Cloud provides **Always Free resources** with usage limits:

| Resource | Always Free Limit |
|----------|-------------------|
| **Compute Engine (e2-micro)** | 1 instance (US regions) |
| **e2-micro Specs** | 0.25-2 vCPU, 1 GB RAM |
| **Standard Persistent Disk** | 30 GB |
| **Snapshots** | 5 GB |
| **Outbound Data** | 1 GB/month (NA to all) |
| **Cloud Storage** | 5 GB |
| **Cloud Functions** | 2M invocations/month |

### VM Configuration Options

| Config | vCPUs | RAM | Storage | Monthly Cost | Best For |
|--------|-------|-----|---------|--------------|----------|
| **e2-micro (Free)** | 0.25-2 | 1 GB | 30 GB | $0 | Testing, < 100 users |
| **e2-small** | 2 | 2 GB | 50 GB | ~$13 | Small production, 100-500 users |
| **e2-medium** | 2 | 4 GB | 100 GB | ~$27 | Production, 500-2,000 users |
| **e2-standard-2** | 2 | 8 GB | 100 GB | ~$49 | Scale, 2,000-10,000 users |

> 💡 **Tip**: Start with e2-micro (free) for testing, then upgrade based on usage.

---

## Step 1: GCP VM Setup

### 1.1 Create Compute Engine Instance

1. Log into [Google Cloud Console](https://console.cloud.google.com)
2. Navigate to **Compute Engine > VM instances > Create Instance**
3. Configure:
   - **Name**: `habitos-production`
   - **Region**: `us-west1` (Oregon) or `us-central1` (Iowa) or `us-east1` (South Carolina) - for free tier
   - **Zone**: Any zone in selected region
   - **Machine configuration**:
     - **Series**: E2
     - **Machine type**: e2-micro (free tier) or e2-small/medium
   - **Boot disk**:
     - **Operating System**: Ubuntu
     - **Version**: Ubuntu 22.04 LTS
     - **Boot disk type**: Standard persistent disk
     - **Size**: 30 GB (free tier) or more
   - **Firewall**:
     - ✅ Allow HTTP traffic
     - ✅ Allow HTTPS traffic

```bash
# Alternative: Create via gcloud CLI
gcloud compute instances create habitos-production \
  --zone=us-west1-b \
  --machine-type=e2-micro \
  --image-family=ubuntu-2204-lts \
  --image-project=ubuntu-os-cloud \
  --boot-disk-size=30GB \
  --boot-disk-type=pd-standard \
  --tags=http-server,https-server
```

### 1.2 Configure Firewall Rules

```bash
# Create firewall rules (if not already created)
gcloud compute firewall-rules create allow-http \
  --allow tcp:80 \
  --target-tags http-server \
  --description="Allow HTTP traffic"

gcloud compute firewall-rules create allow-https \
  --allow tcp:443 \
  --target-tags https-server \
  --description="Allow HTTPS traffic"
```

### 1.3 Reserve Static IP (Recommended)

```bash
# Reserve static external IP
gcloud compute addresses create habitos-ip --region=us-west1

# Get the IP address
gcloud compute addresses describe habitos-ip --region=us-west1

# Attach to instance
gcloud compute instances delete-access-config habitos-production \
  --access-config-name="External NAT" --zone=us-west1-b

gcloud compute instances add-access-config habitos-production \
  --access-config-name="External NAT" \
  --address=RESERVED_IP_ADDRESS \
  --zone=us-west1-b
```

### 1.4 Connect to VM

```bash
# Connect via gcloud (easiest)
gcloud compute ssh habitos-production --zone=us-west1-b

# Or via SSH with key
ssh -i ~/.ssh/google_compute_engine USERNAME@EXTERNAL_IP

# Verify connection
whoami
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

### 2.4 Configure Swap (For e2-micro with 1GB RAM)

```bash
# Create 2GB swap file
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile

# Make permanent
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab

# Optimize swap usage
sudo sysctl vm.swappiness=10
sudo sysctl vm.vfs_cache_pressure=50
echo 'vm.swappiness=10' | sudo tee -a /etc/sysctl.conf
echo 'vm.vfs_cache_pressure=50' | sudo tee -a /etc/sysctl.conf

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

### 3.5 Configure GCP OS Login (Optional but Recommended)

```bash
# Enable OS Login for better security
gcloud compute instances add-metadata habitos-production \
  --metadata enable-oslogin=TRUE \
  --zone=us-west1-b

# Grant OS Login role to your user
gcloud compute os-login ssh-keys add \
  --key-file=~/.ssh/id_rsa.pub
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
# Exit to main user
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

# Reload Nginx
sudo systemctl reload nginx
```

### 5.5 Auto-Renew SSL

```bash
# Test renewal
sudo certbot renew --dry-run

# Certbot auto-creates a systemd timer for renewal
sudo systemctl status certbot.timer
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
    instances: 1,  // Use 1 for e2-micro, 'max' for larger instances
    exec_mode: 'cluster',
    autorestart: true,
    watch: false,
    max_memory_restart: '400M',  // Lower for e2-micro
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

# Setup PM2 startup script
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
# Run each migration file in order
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

### 8.2 GCP Cloud Monitoring (Optional)

```bash
# Install Ops Agent for better monitoring
curl -sSO https://dl.google.com/cloudagents/add-google-cloud-ops-agent-repo.sh
sudo bash add-google-cloud-ops-agent-repo.sh --also-install

# Configure agent
sudo nano /etc/google-cloud-ops-agent/config.yaml
```

Add:
```yaml
logging:
  receivers:
    syslog:
      type: files
      include_paths:
        - /var/log/syslog
    nginx:
      type: files
      include_paths:
        - /var/log/nginx/habitos_*.log
    app:
      type: files
      include_paths:
        - /home/habitos/logs/*.log
  service:
    pipelines:
      default_pipeline:
        receivers: [syslog, nginx, app]

metrics:
  receivers:
    hostmetrics:
      type: hostmetrics
      collection_interval: 60s
  service:
    pipelines:
      default_pipeline:
        receivers: [hostmetrics]
```

```bash
# Restart agent
sudo systemctl restart google-cloud-ops-agent
```

### 8.3 System Monitoring with htop

```bash
# Install htop
sudo apt install -y htop

# Run htop
htop
```

### 8.4 Setup Uptime Monitoring

Use GCP Cloud Monitoring or external services:
- [UptimeRobot](https://uptimerobot.com) (Free)
- [Better Uptime](https://betteruptime.com)
- GCP Uptime Checks (in Cloud Monitoring)

Configure to monitor: `https://yourdomain.com/api/health`

---

## Step 9: Backup Strategy

### 9.1 Application Backup Script

```bash
# Create backup script
sudo su - habitos
mkdir -p ~/scripts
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

# Backup .env.local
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
mkdir -p ~/backups

# Add to crontab (daily at 2 AM)
crontab -e
# Add: 0 2 * * * /home/habitos/scripts/backup.sh >> /home/habitos/logs/backup.log 2>&1
```

### 9.2 GCP Persistent Disk Snapshots

```bash
# Create snapshot schedule (via gcloud)
gcloud compute resource-policies create snapshot-schedule habitos-daily \
  --region=us-west1 \
  --max-retention-days=7 \
  --on-source-disk-delete=keep-auto-snapshots \
  --daily-schedule \
  --start-time=02:00

# Attach schedule to disk
gcloud compute disks add-resource-policies habitos-production \
  --resource-policies=habitos-daily \
  --zone=us-west1-b
```

### 9.3 Database Backup

Supabase handles database backups automatically:
- **Free Tier**: 7-day backup retention
- **Pro Tier**: 30-day backup retention with point-in-time recovery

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
# Update packages
sudo apt update && sudo apt upgrade -y

# Reboot if kernel updated
sudo reboot
```

### 10.3 Deployment Script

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

# Check memory usage (important for e2-micro)
free -h

# Rebuild application
rm -rf .next node_modules
npm ci --production=false
npm run build
pm2 restart habitos
```

### Out of Memory (e2-micro)

```bash
# Check memory
free -h

# Increase swap
sudo fallocate -l 4G /swapfile2
sudo chmod 600 /swapfile2
sudo mkswap /swapfile2
sudo swapon /swapfile2

# Or upgrade instance
gcloud compute instances stop habitos-production --zone=us-west1-b
gcloud compute instances set-machine-type habitos-production \
  --machine-type=e2-small \
  --zone=us-west1-b
gcloud compute instances start habitos-production --zone=us-west1-b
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

### GCP Firewall Issues

```bash
# Check firewall rules
gcloud compute firewall-rules list

# Test connectivity
nc -zv YOUR_IP 443

# Check instance tags
gcloud compute instances describe habitos-production \
  --zone=us-west1-b \
  --format="get(tags.items)"
```

---

## GCP-Specific Features

### Cost Optimization

```bash
# Check current costs
gcloud billing accounts list
gcloud billing projects describe PROJECT_ID

# Set budget alerts in GCP Console:
# Billing > Budgets & alerts > Create Budget
```

### Auto-Scaling (For larger deployments)

```bash
# Create instance template
gcloud compute instance-templates create habitos-template \
  --machine-type=e2-small \
  --image-family=ubuntu-2204-lts \
  --image-project=ubuntu-os-cloud \
  --boot-disk-size=50GB \
  --tags=http-server,https-server

# Create managed instance group
gcloud compute instance-groups managed create habitos-group \
  --base-instance-name=habitos \
  --template=habitos-template \
  --size=2 \
  --zone=us-west1-b

# Configure autoscaling
gcloud compute instance-groups managed set-autoscaling habitos-group \
  --max-num-replicas=5 \
  --min-num-replicas=2 \
  --target-cpu-utilization=0.6 \
  --zone=us-west1-b
```

### Load Balancer Setup

```bash
# Create health check
gcloud compute health-checks create http habitos-health \
  --port=80 \
  --request-path=/api/health

# Create backend service
gcloud compute backend-services create habitos-backend \
  --protocol=HTTP \
  --health-checks=habitos-health \
  --global

# Add instance group to backend
gcloud compute backend-services add-backend habitos-backend \
  --instance-group=habitos-group \
  --instance-group-zone=us-west1-b \
  --global

# Create URL map
gcloud compute url-maps create habitos-lb \
  --default-service=habitos-backend

# Create target proxy
gcloud compute target-http-proxies create habitos-proxy \
  --url-map=habitos-lb

# Create forwarding rule
gcloud compute forwarding-rules create habitos-rule \
  --global \
  --target-http-proxy=habitos-proxy \
  --ports=80
```

---

## Quick Reference Commands

```bash
# GCP Instance Management
gcloud compute instances list
gcloud compute instances start habitos-production --zone=us-west1-b
gcloud compute instances stop habitos-production --zone=us-west1-b
gcloud compute instances reset habitos-production --zone=us-west1-b
gcloud compute ssh habitos-production --zone=us-west1-b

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

# GCP Monitoring
gcloud compute instances get-serial-port-output habitos-production --zone=us-west1-b
gcloud logging read "resource.type=gce_instance AND resource.labels.instance_id=INSTANCE_ID" --limit 50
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
- [ ] GCP firewall rules configured
- [ ] OS Login enabled (optional)
- [ ] IAM roles properly configured

---

## Performance Checklist

- [ ] PM2 cluster mode enabled (for larger instances)
- [ ] Nginx gzip compression enabled
- [ ] Static file caching configured
- [ ] Swap configured for low-memory VMs
- [ ] Database indexes verified
- [ ] CDN configured (optional)
- [ ] GCP Cloud CDN enabled (optional)
- [ ] Persistent disk snapshots scheduled

---

## Cost Optimization Tips

### Free Tier Usage
- Use **e2-micro** in eligible regions (us-west1, us-central1, us-east1)
- Stay within 30 GB standard persistent disk
- Monitor outbound data transfer (1 GB/month free)
- Use Cloud Storage for static assets (5 GB free)

### Cost Monitoring
```bash
# Set up budget alerts
gcloud billing budgets create \
  --billing-account=BILLING_ACCOUNT_ID \
  --display-name="Habitos Monthly Budget" \
  --budget-amount=10USD \
  --threshold-rule=percent=50 \
  --threshold-rule=percent=90 \
  --threshold-rule=percent=100
```

### Reduce Costs
- Use preemptible VMs for non-critical workloads (up to 80% cheaper)
- Schedule instance stop/start for development environments
- Use committed use discounts for production (up to 57% off)
- Enable sustained use discounts (automatic)

```bash
# Stop instance during off-hours (example: stop at night)
# Add to crontab on local machine or use Cloud Scheduler
0 22 * * * gcloud compute instances stop habitos-production --zone=us-west1-b
0 6 * * * gcloud compute instances start habitos-production --zone=us-west1-b
```

---

## Comparison: GCP vs Oracle Cloud

| Feature | GCP Free Tier | Oracle Cloud Free Tier |
|---------|---------------|------------------------|
| **Compute** | 1x e2-micro (1GB RAM) | 4x ARM OCPUs (24GB RAM) |
| **Storage** | 30 GB | 200 GB |
| **Outbound Data** | 1 GB/month | 10 TB/month |
| **Load Balancer** | Not free | 1 free (10 Mbps) |
| **Best For** | Testing, small apps | Production, scaling |
| **Ease of Use** | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ |
| **Performance** | Good | Excellent (ARM) |
| **Monitoring** | Excellent (Cloud Monitoring) | Basic |

**Recommendation**:
- **GCP**: Better for beginners, excellent monitoring, easier setup
- **Oracle Cloud**: Better for production, more resources, cost-effective at scale

---

## Migration from Oracle Cloud to GCP

If you're migrating from Oracle Cloud:

```bash
# 1. Export data from Oracle Cloud VM
ssh oracle-vm
cd ~/apps/daily-habit-os
tar -czf ~/habitos-backup.tar.gz .env.local ecosystem.config.js

# 2. Transfer to GCP VM
scp oracle-vm:~/habitos-backup.tar.gz .
scp habitos-backup.tar.gz gcp-vm:~/

# 3. Extract on GCP VM
ssh gcp-vm
cd ~/apps/daily-habit-os
tar -xzf ~/habitos-backup.tar.gz

# 4. Update DNS to point to new GCP IP
# Update A record in your domain registrar

# 5. Test and verify
curl https://yourdomain.com/api/health
```

---

**Deployment Complete!** 🎉

Your Daily Habit OS is now running in production on Google Cloud Platform.

For support, check:
- Application logs: `pm2 logs habitos`
- Nginx logs: `/var/log/nginx/habitos_*.log`
- System logs: `journalctl -xe`
- GCP logs: Cloud Console > Logging

**Next Steps**:
1. Set up monitoring alerts
2. Configure automated backups
3. Test SSL certificate renewal
4. Set up budget alerts
5. Configure Cloud CDN (optional)
6. Enable Cloud Armor for DDoS protection (optional)

---

## Additional Resources

- [GCP Compute Engine Documentation](https://cloud.google.com/compute/docs)
- [GCP Free Tier](https://cloud.google.com/free)
- [GCP Pricing Calculator](https://cloud.google.com/products/calculator)
- [Next.js Deployment](https://nextjs.org/docs/deployment)
- [PM2 Documentation](https://pm2.keymetrics.io/docs)
- [Nginx Documentation](https://nginx.org/en/docs/)
- [Let's Encrypt Documentation](https://letsencrypt.org/docs/)

---

**Questions or Issues?**

Check the [Troubleshooting](#troubleshooting) section or open an issue on GitHub.
