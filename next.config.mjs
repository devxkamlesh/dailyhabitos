/** @type {import('next').NextConfig} */

// What a page may load, and from where. If somebody ever gets their own text onto a page, this keeps it from loading
// a script from elsewhere or posting anything to another website. Pictures may come from anywhere, because blog posts
// can show some from other sites. Next writes small scripts into its pages, so
// 'unsafe-inline' has to stay for those.
const developing = process.env.NODE_ENV === 'development'
const GOOGLE_ANALYTICS = 'https://*.google-analytics.com https://analytics.google.com https://*.analytics.google.com https://*.googletagmanager.com'
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  // The PDF maker runs WebAssembly. React needs eval only while developing.
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://www.googletagmanager.com${developing ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  `connect-src 'self' data: blob: ${GOOGLE_ANALYTICS}${developing ? ' ws:' : ''}`,
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join('; ')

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
            key: 'Content-Security-Policy',
            value: CONTENT_SECURITY_POLICY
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
        // Answers and drawn avatars. Opened by themselves, they may show and do nothing else.
        source: '/api/:path*',
        headers: [{ key: 'Content-Security-Policy', value: "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'" }],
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
      // A pop-up in the settings now.
      { source: '/feedback', destination: '/settings?feedback=1', permanent: false },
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
      { source: '/roadmap', destination: '/features', permanent: false },
      { source: '/changelog', destination: '/features', permanent: false },
      { source: '/licenses', destination: '/about', permanent: false },
      { source: '/gdpr', destination: '/privacy#your-rights', permanent: false },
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
