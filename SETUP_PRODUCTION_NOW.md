# Setup Production - Step by Step Guide

**Time Required:** 30 minutes  
**Platform:** Windows  
**Status:** Ready to execute

---

## Step 1: Generate Encryption Key (5 minutes)

### Option A: Using Node.js (Recommended for Windows)

```cmd
node scripts/generate-encryption-key.js
```

**Expected Output:**
```
===========================================
2FA Encryption Key Generated
===========================================

Copy this key to your environment variables:

TWO_FACTOR_ENCRYPTION_KEY=YourBase64KeyHere1234567890abcdef==

===========================================
```

### Option B: Using PowerShell

```powershell
# Run in PowerShell
$bytes = New-Object byte[] 32
[Security.Cryptography.RNGCryptoServiceProvider]::Create().GetBytes($bytes)
$key = [Convert]::ToBase64String($bytes)
Write-Host "TWO_FACTOR_ENCRYPTION_KEY=$key"
```

### Option C: Using Python (if installed)

```cmd
python -c "import os, base64; print('TWO_FACTOR_ENCRYPTION_KEY=' + base64.b64encode(os.urandom(32)).decode())"
```

### Option D: Online Generator (Last Resort)

⚠️ **Use only if other methods fail**

1. Go to: https://generate-random.org/encryption-key-generator
2. Select: 256-bit
3. Click: Generate
4. Copy the key
5. Format as: `TWO_FACTOR_ENCRYPTION_KEY=<your-key>`

---

## Step 2: Add Key to Vercel (10 minutes)

### 2.1 Login to Vercel

1. Go to: https://vercel.com/login
2. Login with your account
3. Select your project: **daily-habit-os**

### 2.2 Add Environment Variable

1. Click **Settings** (top navigation)
2. Click **Environment Variables** (left sidebar)
3. Click **Add New** button

**Variable 1: Encryption Key**
- **Name:** `TWO_FACTOR_ENCRYPTION_KEY`
- **Value:** `<paste-your-generated-key>`
- **Environment:** Select **Production** only
- Click **Save**

### 2.3 Redeploy (Required)

1. Go to **Deployments** tab
2. Click on latest deployment
3. Click **⋯** (three dots)
4. Click **Redeploy**
5. Wait for deployment to complete (~2 minutes)

---

## Step 3: Create Sentry Account (15 minutes)

### 3.1 Sign Up

1. Go to: https://sentry.io/signup/
2. Sign up with:
   - **Email:** your-email@example.com
   - **Password:** (create strong password)
   - Or use **GitHub/Google** login

### 3.2 Create Organization

1. **Organization Name:** Your Company Name
2. Click **Continue**

### 3.3 Create Project

1. **Platform:** Select **Next.js**
2. **Project Name:** `daily-habit-os`
3. **Alert Frequency:** Select **Real-time**
4. Click **Create Project**

### 3.4 Get DSN

After project creation, you'll see:

```
Client Keys (DSN)
https://abc123def456@o123456.ingest.sentry.io/789012
```

**Copy this entire URL** - this is your DSN

### 3.5 Get Auth Token

1. Click your profile icon (top right)
2. Click **Organization Settings**
3. Click **Auth Tokens** (left sidebar)
4. Click **Create New Token**
5. **Token Name:** `daily-habit-os-deploy`
6. **Scopes:** Select:
   - ✓ `project:read`
   - ✓ `project:releases`
   - ✓ `org:read`
