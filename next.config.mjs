/** @type {import('next').NextConfig} */

// SECURITY FIX: Validate and restrict allowed origins for CORS
const ALLOWED_ORIGINS = [
  'https://dailyhabitos.online',
  'https://www.dailyhabitos.online',
  // Add staging/dev origins only if explicitly configured
  ...(process.env.ALLOWED_CORS_ORIGINS?.split(',').filter(Boolean) || []),
]

// Validate origin against allowed list
function isAllowedOrigin(origin) {
  if (!origin) return false
  // Exact match only - no wildcards
  return ALLOWED_ORIGINS.includes(origin)
}

// Get the appropriate origin for CORS header
function getCorsOrigin() {
  const configuredOrigin = process.env.NEXT_PUBLIC_APP_URL
  // Validate configured origin is in allowed list
  if (configuredOrigin && isAllowedOrigin(configuredOrigin)) {
    return configuredOrigin
  }
  // Default to production origin
  return 'https://dailyhabitos.online'
}

// One name for each build, so that the background script (public/sw.js) knows when to fetch the app again. Kept in
// the environment because Next reads this file in several processes, which must agree.
process.env.HABITOS_BUILD ??= Date.now().toString(36)

const nextConfig = {
  reactStrictMode: true,

  env: { NEXT_PUBLIC_BUILD: process.env.HABITOS_BUILD },

  // Required for the Docker deployment on the VPS. Next traces the server code
  // and only the node_modules it actually imports into .next/standalone, which
  // is why the runtime image can skip `npm ci` entirely and stays around 200 MB
  // instead of shipping the full 1 GB dependency tree.
  //
  // Two consequences worth knowing: the container runs `node server.js`, not
  // `next start`, and anything read at runtime that Next cannot see statically
  // (so `public/` and `.next/static`) has to be copied in by the Dockerfile.
  output: 'standalone',

  // Enable image optimization
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'dailyhabitos.online',
      },
    ],
  },
  
  // Compression
  compress: true,
  
  // Powered by header removal for security
  poweredByHeader: false,
  
  // SECURITY: Configure security headers
  async headers() {
    const corsOrigin = getCorsOrigin()
    
    return [
      {
        // Apply to all routes
        source: '/:path*',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on'
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload'
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff'
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN'
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block'
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin'
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()'
          },
        ],
      },
      {
        // Cache static assets
        source: '/(.*)\\.(ico|png|jpg|jpeg|gif|svg|webp|avif|woff|woff2)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        // The browser has to notice a new version at once.
        source: '/sw.js',
        headers: [{ key: 'Cache-Control', value: 'no-cache' }],
      },
      {
        // Cache feeds
        source: '/(feed|atom)\\.xml',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=3600, s-maxage=3600',
          },
          {
            key: 'Content-Type',
            value: 'application/xml',
          },
        ],
      },
      {
        // CORS for API routes - SECURITY FIX: Use validated origin
        source: '/api/:path*',
        headers: [
          {
            key: 'Access-Control-Allow-Origin',
            value: corsOrigin
          },
          {
            key: 'Access-Control-Allow-Methods',
            value: 'GET, POST, PUT, DELETE, OPTIONS'
          },
          {
            key: 'Access-Control-Allow-Headers',
            value: 'Content-Type, Authorization, X-Requested-With'
          },
          {
            key: 'Access-Control-Allow-Credentials',
            value: 'true'
          },
          {
            key: 'Access-Control-Max-Age',
            value: '86400'
          },
        ],
      },
    ]
  },
  
  // Redirects for SEO
  async redirects() {
    return [
      {
        source: '/home',
        destination: '/',
        permanent: true,
      },
      {
        source: '/index',
        destination: '/',
        permanent: true,
      },
      {
        source: '/progress',
        destination: '/analytics',
        permanent: false,
      },
      // They are one page now.
      { source: '/streak', destination: '/analytics#streak', permanent: false },
      { source: '/achievements', destination: '/analytics#badges', permanent: false },
      { source: '/history', destination: '/analytics#habits', permanent: false },
      { source: '/notifications', destination: '/settings?section=phone', permanent: false },
      { source: '/settings/security', destination: '/settings?section=security', permanent: false },
      {
        // Not permanent: the page comes back if paid plans do.
        source: '/pricing',
        destination: '/',
        permanent: false,
      },
      // Pages that had nothing real behind them. Not permanent, so any of them can come back.
      { source: '/features/goals', destination: '/features', permanent: false },
      { source: '/docs', destination: '/help', permanent: false },
      { source: '/status', destination: '/help', permanent: false },
      { source: '/community', destination: '/contact', permanent: false },
      { source: '/careers', destination: '/about', permanent: false },
      { source: '/press', destination: '/about', permanent: false },
      {
        source: '/rss',
        destination: '/feed.xml',
        permanent: true,
      },
      {
        source: '/rss.xml',
        destination: '/feed.xml',
        permanent: true,
      },
      {
        source: '/feed',
        destination: '/feed.xml',
        permanent: true,
      },
      {
        source: '/passing-days-canvas',
        destination: '/wallpapers/passing-days',
        permanent: true,
      },
    ]
  },
};

export default nextConfig;
