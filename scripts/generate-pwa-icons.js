/**
 * Generate PWA icons from SVG
 * This script creates proper maskable and regular PWA icons
 * 
 * Run: node scripts/generate-pwa-icons.js
 */

const fs = require('fs');
const path = require('path');

// SVG template with gradient background and checkmark
const createSVG = (size, isMaskable = false) => {
  // Maskable icons need 40% safe zone (80% content area centered)
  const padding = isMaskable ? size * 0.1 : 0;
  const contentSize = size - (padding * 2);
  const scale = contentSize / 512;
  
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">
  <defs>
    <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#6366f1"/>
      <stop offset="100%" stop-color="#8b5cf6"/>
    </linearGradient>
  </defs>
  <!-- Background -->
  <rect width="${size}" height="${size}" rx="${size * 0.21}" fill="url(#grad)"/>
  <!-- Checkmark -->
  <g transform="translate(${padding}, ${padding}) scale(${scale})">
    <path d="M148 268 L218 338 L364 192" fill="none" stroke="white" stroke-width="48" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
</svg>`;
};

// Create icons directory if it doesn't exist
const iconsDir = path.join(__dirname, '..', 'public', 'icons');
if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir, { recursive: true });
}

// Generate SVG icons (browsers can render these at any size)
const sizes = [192, 512];

sizes.forEach(size => {
  // Regular icon
  const regularSVG = createSVG(size, false);
  fs.writeFileSync(
    path.join(iconsDir, `icon-${size}x${size}.svg`),
    regularSVG
  );
  console.log(`✓ Generated icon-${size}x${size}.svg`);
  
  // Maskable icon (with safe zone)
  const maskableSVG = createSVG(size, true);
  fs.writeFileSync(
    path.join(iconsDir, `icon-${size}x${size}-maskable.svg`),
    maskableSVG
  );
  console.log(`✓ Generated icon-${size}x${size}-maskable.svg`);
});

console.log('\n✅ PWA icons generated successfully!');
console.log('\nNote: SVG icons work great for PWAs. If you need PNG versions,');
console.log('you can convert these SVGs using an online tool or image editor.');
