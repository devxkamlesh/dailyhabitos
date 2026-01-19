# Images Needed for Daily Habit OS

## Summary

| Status | Image | Path | Size |
|--------|-------|------|------|
| ✅ Exists | og-image.png | `/public/og-image.png` | 1200x630px |
| ✅ Exists | twitter-card.png | `/public/twitter-card.png` | 1200x600px |
| ✅ Exists | apple-touch-icon.png | `/public/apple-touch-icon.png` | 180x180px |
| ✅ Exists | favicon.svg | `/public/favicon.svg` | Any |
| ✅ Exists | favicon.ico | `/public/favicon.ico` | 32x32px |
| ✅ Exists | favicon-96x96.png | `/public/favicon-96x96.png` | 96x96px |
| ✅ Exists | icon-192x192.png | `/public/icons/icon-192x192.png` | 192x192px |
| ✅ Exists | icon-512x512.png | `/public/icons/icon-512x512.png` | 512x512px |
| ❌ Missing | logo.png | `/public/logo.png` | 512x512px |
| ❌ Missing | dashboard.png | `/public/screenshots/dashboard.png` | 1200x630px |
| ❌ Missing | analytics.png | `/public/screenshots/analytics.png` | 1200x630px |

---

## ❌ MISSING IMAGES TO CREATE (3 total)

### 1. Logo (Required for SEO)
- **Path:** `/public/logo.png`
- **Size:** 512x512px
- **Format:** PNG (transparent background)
- **Used in:** Schema.org data, Organization schema
- **Description:** Main app logo, square format

---

### 2. Dashboard Screenshot (Required for SEO)
- **Path:** `/public/screenshots/dashboard.png`
- **Size:** 1200x630px (or 1920x1080px)
- **Format:** PNG or JPG
- **Used in:** Schema.org WebApplication screenshot
- **Description:** Screenshot of the main dashboard showing habits, streaks, progress
- **Caption:** "Habitos Dashboard - Track your daily habits"

---

### 3. Analytics Screenshot (Required for SEO)
- **Path:** `/public/screenshots/analytics.png`
- **Size:** 1200x630px (or 1920x1080px)
- **Format:** PNG or JPG
- **Used in:** Schema.org WebApplication screenshot
- **Description:** Screenshot of analytics page showing charts, stats
- **Caption:** "Habitos Analytics - See your progress"

---

## Folder Structure to Create

```
public/
├── logo.png                    ← CREATE
└── screenshots/                ← CREATE FOLDER
    ├── dashboard.png           ← CREATE
    └── analytics.png           ← CREATE
```

---

## Image Specifications

### For SEO/Social (OG Images)
- **Format:** PNG or JPG
- **Size:** 1200x630px (Facebook/LinkedIn) or 1200x600px (Twitter)
- **File size:** < 1MB
- **Content:** App name, tagline, visual preview

### For App Logo
- **Format:** PNG (transparent background)
- **Size:** 512x512px
- **Content:** Simple logo, works at small sizes

---

## Quick Creation Options

### Option 1: Canva (Free)
- Good for OG images, screenshots mockups
- Templates available

### Option 2: Figma (Free)
- Good for icons, logos
- Export to SVG/PNG

### Option 3: Take Real Screenshots
- Best option for dashboard.png and analytics.png
- Use your actual app

---

## After Creating Images

1. Create folder: `public/screenshots/`
2. Place images in correct paths
3. Run: `git add -A && git commit -m "Add missing images" && git push`
4. Verify in browser: `https://dailyhabitos.online/logo.png`
5. Re-test in Google Search Console
