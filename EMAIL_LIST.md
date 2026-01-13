# Daily Habit OS - Email List

All emails use the domain: **@dailyhabitos.online**

| Email | Purpose | Used In |
|-------|---------|---------|
| `hello@dailyhabitos.online` | General contact & inquiries | Contact page, Footer |
| `support@dailyhabitos.online` | Customer support & help | Help page, Support tickets |
| `press@dailyhabitos.online` | Press & media inquiries | Press page |
| `privacy@dailyhabitos.online` | Privacy concerns & GDPR requests | Privacy page, Cookies page |
| `legal@dailyhabitos.online` | Legal inquiries & licensing | Terms page, Licenses page |
| `noreply@dailyhabitos.online` | Transactional emails (notifications, reminders) | System emails |

---

**Admin Email:** kamleshgchoudhary007@gmail.com (not public-facing)


---

## Email Setup Guide (Cloudflare + Resend)

### Part A: Inbound Emails (Cloudflare Email Routing)

#### Step 1: Enable Email Routing
1. Log in to [Cloudflare Dashboard](https://dash.cloudflare.com)
2. Select your domain (`dailyhabitos.online`)
3. Left sidebar → **Email**
4. Click **Email Routing**
5. Click **Enable Email Routing**
6. Cloudflare will automatically prepare DNS (no manual MX entry needed)

#### Step 2: Add Destination Address
1. Click **Add destination address**
2. Enter your Gmail: `dailyhabitos@gmail.com`
3. Click **Save**
4. Open Gmail and verify the confirmation email

#### Step 3: Create Email Aliases
In Email Routing → Click **Create address** for each:

| Alias | Destination |
|-------|-------------|
| `hello@dailyhabitos.online` | dailyhabitos@gmail.com |
| `support@dailyhabitos.online` | dailyhabitos@gmail.com |
| `press@dailyhabitos.online` | dailyhabitos@gmail.com |
| `privacy@dailyhabitos.online` | dailyhabitos@gmail.com |
| `legal@dailyhabitos.online` | dailyhabitos@gmail.com |
| `noreply@dailyhabitos.online` | dailyhabitos@gmail.com |

---

### Part B: DNS Verification

Go to: **Cloudflare → DNS → Records**

Ensure these MX records exist (Cloudflare adds automatically):

| Type | Name | Value |
|------|------|-------|
| MX | dailyhabitos.online | route1.mx.cloudflare.net |
| MX | dailyhabitos.online | route2.mx.cloudflare.net |
| MX | dailyhabitos.online | route3.mx.cloudflare.net |

⚠️ **Do NOT remove Vercel A / CNAME records**

---

### Part C: Outbound Emails (Resend)

#### Step 4: Verify Domain in Resend
1. Login to [Resend](https://resend.com)
2. Go to **Domains**
3. Add domain: `dailyhabitos.online`
4. Resend will show DNS records to add

#### Step 5: Add Resend DNS Records in Cloudflare

Add exactly what Resend provides:

| Type | Name | Value | Proxy |
|------|------|-------|-------|
| TXT | `resend._domainkey` | DKIM value from Resend | DNS only |
| TXT | `dailyhabitos.online` | SPF value from Resend | DNS only |
| TXT | `_dmarc` | DMARC value | DNS only |

⚠️ **Set Proxy status = DNS only (important)**

#### Step 6: Test Outbound Email
1. Send test email via Resend
2. From address: `hello@dailyhabitos.online`
3. Confirm delivery

---

### Part D: Mail Flow Summary

```
INBOUND:
User → hello@dailyhabitos.online → Cloudflare Email Routing → Gmail

OUTBOUND:
Your App → Resend → User Inbox (from hello@dailyhabitos.online)
```

No conflict. No spam issues.

---

### Part E: Common Mistakes to Avoid

- ❌ Trying to receive emails in Resend
- ❌ Removing Cloudflare MX records
- ❌ Enabling Cloudflare proxy on email DNS
- ❌ Using same domain for SMTP hosting
- ❌ Setting DMARC to `reject` on day one

---

### Part F: Recommended DMARC (Safe Start)

```
Type: TXT
Name: _dmarc
Value: v=DMARC1; p=none; rua=mailto:dmarc@dailyhabitos.online;
```

After 7–14 days, you can move to `quarantine`.

---

### Final Checklist

- [ ] Email Routing enabled in Cloudflare
- [ ] All alias emails created
- [ ] Destination inbox verified
- [ ] Resend domain verified
- [ ] SPF + DKIM + DMARC added
- [ ] Test inbound email successful
- [ ] Test outbound email successful
