# Deploy Daily Habit OS - India Region Guide

**Optimized Deployment for Indian Users**

> Complete guide for deploying Daily Habit OS with lowest latency for Indian users, covering all major cloud providers with India regions.

---

## Table of Contents

1. [Cloud Provider Comparison - India](#cloud-provider-comparison---india)
2. [Recommended: Oracle Cloud Mumbai](#recommended-oracle-cloud-mumbai)
3. [Alternative: AWS Mumbai](#alternative-aws-mumbai)
4. [Alternative: Azure India](#alternative-azure-india)
5. [Alternative: GCP Mumbai](#alternative-gcp-mumbai)
6. [Indian VPS Providers](#indian-vps-providers)
7. [Domain & DNS Setup](#domain--dns-setup)
8. [Payment Gateway Integration](#payment-gateway-integration)
9. [Compliance & Legal](#compliance--legal)

---

## Cloud Provider Comparison - India

### India Region Availability

| Provider | India Regions | Latency (Mumbai) | Free Tier in India |
|----------|---------------|------------------|-------------------|
| **Oracle Cloud** | Mumbai, Hyderabad | 5-15ms | ✅ Yes (Full) |
| **AWS** | Mumbai, Hyderabad | 5-15ms | ✅ Yes (12 months) |
| **Azure** | Mumbai, Pune, Chennai | 5-20ms | ✅ Yes (12 months) |
| **GCP** | Mumbai, Delhi | 5-15ms | ✅ Yes (Always Free) |
| **DigitalOcean** | Bangalore | 10-20ms | ❌ No |
| **Linode** | Mumbai | 10-20ms | ❌ No |

### Cost Comparison (India Regions)

| Provider | Free Tier | Entry Paid | Mid-Tier | Data Transfer |
|----------|-----------|------------|----------|---------------|
| **Oracle Cloud** | 4 OCPU, 24GB | ₹0/month | ₹2,500/month | 10TB free |
| **AWS** | 1 vCPU, 1GB | ₹700/month | ₹4,000/month | ₹7.5/GB |
| **Azure** | 1 vCPU, 1GB | ₹1,100/month | ₹4,500/month | ₹6.7/GB |
| **GCP** | 1 vCPU, 1GB | ₹600/month | ₹3,500/month | ₹9.5/GB |

### Winner: 🏆 Oracle Cloud Mumbai

**Why Oracle Cloud for India:**
- ✅ 2 India regions (Mumbai + Hyderabad)
- ✅ Free tier works in India (4 OCPUs, 24GB RAM)
- ✅ 10TB free outbound data (huge savings)
- ✅ ARM instances available (better performance)
- ✅ Lowest latency for Indian users
- ✅ No credit card required for free tier

---

## Recommended: Oracle Cloud Mumbai

### Step 1: Create Oracle Cloud Account

1. Go to [Oracle Cloud](https://www.oracle.com/cloud/free/)
2. Sign up with Indian address
3. Select **India South (Mumbai)** or **India West (Hyderabad)** as home region
4. Verify with Indian phone number

### Step 2: Create VM Instance

```bash
# Using OCI CLI (after setup)
oci compute instance launch \
  --availability-domain "AP-MUMBAI-1-AD-1" \
  --compartment-id $COMPARTMENT_ID \
  --shape "VM.Standard.A1.Flex" \
  --shape-config '{"ocpus": 4, "memoryInGBs": 24}' \
  --image-id $UBUNTU_IMAGE_ID \
  --subnet-id $SUBNET_ID \
  --display-name "habitos-india"
```

**Or via Console:**
1. Go to Compute > Instances > Create Instance
2. Name: `habitos-india`
3. Placement: **AP-MUMBAI-1** (Mumbai) or **AP-HYDERABAD-1**
4. Image: Ubuntu 22.04
5. Shape: VM.Standard.A1.Flex (4 OCPUs, 24GB RAM) - **FREE**
6. Networking: Create new VCN or use existing
7. Add SSH key
8. Create

### Step 3: Configure Security List

```bash
# Allow HTTP/HTTPS
# In OCI Console: Networking > Virtual Cloud Networks > Security Lists

# Ingress Rules:
# - Port 22 (SSH) - Your IP only
# - Port 80 (HTTP) - 0.0.0.0/0
# - Port 443 (HTTPS) - 0.0.0.0/0
```

### Step 4: Connect and Setup

```bash
# Connect to instance
ssh -i ~/.ssh/oracle_key ubuntu@<PUBLIC_IP>

# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Install PM2
sudo npm install -g pm2

# Install Nginx
sudo apt install -y nginx certbot python3-certbot-nginx
```

### Step 5: Deploy Application

```bash
# Clone repository
cd ~
git clone https://github.com/YOUR_USERNAME/daily-habit-os.git
cd daily-habit-os

# Install dependencies
npm ci

# Create environment file
nano .env.local
```

**Environment Configuration:**
```env
NODE_ENV=production
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
NEXT_PUBLIC_APP_URL=https://yourdomain.in

# Razorpay (Indian Payment Gateway)
RAZORPAY_KEY_ID=rzp_live_xxxxxxxxxxxx
RAZORPAY_KEY_SECRET=your_secret
NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_live_xxxxxxxxxxxx
```

```bash
# Build application
npm run build

# Start with PM2
pm2 start npm --name "habitos" -- start
pm2 save
pm2 startup
```

### Step 6: Configure Nginx

```bash
sudo nano /etc/nginx/sites-available/habitos
```

```nginx
server {
    listen 80;
    server_name yourdomain.in www.yourdomain.in;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
# Enable site
sudo ln -s /etc/nginx/sites-available/habitos /etc/nginx/sites-enabled/
sudo rm /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx

# Get SSL certificate
sudo certbot --nginx -d yourdomain.in -d www.yourdomain.in
```

### Oracle Cloud India - Free Tier Summary

| Resource | Free Limit | Monthly Value |
|----------|------------|---------------|
| ARM Compute | 4 OCPUs, 24GB RAM | ₹10,000+ |
| Block Storage | 200 GB | ₹500 |
| Object Storage | 10 GB | ₹25 |
| Outbound Data | 10 TB | ₹75,000+ |
| Load Balancer | 1 (10 Mbps) | ₹1,500 |
| **Total** | | **₹87,000+/month** |

---

## Alternative: AWS Mumbai

### AWS India Regions
- **ap-south-1**: Mumbai (Primary)
- **ap-south-2**: Hyderabad (New)

### Setup EC2 Instance

```bash
# Using AWS CLI
aws ec2 run-instances \
  --region ap-south-1 \
  --image-id ami-0f5ee92e2d63afc18 \
  --instance-type t2.micro \
  --key-name your-key \
  --security-group-ids sg-xxxxxxxx \
  --subnet-id subnet-xxxxxxxx \
  --tag-specifications 'ResourceType=instance,Tags=[{Key=Name,Value=habitos-india}]'
```

### AWS India Pricing

| Instance | vCPU | RAM | Price (Mumbai) |
|----------|------|-----|----------------|
| t2.micro | 1 | 1 GB | Free (12 months) |
| t3.micro | 2 | 1 GB | ₹700/month |
| t3.small | 2 | 2 GB | ₹1,400/month |
| t3.medium | 2 | 4 GB | ₹2,800/month |

### AWS Free Tier Limits (India)
- 750 hours/month EC2 t2.micro
- 30 GB EBS storage
- 15 GB data transfer out
- 750 hours RDS db.t2.micro
- 5 GB S3 storage

---

## Alternative: Azure India

### Azure India Regions
- **Central India**: Pune
- **South India**: Chennai
- **West India**: Mumbai

### Setup Azure VM

```bash
# Using Azure CLI
az vm create \
  --resource-group habitos-rg \
  --name habitos-india \
  --location centralindia \
  --image Ubuntu2204 \
  --size Standard_B1s \
  --admin-username azureuser \
  --generate-ssh-keys
```

### Azure India Pricing

| Size | vCPU | RAM | Price (Central India) |
|------|------|-----|----------------------|
| B1S | 1 | 1 GB | Free (12 months) |
| B1MS | 1 | 2 GB | ₹1,100/month |
| B2S | 2 | 4 GB | ₹2,200/month |
| B2MS | 2 | 8 GB | ₹4,400/month |

---

## Alternative: GCP Mumbai

### GCP India Regions
- **asia-south1**: Mumbai
- **asia-south2**: Delhi

### Setup GCP Instance

```bash
# Using gcloud CLI
gcloud compute instances create habitos-india \
  --zone=asia-south1-a \
  --machine-type=e2-micro \
  --image-family=ubuntu-2204-lts \
  --image-project=ubuntu-os-cloud \
  --boot-disk-size=30GB
```

### GCP India Pricing

| Machine Type | vCPU | RAM | Price (Mumbai) |
|--------------|------|-----|----------------|
| e2-micro | 0.25-2 | 1 GB | Free (Always) |
| e2-small | 2 | 2 GB | ₹1,100/month |
| e2-medium | 2 | 4 GB | ₹2,200/month |
| e2-standard-2 | 2 | 8 GB | ₹4,000/month |

**Note:** GCP free tier e2-micro only available in US regions. For India, you'll need to pay.

---

## Indian VPS Providers

### Local Alternatives (No Free Tier)

| Provider | Location | Cheapest Plan | Specs |
|----------|----------|---------------|-------|
| **DigitalOcean** | Bangalore | ₹400/month | 1 vCPU, 1GB, 25GB |
| **Linode** | Mumbai | ₹400/month | 1 vCPU, 1GB, 25GB |
| **Vultr** | Mumbai, Delhi | ₹420/month | 1 vCPU, 1GB, 25GB |
| **Hostinger** | Mumbai | ₹250/month | 1 vCPU, 1GB, 20GB |
| **MilesWeb** | Mumbai | ₹350/month | 1 vCPU, 1GB, 20GB |

### When to Use Local VPS
- Need simple billing in INR
- Want local support
- Don't need free tier
- Prefer simpler setup

---

## Domain & DNS Setup

### Indian Domain Registrars

| Registrar | .in Domain | .com Domain | DNS |
|-----------|------------|-------------|-----|
| **GoDaddy India** | ₹149/year | ₹899/year | Free |
| **BigRock** | ₹99/year | ₹699/year | Free |
| **Hostinger** | ₹99/year | ₹749/year | Free |
| **Namecheap** | ₹199/year | ₹799/year | Free |

### Recommended: Cloudflare DNS (Free)

```bash
# 1. Register domain at any registrar
# 2. Add site to Cloudflare (free plan)
# 3. Update nameservers at registrar to Cloudflare
# 4. Configure DNS records in Cloudflare:

# A Record
Type: A
Name: @
Content: YOUR_SERVER_IP
Proxy: Yes (orange cloud)

# CNAME for www
Type: CNAME
Name: www
Content: yourdomain.in
Proxy: Yes
```

### Cloudflare Benefits (Free)
- ✅ Free SSL/TLS
- ✅ DDoS protection
- ✅ CDN with Indian edge servers
- ✅ Page rules and caching
- ✅ Analytics

---

## Payment Gateway Integration

### Razorpay (Recommended for India)

**Why Razorpay:**
- ✅ Indian company (easy KYC)
- ✅ UPI, Cards, Netbanking, Wallets
- ✅ 2% transaction fee
- ✅ Easy integration
- ✅ INR settlements

**Setup:**
1. Sign up at [Razorpay Dashboard](https://dashboard.razorpay.com)
2. Complete KYC with:
   - PAN Card
   - GST Number (optional)
   - Bank Account
   - Business documents

**Environment Variables:**
```env
RAZORPAY_KEY_ID=rzp_live_xxxxxxxxxxxx
RAZORPAY_KEY_SECRET=your_secret_key
NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_live_xxxxxxxxxxxx
RAZORPAY_WEBHOOK_SECRET=whsec_xxxxxxxx
```

### Alternative: Cashfree

**Pricing:** 1.9% + ₹3 per transaction

```env
CASHFREE_APP_ID=your_app_id
CASHFREE_SECRET_KEY=your_secret_key
```

### Alternative: PayU India

**Pricing:** 2% per transaction

```env
PAYU_MERCHANT_KEY=your_merchant_key
PAYU_MERCHANT_SALT=your_salt
```

---

## Compliance & Legal

### Data Localization

India's data protection laws may require:
- User data stored in India
- Payment data processed in India
- Consent for data collection

**Supabase Note:** Supabase doesn't have India region yet. Options:
1. Use Supabase (Singapore region - closest)
2. Self-host PostgreSQL on Oracle Cloud Mumbai
3. Use AWS RDS Mumbai

### GST Compliance

If revenue > ₹20 lakhs/year:
- Register for GST
- Charge 18% GST on subscriptions
- File monthly/quarterly returns

### Privacy Policy Requirements

Include in your privacy policy:
- Data collection practices
- Third-party services used
- User rights (access, deletion)
- Contact information
- Grievance officer details

---

## Quick Start - Oracle Cloud Mumbai

```bash
# 1. Create Oracle Cloud account (India)
# 2. Create VM.Standard.A1.Flex (4 OCPU, 24GB) in Mumbai

# 3. Connect and setup
ssh ubuntu@<IP>

# 4. One-line setup script
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash - && \
sudo apt install -y nodejs nginx certbot python3-certbot-nginx && \
sudo npm install -g pm2

# 5. Clone and deploy
git clone https://github.com/YOUR_USERNAME/daily-habit-os.git
cd daily-habit-os
npm ci
nano .env.local  # Add your config
npm run build
pm2 start npm --name "habitos" -- start
pm2 save && pm2 startup

# 6. Configure Nginx and SSL
sudo certbot --nginx -d yourdomain.in

# Done! 🎉
```

---

## Latency Comparison

### From Major Indian Cities

| City | Oracle Mumbai | AWS Mumbai | Azure Pune | GCP Mumbai |
|------|---------------|------------|------------|------------|
| Mumbai | 5ms | 5ms | 15ms | 8ms |
| Delhi | 25ms | 25ms | 30ms | 12ms* |
| Bangalore | 15ms | 15ms | 20ms | 18ms |
| Chennai | 20ms | 20ms | 10ms | 22ms |
| Kolkata | 35ms | 35ms | 40ms | 38ms |
| Hyderabad | 8ms** | 10ms | 15ms | 15ms |

*GCP has Delhi region (asia-south2)
**Oracle has Hyderabad region

---

## Cost Summary - India Deployment

### Free Tier (Best Value)

| Provider | Monthly Cost | Resources | Duration |
|----------|--------------|-----------|----------|
| **Oracle Cloud** | ₹0 | 4 OCPU, 24GB, 200GB | Forever |
| AWS | ₹0 | 1 vCPU, 1GB, 30GB | 12 months |
| Azure | ₹0 | 1 vCPU, 1GB, 64GB | 12 months |
| GCP | ₹600+ | 1 vCPU, 1GB, 30GB | Paid in India |

### Production (2,000-5,000 users)

| Provider | Monthly Cost | Resources |
|----------|--------------|-----------|
| **Oracle Cloud** | ₹0 | Free tier sufficient |
| AWS | ₹4,000 | t3.medium + RDS |
| Azure | ₹4,500 | B2MS + SQL |
| GCP | ₹3,500 | e2-standard-2 |

### Recommendation

```
┌─────────────────────────────────────────────────────────┐
│                                                         │
│  🏆 BEST FOR INDIA: Oracle Cloud Mumbai                 │
│                                                         │
│  ✅ Free tier works in India                            │
│  ✅ 4 OCPUs + 24GB RAM (handles 10K+ users)            │
│  ✅ 10TB free data transfer                             │
│  ✅ Mumbai + Hyderabad regions                          │
│  ✅ ARM performance (30% faster)                        │
│  ✅ Never expires                                       │
│                                                         │
│  Total Cost: ₹0/month for production workloads         │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

---

## Resources

- [Oracle Cloud India](https://www.oracle.com/in/cloud/)
- [AWS India](https://aws.amazon.com/local/india/)
- [Azure India](https://azure.microsoft.com/en-in/)
- [GCP India](https://cloud.google.com/about/locations#asia-pacific)
- [Razorpay Docs](https://razorpay.com/docs/)
- [Cloudflare](https://www.cloudflare.com/)

---

**Last Updated:** December 2024
