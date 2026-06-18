import Link from 'next/link'
import type { Metadata } from 'next'
import { Shield, Mail, Lock, Database, Eye, FileCheck } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Privacy Policy - How We Protect Your Data',
  description:
    'Learn how Daily Habitos protects your privacy and handles your data. We are committed to keeping your habit tracking data secure and private.',
  openGraph: {
    title: 'Privacy Policy | Daily Habitos',
    description: 'How we protect your privacy and handle your data.',
  },
}

const LAST_UPDATED = 'January 8, 2026'

const highlights = [
  { icon: Lock, title: 'Encrypted', text: 'Your data is encrypted in transit and at rest.' },
  { icon: Eye, title: 'Never sold', text: 'We do not sell your personal information. Ever.' },
  { icon: FileCheck, title: 'Yours to export', text: 'Download or delete your data anytime.' },
]

const sections = [
  {
    id: 'introduction',
    title: '1. Introduction',
    body: (
      <>
        <p>
          Daily Habitos (&quot;we&quot;, &quot;our&quot;, or &quot;us&quot;) is committed to protecting your privacy. This
          Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our habit
          tracking application and website at dailyhabitos.online.
        </p>
        <p className="mt-4">
          <strong className="text-foreground">Note:</strong> Daily Habitos is an independent project created and
          maintained by an individual developer. This is not a registered company.
        </p>
      </>
    ),
  },
  {
    id: 'information-we-collect',
    title: '2. Information We Collect',
    body: (
      <>
        <h3 className="mb-2 text-base font-semibold text-foreground">Personal information</h3>
        <ul className="mb-4 list-inside list-disc space-y-2">
          <li>Email address (for account creation and communication)</li>
          <li>Name (optional, for personalization)</li>
          <li>Profile picture (optional)</li>
          <li>Payment information (processed securely by our payment provider)</li>
        </ul>
        <h3 className="mb-2 text-base font-semibold text-foreground">Usage data</h3>
        <ul className="list-inside list-disc space-y-2">
          <li>Habit tracking data (habits, completions, Consistency Score)</li>
          <li>Journal entries and mood data</li>
          <li>Goals and focus session history</li>
          <li>App usage analytics (pages visited, features used)</li>
          <li>Device information (browser type, operating system)</li>
        </ul>
      </>
    ),
  },
  {
    id: 'how-we-use',
    title: '3. How We Use Your Information',
    body: (
      <ul className="list-inside list-disc space-y-2">
        <li>To provide and maintain our service</li>
        <li>To personalize your experience</li>
        <li>To send habit reminders and notifications you opt into</li>
        <li>To process payments and manage subscriptions</li>
        <li>To improve our app based on aggregate usage patterns</li>
        <li>To communicate important updates and new features</li>
        <li>To provide customer support</li>
      </ul>
    ),
  },
  {
    id: 'storage-security',
    title: '4. Data Storage and Security',
    body: (
      <>
        <p>
          Your data is stored securely using industry-standard encryption. We use Supabase for our database
          infrastructure, which provides enterprise-grade security including:
        </p>
        <ul className="mt-4 list-inside list-disc space-y-2">
          <li>Data encryption at rest and in transit</li>
          <li>Row-level security and secure authentication protocols</li>
          <li>Regular security reviews</li>
          <li>Automatic backups</li>
        </ul>
      </>
    ),
  },
  {
    id: 'data-sharing',
    title: '5. Data Sharing',
    body: (
      <>
        <p>We do not sell your personal information. We may share limited data with:</p>
        <ul className="mt-4 list-inside list-disc space-y-2">
          <li>Service providers (hosting, analytics, payment processing) under strict agreements</li>
          <li>Legal authorities when required by law</li>
          <li>Other users—only the data you explicitly choose to make public</li>
        </ul>
      </>
    ),
  },
  {
    id: 'your-rights',
    title: '6. Your Rights',
    body: (
      <>
        <p>You have the right to:</p>
        <ul className="mt-4 list-inside list-disc space-y-2">
          <li>Access your personal data</li>
          <li>Correct inaccurate data</li>
          <li>Delete your account and associated data</li>
          <li>Export your data in CSV or JSON</li>
          <li>Opt out of marketing communications</li>
          <li>Withdraw consent at any time</li>
        </ul>
      </>
    ),
  },
  {
    id: 'cookies',
    title: '7. Cookies',
    body: (
      <p>
        We use cookies and similar technologies to keep you signed in and to understand how the app is used. See our{' '}
        <Link href="/cookies" className="text-brand hover:underline">
          Cookie Policy
        </Link>{' '}
        for details.
      </p>
    ),
  },
  {
    id: 'childrens-privacy',
    title: "8. Children's Privacy",
    body: (
      <p>
        Our service is not intended for children under 13. We do not knowingly collect personal information from
        children under 13. If you believe a child has provided us data, contact us and we will remove it.
      </p>
    ),
  },
  {
    id: 'changes',
    title: '9. Changes to This Policy',
    body: (
      <p>
        We may update this Privacy Policy from time to time. We will notify you of any material changes by posting the
        new policy on this page and updating the &quot;Last updated&quot; date above.
      </p>
    ),
  },
  {
    id: 'contact',
    title: '10. Contact Us',
    body: (
      <>
        <p>If you have questions about this Privacy Policy, please reach out:</p>
        <div className="mt-4 flex items-center gap-3 rounded-xl border border-border bg-surface p-4">
          <Mail className="size-5 text-brand" />
          <a href="mailto:privacy@dailyhabitos.online" className="text-brand hover:underline">
            privacy@dailyhabitos.online
          </a>
        </div>
      </>
    ),
  },
]

