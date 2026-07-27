import { defineModule, section, t } from '@/content/authoring';

export default defineModule({
  slug: 'nextjs',
  title: 'Next.js',
  summary: 'Rendering strategies and the server/client boundary. Know which of your components ship JavaScript and why.',
  track: 'frontend',
  badge: 'NX',
  sections: [
    section('Foundations', [
      t(
        'why-nextjs',
        'Why Next.js?',
        'React with the infrastructure already decided: routing, server rendering, streaming, bundling, image and font optimisation, and a server runtime for data access. You write product code instead of a build pipeline.',
      ),
      t(
        'routing',
        'Routing',
        'File-system based. Folders are URL segments, and special files (page, layout, loading, error, not-found, route) define what renders. Route groups `(name)` organise without affecting the URL.',
      ),
      t(
        'app-router',
        'App Router',
        'The current router: Server Components by default, nested layouts that preserve state, streaming with Suspense, and colocated data fetching. Layouts do not re-render on navigation within their subtree.',
      ),
      t(
        'pages-router',
        'Pages Router',
        'The original router with getServerSideProps, getStaticProps, and _app/_document. Still supported, but new work belongs in the App Router.',
      ),
      t(
        'dynamic-routes',
        'Dynamic Routes',
        '`[id]` for one segment, `[...slug]` for catch-all, `[[...slug]]` for optional catch-all. `params` is a promise in current versions, so await it. `generateStaticParams` prerenders the set you know at build time.',
      ),
    ]),
    section('Server and client', [
      t(
        'server-components',
        'Server Components',
        'The default. They render on the server, can await data and touch secrets, and ship zero JavaScript to the browser. They cannot use state, effects, or browser APIs.',
        { difficulty: 'intermediate' },
      ),
      t(
        'client-components',
        'Client Components',
        'Opted in with `"use client"` at the top of a file. Everything that file imports joins the client bundle, so push the directive down to the smallest interactive leaf rather than the page.',
        { difficulty: 'intermediate' },
      ),
      t(
        'server-actions',
        'Server Actions',
        'Async functions marked `"use server"` that run on the server and can be called from a form or an event handler. Treat every argument as untrusted: validate with Zod and check auth inside the action.',
        { difficulty: 'intermediate', minutes: 25 },
      ),
      t(
        'api-routes',
        'API Routes',
        'Route handlers in `route.ts` exporting GET, POST, and friends using web Request and Response. The right choice for webhooks, third-party clients, and anything not driven by your own UI.',
      ),
      t(
        'middleware',
        'Middleware and proxy',
        'Code that runs before a request completes, for redirects, rewrites, and cheap auth gates. It is edge-constrained: no Node APIs, no database drivers, keep it to cookie and header work.',
        { difficulty: 'intermediate' },
      ),
    ]),
    section('Rendering strategies', [
      t('ssr', 'SSR', 'HTML built per request. Use it when the response depends on the user or on data that must be fresh. Costs server time on every hit.'),
      t('csr', 'CSR', 'The browser fetches data after hydration. Fine for private dashboards behind auth where SEO is irrelevant and the shell can be static.'),
      t('ssg', 'SSG', 'HTML built once at build time and served from cache. Fastest and cheapest, correct for content that changes on deploy.'),
      t(
        'isr',
        'ISR',
        'Static pages regenerated in the background after a revalidation window or an explicit tag/path invalidation, so you get static speed with fresh-enough data.',
        { difficulty: 'intermediate' },
      ),
      t(
        'caching',
        'Caching layers',
        'Multiple caches stack: the request memo within a render, the persistent data cache, the full route cache, and the client router cache. Debugging Next.js data staleness means naming which of those served the value.',
        { difficulty: 'advanced', minutes: 30 },
      ),
    ]),
    section('Built-ins', [
      t('metadata-api', 'Metadata API', 'Export a `metadata` object or `generateMetadata` function per route for title, description, canonical, and Open Graph. `opengraph-image.tsx` generates social images at the edge.'),
      t('image-optimization', 'Image Optimization', 'next/image resizes, converts to modern formats, and lazy loads by default. Width and height (or fill) prevent layout shift; mark the hero image `priority`. Self-hosting needs sharp installed in the image.'),
      t('font-optimization', 'Font optimization', 'next/font self-hosts and subsets fonts at build time, removing the render-blocking request to a third party and eliminating layout shift with a size-adjusted fallback.'),
      t(
        'self-hosting',
        'Self-hosting Next.js',
        '`output: "standalone"` emits a minimal server bundle for a small Docker image. You then own what the platform used to do: a reverse proxy for TLS, sharp for images, a persistent cache handler if you run multiple replicas, and process supervision.',
        { difficulty: 'advanced', minutes: 30 },
      ),
    ]),
  ],
});
