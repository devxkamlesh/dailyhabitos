# GCP India Deployment Guide

**Optimized for 10,000 concurrent users on Indian servers**

---

## Recommended GCP Specs for 10K Users

### VM Configuration

| Component | Specification | Reason |
|-----------|--------------|--------|
| **Region** | `asia-south1` (Mumbai) | Lowest latency for Indian users |
| **Zone** | `asia-south1-a` or `asia-south1-b` | High availability |
| **Machine Type** | `e2-standard-4` | 4 vCPU, 16 GB RAM |
| **Boot Disk** | 50 GB SSD (`pd-ssd`) | Fast I/O for Next.js |
| **OS** | Ubuntu 22.04 LTS | Stable, well-supported |

### Cost Estimate (Monthly)
- e2-standard-4: ~$97/month
- 50GB SSD: ~$8.50/month
- Network egress: ~$10-20/month
- **Total: ~$115-125/month**

### Alternative Specs

**Budget Option (5K users):**
- `e2-standard-2` (2 vCPU, 8 GB RAM) - ~$49/month

**High Performance (20K+ users):**
- `e2-standard-8` (8 vCPU, 32 GB RAM) - ~$194/month

---

## Step 1: Create GCP VM

### Via Console
1. Go to [GCP Console](https://console.cloud.google.com/compute/instances)
2. Click **Create Instance**
3. Configure:
   - Name: `habitos-prod`
   - Region: `asia-south1 (Mumbai)`
   - Zone: `asia-south1-a`
   - Machine type: `e2-standard-4`
   - Boot disk: Ubuntu 22.04 LTS, 50GB SSD
   - Firewall: Allow HTTP & HTTPS

### Via gcloud CLI
```bash
gcloud compute instances create habitos-prod \
  --zone=asia-south1-a \
  --machine-type=e2-standard-4 \
  --image-family=ubuntu-2204-lts \
  --image-project=ubuntu-os-cloud \
  --boot-disk-size=50GB \
  --boot-disk-type=pd-ssd \
  --tags=http-server,https-server
```

---

## Step 2: Configure Firewall Rules

```bash
# Allow port 3000 (Next.js)
gcloud compute firewall-rules create allow-nextjs \
  --allow tcp:3000 \
  --target-tags=http-server \
  --description="Allow Next.js port"

# Allow port 80 (HTTP)
gcloud compute firewall-rules create allow-http \
  --allow tcp:80 \
  --target-tags=http-server

# Allow port 443 (HTTPS)
gcloud compute firewall-rules create allow-https \
  --allow tcp:443 \
  --target-tags=https-server
```

---

## Step 3: Install Dependencies

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 20 (LTS)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Verify installation
node -v  # Should show v20.x
npm -v

# Install PM2 globally
sudo npm install -g pm2

# Install Nginx
sudo apt install -y nginx

# Install Git
sudo apt install -y git
```

---

## Step 4: Configure PM2 (Process Manager)

Create PM2 ecosystem file:
```javascript
module.exports = {
  apps: [{
    name: 'habitos',
    script: 'npm',
    args: 'start',
    cwd: '/home/YOUR_USERNAME/dailyhabitos',
    instances: 'max',  // Use all CPU cores
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    max_memory_restart: '1G',
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_file: './logs/combined.log',
    time: true
  }]
}
```

---

## Step 5: Configure Nginx (Reverse Proxy)

```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;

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
        proxy_read_timeout 86400;
    }
}
```

---

## Step 6: Setup SSL (HTTPS)

```bash
# Install Certbot
sudo apt install -y certbot python3-certbot-nginx

# Get SSL certificate
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# Auto-renewal is set up automatically
sudo certbot renew --dry-run
```

---

## Performance Optimizations for 10K Users

### 1. Enable Swap Memory
```bash
sudo fallocate -l 4G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

### 2. Optimize Node.js
```bash
export NODE_OPTIONS="--max-old-space-size=4096"
```

### 3. Nginx Optimizations
```nginx
worker_processes auto;
worker_connections 4096;

http {
    keepalive_timeout 65;
    client_max_body_size 10M;
    
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml;
}
```

---

## Monitoring & Maintenance

### Check Application Status
```bash
pm2 status
pm2 logs habitos --lines 100
pm2 monit
```

### Update Application
```bash
cd ~/dailyhabitos
git pull origin main
npm install
npm run build
pm2 restart habitos
```

---

## Quick Reference Commands

```bash
# Application
pm2 start habitos
pm2 stop habitos
pm2 restart habitos
pm2 logs habitos

# Nginx
sudo systemctl start nginx
sudo systemctl stop nginx
sudo systemctl restart nginx

# System
sudo reboot
sudo shutdown -h now
```

---

**Estimated Setup Time: 30-45 minutes**
