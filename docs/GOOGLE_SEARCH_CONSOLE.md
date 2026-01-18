# Google Search Console - Complete Setup Guide

**Domain:** dailyhabitos.online  
**Status:** ✅ Property Added (Processing data)

---

## Part A: Initial Setup (Already Done ✅)

### Step 1: Add Property
1. Go to [Google Search Console](https://search.google.com/search-console)
2. Click **Add Property**
3. Choose **URL prefix**: `https://dailyhabitos.online`
4. Verify ownership (DNS, HTML tag, or Google Analytics)

### Step 2: Verify Ownership
You can verify using one of these methods:

#### Option 1: HTML Meta Tag (Recommended)
1. Get verification code from GSC
2. Add to `src/app/layout.tsx` in metadata:
```typescript
verification: {
  google: 'YOUR_VERIFICATION_CODE_HERE',
},
```

#### Option 2: DNS TXT Record (Cloudflare)
1. Go to Cloudflare → DNS
2. Add TXT record:
   - Type: `TXT`
   - Name: `@`
   - Value: `google-site-verification=YOUR_CODE`

#### Option 3: Google Analytics (Automatic)
If GA4 is set up, GSC can verify automatically.

---

## Part B: Submit Sitemap

### Step 1: Submit Your Sitemap
1. Go to GSC → **Sitemaps** (left sidebar)
2. Enter: `sitemap.xml`
3. Click **Submit**

Your sitemap URL: `https://dailyhabitos.online/sitemap.xml`

### Step 2: Verify Sitemap Contents
Your sitemap should include:
- ✅ Homepage
- ✅ All marketing pages (/features, /pricing, /about, etc.)
- ✅ Blog posts
- ✅ Legal pages (/privacy, /terms, /cookies)
- ✅ Help pages

### Current Sitemap Pages (from your code):
```
https://dailyhabitos.online/
https://dailyhabitos.online/features
https://dailyhabitos.online/features/habits
https://dailyhabitos.online/features/goals
https://dailyhabitos.online/pricing
https://dailyhabitos.online/about
https://dailyhabitos.online/blog
https://dailyhabitos.online/community
https://dailyhabitos.online/contact
https://dailyhabitos.online/help
https://dailyhabitos.online/press
https://dailyhabitos.online/privacy
https://dailyhabitos.online/terms
https://dailyhabitos.online/cookies
https://dailyhabitos.online/licenses
https://dailyhabitos.online/status
```

---

## Part C: Request Indexing

### Step 1: Inspect URLs
1. Go to GSC → **URL Inspection** (top search bar)
2. Enter your homepage: `https://dailyhabitos.online`
3. Click **Request Indexing**

### Step 2: Priority Pages to Index
Request indexing for these pages first:
1. `https://dailyhabitos.online/` (Homepage)
2. `https://dailyhabitos.online/features`
3. `https://dailyhabitos.online/pricing`
4. `https://dailyhabitos.online/about`
5. `https://dailyhabitos.online/blog`

### Step 3: Check Indexing Status
- **Indexed:** Page is in Google search results
- **Discovered - not indexed:** Google found it but hasn't indexed yet
- **Crawled - not indexed:** Google crawled but chose not to index
- **Excluded:** Blocked by robots.txt or noindex tag

---

## Part D: Optimize for Search

### 1. Check Core Web Vitals
1. GSC → Experience → **Core Web Vitals**
2. Fix any issues:
   - **LCP** (Largest Contentful Paint): < 2.5s
   - **FID** (First Input Delay): < 100ms
   - **CLS** (Cumulative Layout Shift): < 0.1

### 2. Check Mobile Usability
1. GSC → Experience → **Mobile Usability**
2. Fix any issues:
   - Text too small
   - Clickable elements too close
   - Content wider than screen

### 3. Check Page Experience
1. GSC → Experience → **Page Experience**
2. Ensure all signals are green:
   - ✅ Core Web Vitals
   - ✅ Mobile-friendly
   - ✅ HTTPS
   - ✅ No intrusive interstitials

---

## Part E: Monitor Performance

### Key Metrics to Track

| Metric | What It Means | Goal |
|--------|---------------|------|
| Total Clicks | Users clicking your results | ↑ Increase |
| Total Impressions | Times shown in search | ↑ Increase |
| Average CTR | Click-through rate | > 3% |
| Average Position | Ranking position | < 10 (page 1) |

### Performance Filters
1. GSC → **Performance**
2. Use filters:
   - **Query:** See what people search
   - **Page:** See which pages rank
   - **Country:** See where traffic comes from
   - **Device:** Mobile vs Desktop

---

## Part F: Fix Common Issues

### Issue 1: Pages Not Indexed
**Causes:**
- New page (wait 1-2 weeks)
- Low quality content
- Duplicate content
- Blocked by robots.txt

**Fix:**
1. Check robots.txt isn't blocking
2. Add internal links to the page
3. Request indexing manually
4. Improve content quality

### Issue 2: Low Click-Through Rate
**Causes:**
- Poor title/description
- Not matching search intent
- Low ranking position

**Fix:**
1. Improve meta title (include keywords)
2. Write compelling meta description
3. Add structured data for rich snippets

### Issue 3: Crawl Errors
**Causes:**
- 404 pages
- Server errors (5xx)
- Redirect loops

**Fix:**
1. GSC → Indexing → **Pages**
2. Check "Why pages aren't indexed"
3. Fix broken links
4. Set up proper redirects

---

## Part G: Structured Data (Rich Snippets)

### Already Implemented ✅
Your site has these schemas in `layout.tsx`:
- ✅ WebApplication
- ✅ Organization
- ✅ WebSite (with SearchAction)
- ✅ FAQPage

### Test Structured Data
1. Go to [Rich Results Test](https://search.google.com/test/rich-results)
2. Enter: `https://dailyhabitos.online`
3. Check for errors

### Expected Rich Results
- **FAQ snippets** on homepage
- **Software App** rich result
- **Sitelinks searchbox** (after Google trusts your site)
- **Organization knowledge panel** (eventually)

---

## Part H: Link Building Strategy

### Internal Linking
- ✅ All pages linked from navigation
- ✅ Footer links to important pages
- ✅ Blog posts link to features
- ✅ CTAs link to signup/pricing

### External Backlinks (To Get)
1. **Product Hunt** - Launch your app
2. **AlternativeTo** - List as alternative to other habit trackers
3. **G2/Capterra** - Software review sites
4. **Reddit** - r/productivity, r/getdisciplined
5. **Indie Hackers** - Share your journey
6. **Dev.to/Medium** - Write about building the app
7. **Guest posts** - Productivity blogs

---

## Part I: Weekly GSC Checklist

### Every Week
- [ ] Check Performance report for traffic trends
- [ ] Review new queries bringing traffic
- [ ] Check for crawl errors
- [ ] Monitor Core Web Vitals

### Every Month
- [ ] Review pages not indexed
- [ ] Check for manual actions
- [ ] Analyze top performing pages
- [ ] Update sitemap if new pages added

### Every Quarter
- [ ] Full site audit
- [ ] Competitor analysis
- [ ] Content gap analysis
- [ ] Backlink review

---

## Part J: Connect to Google Analytics

### Link GSC to GA4
1. GSC → Settings → **Associations**
2. Click **Associate**
3. Select your GA4 property: **Habitos**
4. Confirm

### Benefits
- See search queries in GA4
- Combine search data with user behavior
- Better attribution

---

## Part K: Useful GSC Reports

### 1. Top Queries Report
GSC → Performance → Queries
- See what people search to find you
- Find new keyword opportunities

### 2. Top Pages Report
GSC → Performance → Pages
- See which pages get most traffic
- Identify pages to improve

### 3. Coverage Report
GSC → Indexing → Pages
- See indexed vs not indexed
- Find and fix issues

### 4. Links Report
GSC → Links
- See external sites linking to you
- See internal link structure

---

## Quick Actions Checklist

### Today
- [x] Property added to GSC
- [ ] Submit sitemap: `sitemap.xml`
- [ ] Request indexing for homepage
- [ ] Link GSC to GA4

### This Week
- [ ] Request indexing for top 5 pages
- [ ] Check Core Web Vitals
- [ ] Test structured data
- [ ] Fix any crawl errors

### This Month
- [ ] Monitor indexing progress
- [ ] Analyze first performance data
- [ ] Start link building
- [ ] Optimize low-CTR pages

---

## Useful Links

- [Google Search Console](https://search.google.com/search-console)
- [Rich Results Test](https://search.google.com/test/rich-results)
- [Mobile-Friendly Test](https://search.google.com/test/mobile-friendly)
- [PageSpeed Insights](https://pagespeed.web.dev/)
- [Schema Markup Validator](https://validator.schema.org/)

---

## Expected Timeline

| Timeframe | What to Expect |
|-----------|----------------|
| Day 1-3 | GSC starts processing data |
| Week 1 | Homepage indexed |
| Week 2-4 | Main pages indexed |
| Month 1-2 | Start seeing search traffic |
| Month 3+ | Rankings improve with content/links |

**Note:** SEO takes time. Focus on creating quality content and building backlinks. Results typically show after 3-6 months.
