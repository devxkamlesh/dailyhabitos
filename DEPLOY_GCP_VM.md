# Deploy Daily Habit OS to Google Cloud VM

**Quick deployment guide for testing on GCP VM**

---

## Prerequisites

- Google Cloud VM with Ubuntu 22.04+
- Node.js 18+ installed
- Git installed
- Domain or VM's external IP

---

## Step 1: Push to GitHub

```bash
# In your local machine
cd daily-habit-os

# Add all changes
git add .

# Commit
git commit -m "feat: add ban system, admin panel, data model docs"

# Push to GitHub
git push origin main
```

---

## Step 2: Connect to GCP VM

```bash
# SSH into your VM
gcloud compute ssh YOUR_VM_NAME --zone=YOUR_ZONE

# Or use external IP
ssh username@YOUR_VM_EXTERNAL_IP
```

---

## Step 3: Install Dependencies on VM

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 18+
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Verify
node -v  # Should be 18+
npm -v

# Install PM2 for process management
sudo npm install -g pm2
```

---

## Step 4: Clone & Setup Project

```bash
# Clone your repo
git clone https://github.com/YOUR_USERNAME/daily-habit-os.git
cd daily-habit-os

# Install dependencies
npm install

# Create .env.local file
nano .env.local
```

---

## Step 5: Environment Variables

Add these to `.env.local`:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# App URL (use VM's external IP or domain)
NEXT_PUBLIC_APP_URL=http://YOUR_VM_IP:3000

# Optional: Payment (if using)
RAZORPAY_KEY_ID=your-key
RAZORPAY_KEY_SECRET=your-secret
```

Save: `Ctrl+X`, then `Y`, then `Enter`

---

## Step 6: Build & Run

```bash
# Build the app
npm run build

# Start with PM2 (production)
pm2 start npm --name "habitos" -- start

# Or run directly (for testing)
npm start
```

---

## Step 7: Configure Firewall

```bash
# Allow port 3000
sudo ufw allow 3000

# Or in GCP Console:
# VPC Network > Firewall > Create Rule
# - Name: allow-3000
# - Targets: All instances
# - Source: 0.0.0.0/0
# - Protocols: tcp:3000
```

---

## Step 8: Access Your App

Open in browser:
```
http://YOUR_VM_EXTERNAL_IP:3000
```

---

## Quick Commands Reference

```bash
# View logs
pm2 logs habitos

# Restart app
pm2 restart habitos

# Stop app
pm2 stop habitos

# Check status
pm2 status

# Pull latest changes
git pull origin main
npm install
npm run build
pm2 restart habitos
```

---

## Optional: Nginx Reverse Proxy (Port 80)

```bash
# Install Nginx
sudo apt install nginx -y

# Create config
sudo nano /etc/nginx/sites-available/habitos

# Add:
server {
    listen 80;
    server_name YOUR_VM_IP;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}

# Enable site
sudo ln -s /etc/nginx/sites-available/habitos /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx

# Allow port 80
sudo ufw allow 80
```

Now access: `http://YOUR_VM_IP` (no port needed)

---

## Troubleshooting

### App not starting
```bash
# Check logs
pm2 logs habitos --lines 50

# Check if port is in use
sudo lsof -i :3000
```

### Build fails
```bash
# Clear cache and rebuild
rm -rf .next node_modules
npm install
npm run build
```

### Can't connect from browser
1. Check firewall rules in GCP Console
2. Verify VM has external IP
3. Check if app is running: `pm2 status`

---

## Update Supabase URL in Auth Settings

In Supabase Dashboard:
1. Go to Authentication > URL Configuration
2. Add your VM URL to:
   - Site URL: `http://YOUR_VM_IP:3000`
   - Redirect URLs: `http://YOUR_VM_IP:3000/**`

---

**Total setup time: ~15-20 minutes**