export default function PrivacyPage() {
  return (
    <div className="relative min-h-screen overflow-hidden px-4 py-20">
      {/* background */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-grid mask-radial-faded opacity-30" />
        <div className="absolute left-1/2 top-[-8%] h-[24rem] w-[24rem] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(99,102,241,0.14),transparent_60%)] blur-2xl" />
      </div>

      <div className="mx-auto max-w-5xl">
        {/* Header */}
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3.5 py-1.5 text-xs font-medium text-foreground-muted backdrop-blur">
            <Shield className="size-3.5 text-brand" />
            Privacy Policy
          </span>
          <h1 className="mt-6 text-balance text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            Your data, <span className="text-gradient-brand">protected</span>
          </h1>
          <p className="mt-4 text-foreground-muted">Last updated: {LAST_UPDATED}</p>
        </div>

        {/* Highlights */}
        <div className="mt-12 grid gap-4 sm:grid-cols-3">
          {highlights.map((h) => (
            <div key={h.title} className="rounded-2xl border border-border bg-card p-5">
              <span className="grid size-10 place-items-center rounded-xl bg-brand/10 text-brand">
                <h.icon className="size-5" />
              </span>
              <p className="mt-4 text-sm font-semibold text-foreground">{h.title}</p>
              <p className="mt-1 text-sm text-foreground-muted">{h.text}</p>
            </div>
          ))}
        </div>

        {/* Body with sticky TOC */}
        <div className="mt-14 grid gap-10 lg:grid-cols-[220px_1fr]">
          <aside className="hidden lg:block">
            <nav className="sticky top-24 space-y-1">
              <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-foreground-muted">
                <Database className="size-3.5" /> Contents
              </p>
              {sections.map((s) => (
                <a
                  key={s.id}
                  href={`#${s.id}`}
                  className="block rounded-lg px-3 py-1.5 text-sm text-foreground-muted transition-colors hover:bg-surface hover:text-foreground"
                >
                  {s.title}
                </a>
              ))}
            </nav>
          </aside>

          <div className="space-y-10">
            {sections.map((s) => (
              <section key={s.id} id={s.id} className="scroll-mt-24">
                <h2 className="mb-4 text-2xl font-bold text-foreground">{s.title}</h2>
                <div className="leading-relaxed text-foreground-muted">{s.body}</div>
              </section>
            ))}

            <div className="rounded-2xl border border-border bg-card p-6">
              <p className="text-sm text-foreground-muted">
                Looking for related policies? Read our{' '}
                <Link href="/terms" className="text-brand hover:underline">
                  Terms of Service
                </Link>
                ,{' '}
                <Link href="/cookies" className="text-brand hover:underline">
                  Cookie Policy
                </Link>
                , and{' '}
                <Link href="/gdpr" className="text-brand hover:underline">
                  GDPR
                </Link>{' '}
                information.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