7. Click **Create Token**
8. **Copy the token** (you won't see it again!)

### 3.6 Get Organization Slug

Look at the URL in your browser:
```
https://sentry.io/organizations/your-org-name/...
                              ^^^^^^^^^^^^^^
                              This is your org slug
```

---

## Step 4: Add Sentry to Vercel (5 minutes)

### 4.1 Add Environment Variables

Go back to Vercel → Settings → Environment Variables

**Variable 2: Sentry DSN**
- **Name:** `NEXT_PUBLIC_SENTRY_DSN`
- **Value:** `https://abc123def456@o123456.ingest.sentry.io/789012`
- **Environment:** Production, Preview, Development
- Click **Save**

**Variable 3: Sentry Organization**
- **Name:** `SENTRY_ORG`
- **Value:** `your-org-name` (from URL)
- **Environment:** Production only
- Click **Save**

**Variable 4: Sentry Project**
- **Name:** `SENTRY_PROJECT`
- **Value:** `daily-habit-os`
- **Environment:** Production only
- Click **Save**

**Variable 5: Sentry Auth Token**
- **Name:** `SENTRY_AUTH_TOKEN`
- **Value:** `<paste-your-auth-token>`
- **Environment:** Production only
- **Sensitive:** ✓ Check this box
- Click **Save**

### 4.2 Redeploy Again

1. Go to **Deployments** tab
2. Click **⋯** on latest deployment
3. Click **Redeploy**
4. Wait for completion

---

## Step 5: Verify Setup (5 minutes)

### 5.1 Check Health Endpoint

Open in browser or use curl:
```
https://dailyhabitos.online/api/health
```

**Expected Response:**
```json
{
  "status": "healthy",
  "timestamp": "2026-01-19T...",
  "version": "abc1234",
  "checks": {
    "database": "up",
    "environment": "ok"
  },
  "uptime": 123
}
```

### 5.2 Check Readiness Endpoint

```
https://dailyhabitos.online/api/ready
```

**Expected Response:**
```json
{
  "ready": true,
  "checks": {
    "database": { "status": "ready", "latency": 45 },
    "environment": { "status": "ready" },
    "services": {
      "supabase": "ready",
      "razorpay": "ready"
    }
  }
}
```

### 5.3 Verify Sentry

1. Go to Sentry dashboard
2. Click **Issues** (left sidebar)
3. You should see "Waiting for events..."
4. Trigger a test error:
   - Go to any page on your site
   - Open browser console
   - Type: `throw new Error('Test Sentry')`
   - Press Enter
5. Refresh Sentry dashboard
6. You should see the error appear

### 5.4 Run Security Verification

In your project directory:
```cmd
npm run verify:security
```

**Expected Output:**
```
=== Environment Variables ===
✅ NEXT_PUBLIC_SUPABASE_URL: Set
✅ NEXT_PUBLIC_SUPABASE_ANON_KEY: Set
✅ SUPABASE_SERVICE_ROLE_KEY: Set
✅ TWO_FACTOR_ENCRYPTION_KEY: Set
✅ NEXT_PUBLIC_SENTRY_DSN: Set

=== Security Verification Report ===
Total Checks: 15
✅ Passed: 15
❌ Failed: 0
⚠️  Warnings: 0

🟢 SUCCESS: All security checks passed
```

---

## Step 6: Configure Sentry Alerts (Optional, 10 minutes)

### 6.1 Payment Failure Alert

1. Sentry → **Alerts** → **Create Alert**
2. **Alert Type:** Issues
3. **Conditions:**
   - When: `An event is seen`
   - Filter: `message contains "Payment Failure"`
4. **Actions:**
   - Send notification to: Your email
5. **Alert Name:** `Payment Failures`
6. Click **Save Rule**

### 6.2 Admin Access Denied Alert

1. Create another alert
2. **Conditions:**
   - Filter: `message contains "Admin Access Denied"`
3. **Alert Name:** `Admin Access Denied`
4. Click **Save Rule**

### 6.3 Security Events Alert

1. Create another alert
2. **Conditions:**
   - Filter: `message contains "Security Event"`
3. **Alert Name:** `Security Events`
4. **Priority:** High
5. Click **Save Rule**

---

## Troubleshooting

### Issue: "openssl is not recognized"

**Solution:** Use the Node.js script instead:
```cmd
node scripts/generate-encryption-key.js
```

### Issue: "Cannot find module 'crypto'"

**Solution:** Crypto is built into Node.js. Make sure you're running Node.js 14+:
```cmd
node --version
```

### Issue: "Vercel deployment failed"

**Solution:**
1. Check Vercel deployment logs
2. Look for environment variable errors
3. Verify all 5 variables are set correctly
4. Try redeploying

### Issue: "Sentry not receiving errors"

**Solution:**
1. Check `NEXT_PUBLIC_SENTRY_DSN` is set in all environments
2. Verify DSN format is correct
3. Check browser console for Sentry errors
4. Wait 1-2 minutes for events to appear

### Issue: "Health endpoint returns 503"

**Solution:**
1. Check Supabase is running
2. Verify database connection
3. Check environment variables
4. Look at Vercel logs

---

## Quick Reference

### Commands

```cmd
# Generate encryption key
node scripts/generate-encryption-key.js

# Verify security
npm run verify:security

# Run tests
npm run test:all

# Check for vulnerabilities
npm audit
```

### URLs

- **Vercel Dashboard:** https://vercel.com/dashboard
- **Sentry Dashboard:** https://sentry.io
- **Supabase Dashboard:** https://supabase.com/dashboard
- **Production Site:** https://dailyhabitos.online
- **Health Check:** https://dailyhabitos.online/api/health
- **Readiness Check:** https://dailyhabitos.online/api/ready

### Environment Variables Checklist

- [x] `TWO_FACTOR_ENCRYPTION_KEY` (Production)
- [x] `NEXT_PUBLIC_SENTRY_DSN` (All environments)
- [x] `SENTRY_ORG` (Production)
- [x] `SENTRY_PROJECT` (Production)
- [x] `SENTRY_AUTH_TOKEN` (Production, Sensitive)

---

## Next Steps After Setup

1. **Test 2FA Flow** (when frontend UI is ready)
2. **Configure Admin IP Allowlist** (optional)
3. **Test Backup Restoration**
4. **Set up Slack Integration** (optional)
5. **Monitor Sentry Dashboard** (daily)

---

## Success Criteria

✅ Encryption key generated  
✅ Key added to Vercel  
✅ Sentry account created  
✅ Sentry configured in Vercel  
✅ Health endpoint returns 200  
✅ Readiness endpoint returns 200  
✅ Sentry receiving test errors  
✅ Security verification passing  

**Status:** Ready for production! 🚀

---

## Support

If you encounter issues:

1. Check this guide's troubleshooting section
2. Review `docs/SENTRY_SETUP.md`
3. Review `docs/ENCRYPTION_KEY_SETUP.md`
4. Check Vercel deployment logs
5. Check Sentry error logs

**Documentation:**
- `docs/SENTRY_SETUP.md` - Detailed Sentry guide
- `docs/ENCRYPTION_KEY_SETUP.md` - Key management guide
- `docs/OPS_RUNBOOK.md` - Operations guide
- `docs/CRITICAL_NEXT_STEPS_SUMMARY.md` - Progress tracking
