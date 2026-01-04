import Link from 'next/link'
import type { Metadata } from 'next'
import { 
  Code, BookOpen, Rocket, Bell, ArrowRight, Lock, Zap
} from 'lucide-react'

export const metadata: Metadata = {
  title: 'API Documentation - Developer Docs (Coming Q2 2026)',
  description: 'Habitos API documentation for developers. Build integrations with our habit tracking platform. REST API coming Q2 2026.',
  keywords: ['habitos api', 'habit tracker api', 'developer documentation', 'habit tracking integration'],
  openGraph: {
    title: 'Habitos API Documentation 🛠️',
    description: 'Build integrations with our habit tracking platform. REST API coming Q2 2026.',
    images: [{ url: '/og-docs.png', width: 1200, height: 630, alt: 'Habitos API Docs' }],
  },
}

const plannedEndpoints = [
  { method: 'GET', path: '/api/v1/habits', description: 'List all habits' },
  { method: 'POST', path: '/api/v1/habits', description: 'Create a new habit' },
  { method: 'GET', path: '/api/v1/habits/:id', description: 'Get habit details' },
  { method: 'PATCH', path: '/api/v1/habits/:id', description: 'Update a habit' },
  { method: 'DELETE', path: '/api/v1/habits/:id', description: 'Delete a habit' },
  { method: 'POST', path: '/api/v1/habits/:id/complete', description: 'Mark habit as complete' },
  { method: 'GET', path: '/api/v1/stats', description: 'Get user statistics' },
  { method: 'GET', path: '/api/v1/streaks', description: 'Get streak information' },
]

const methodColors: Record<string, string> = {
  GET: 'bg-green-500/10 text-green-400',
  POST: 'bg-blue-500/10 text-blue-400',
  PATCH: 'bg-amber-500/10 text-amber-400',
  DELETE: 'bg-red-500/10 text-red-400',
}

export default function DocsPage() {
  return (
    <div className="min-h-screen py-16 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-sm font-medium mb-6">
            <Rocket className="h-4 w-4" />
            Coming Soon
          </div>
          
          <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
            API Documentation
          </h1>
          
          <p className="text-lg text-foreground-muted max-w-2xl mx-auto">
            We&apos;re building a powerful API to let you integrate Daily Habit OS with your 
            favorite tools and build custom integrations.
          </p>
        </div>

        {/* Coming Soon Banner */}
        <div className="bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-red-500/10 border border-amber-500/20 rounded-2xl p-8 mb-12 text-center">
          <Code className="h-16 w-16 text-amber-400 mx-auto mb-6" />
          <h2 className="text-2xl font-bold text-foreground mb-3">API Coming Q2 2026</h2>
          <p className="text-foreground-muted mb-6 max-w-xl mx-auto">
            Our public API is currently in development. Subscribe to get notified when it launches 
            and get early access.
          </p>
          <Link
            href="/#newsletter"
            className="inline-flex items-center gap-2 px-6 py-3 bg-amber-500 text-white font-medium rounded-xl hover:bg-amber-600 transition-colors"
          >
            <Bell className="h-4 w-4" />
            Get Notified
          </Link>
        </div>

        {/* What to Expect */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold text-foreground mb-6">What to Expect</h2>
          
          <div className="grid md:grid-cols-3 gap-4">
            <div className="bg-card border border-border rounded-xl p-6">
              <Zap className="h-8 w-8 text-primary mb-4" />
              <h3 className="font-semibold text-foreground mb-2">RESTful API</h3>
              <p className="text-sm text-foreground-muted">
                Clean, intuitive endpoints following REST best practices
              </p>
            </div>
            <div className="bg-card border border-border rounded-xl p-6">
              <Lock className="h-8 w-8 text-green-400 mb-4" />
              <h3 className="font-semibold text-foreground mb-2">Secure Auth</h3>
              <p className="text-sm text-foreground-muted">
                OAuth 2.0 and API key authentication options
              </p>
            </div>
            <div className="bg-card border border-border rounded-xl p-6">
              <BookOpen className="h-8 w-8 text-purple-400 mb-4" />
              <h3 className="font-semibold text-foreground mb-2">Full Docs</h3>
              <p className="text-sm text-foreground-muted">
                Comprehensive documentation with examples
              </p>
            </div>
          </div>
        </div>

        {/* Planned Endpoints Preview */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold text-foreground mb-6">Planned Endpoints</h2>
          
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="p-4 border-b border-border bg-surface/50">
              <p className="text-sm text-foreground-muted">Preview of planned API endpoints</p>
            </div>
            <div className="divide-y divide-border">
              {plannedEndpoints.map((endpoint, i) => (
                <div key={i} className="flex items-center gap-4 px-4 py-3">
                  <span className={`px-2 py-1 rounded text-xs font-mono font-medium ${methodColors[endpoint.method]}`}>
                    {endpoint.method}
                  </span>
                  <code className="text-sm text-foreground font-mono flex-1">{endpoint.path}</code>
                  <span className="text-sm text-foreground-muted hidden md:block">{endpoint.description}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Use Cases */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold text-foreground mb-6">Use Cases</h2>
          
          <div className="space-y-4">
            <div className="bg-card border border-border rounded-xl p-6">
              <h3 className="font-semibold text-foreground mb-2">🔗 Integrations</h3>
              <p className="text-foreground-muted">
                Connect Daily Habit OS with Zapier, IFTTT, or your own automation workflows
              </p>
            </div>
            <div className="bg-card border border-border rounded-xl p-6">
              <h3 className="font-semibold text-foreground mb-2">📊 Custom Dashboards</h3>
              <p className="text-foreground-muted">
                Build custom analytics dashboards with your habit data
              </p>
            </div>
            <div className="bg-card border border-border rounded-xl p-6">
              <h3 className="font-semibold text-foreground mb-2">🤖 Bots & Assistants</h3>
              <p className="text-foreground-muted">
                Create Slack, Discord, or Telegram bots to track habits from chat
              </p>
            </div>
          </div>
        </div>

        {/* CTA */}
        <div className="text-center">
          <p className="text-foreground-muted mb-4">
            Have specific API needs? Let us know what you&apos;d like to build.
          </p>
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 px-6 py-3 border border-border text-foreground font-medium rounded-xl hover:bg-surface transition-colors"
          >
            Contact Us
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  )
}
