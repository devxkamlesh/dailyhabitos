# PWA Icon Fix - Mobile White Logo Issue

**Date**: January 23, 2026  
**Issue**: PWA logo showing as white on mobile devices  
**Status**: ✅ Fixed

---

## Problem

The PWA icons were showing as white on mobile devices when installed as a Progressive Web App. This was caused by:

1. **Incorrect purpose attribute**: Icons were marked as both "any maskable" which caused conflicts
2. **Missing safe zone**: Maskable icons require 40% safe zone (10% padding on all sides)
3. **Small file sizes**: PNG icons were only 2-10KB, likely with transparency issues

---

## Solution

### 1. Generated Proper SVG Icons

Created a script (`scripts/generate-pwa-icons.js`) that generates:
- **Regular icons**: Full-bleed design for standard display
- **Maskable icons**: Same design with 10% padding for safe zone compliance

### 2. Updated Manifest Configuration

Separated icon purposes in `public/manifest.json`:
```json
{
  "icons": [
    // Regular icons (any purpose)
    { "src": "/favicon.svg", "purpose": "any" },
    { "src": "/icons/icon-192x192.svg", "purpose": "any" },
    { "src": "/icons/icon-512x512.svg", "purpose": "any" },
    
    // Maskable icons (separate entries)
    { "src": "/icons/icon-192x192-maskable.svg", "purpose": "maskable" },
    { "src": "/icons/icon-512x512-maskable.svg", "purpose": "maskable" }
  ]
}
```

### 3. Icon Specifications

**Regular Icons** (`icon-{size}x{size}.svg`):
- Full-bleed gradient background (#6366f1 → #8b5cf6)
- White checkmark centered
- Rounded corners (21% border radius)

**Maskable Icons** (`icon-{size}x{size}-maskable.svg`):
- Same design as regular
- 10% padding on all sides (safe zone)
- Content scaled to 80% of total size
- Ensures icon isn't cropped on any device

---

## Files Changed

### Created
- `scripts/generate-pwa-icons.js` - Icon generation script
- `public/icons/icon-192x192.svg` - Regular 192x192 icon
- `public/icons/icon-192x192-maskable.svg` - Maskable 192x192 icon
- `public/icons/icon-512x512.svg` - Regular 512x512 icon
- `public/icons/icon-512x512-maskable.svg` - Maskable 512x512 icon

### Modified
- `public/manifest.json` - Updated icon configuration

---

## Testing

To test the PWA icons:

1. **Clear browser cache** and uninstall existing PWA
2. **Visit the site** in Chrome/Edge on mobile
3. **Install PWA** via "Add to Home Screen"
4. **Check home screen icon** - should show gradient with checkmark
5. **Open PWA** - splash screen should show proper icon

### Expected Results
- ✅ Home screen icon shows gradient background with white checkmark
- ✅ Splash screen displays proper branding
- ✅ No white/transparent backgrounds
- ✅ Icon not cropped on any device

---

## Technical Details

### Maskable Icon Safe Zone

PWA maskable icons must follow the safe zone specification:
- **Minimum safe zone**: 40% of icon area (10% padding on all sides)
- **Content area**: 80% of total icon size (centered)
- **Purpose**: Ensures icon displays correctly when masked to different shapes (circle, squircle, rounded square)

### Why SVG?

Using SVG icons provides:
- **Scalability**: Perfect rendering at any size
- **Small file size**: ~1KB vs 10-200KB for PNG
- **Sharp display**: No pixelation on high-DPI screens
- **Easy maintenance**: Single source file for all sizes

---

## Regenerating Icons

If you need to update the icon design:

1. Edit the SVG template in `scripts/generate-pwa-icons.js`
2. Run: `node scripts/generate-pwa-icons.js`
3. Test on mobile devices
4. Update manifest if adding new sizes

---

## References

- [PWA Maskable Icons Spec](https://web.dev/maskable-icon/)
- [Web App Manifest Icons](https://developer.mozilla.org/en-US/docs/Web/Manifest/icons)
- [Maskable.app Editor](https://maskable.app/editor) - Test your icons
