import Link from 'next/link'
import type { Metadata } from 'next'
import { Cookie, Mail } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Cookie Policy - How We Use Cookies',
  description: 'Learn how Habitos uses cookies to improve your experience. Understand cookie types and how to manage your preferences.',
  openGraph: {
    title: 'Cookie Policy | Habitos',
    description: 'How we use cookies to improve your experience.',
  },
}

export default function CookiesPage() {
  return (
    <div className="min-h-screen py-16 px-4">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-6">
            <Cookie className="h-4 w-4" />
            Cookie Policy
          </div>
          <h1 className="text-4xl font-bold text-foreground mb-4">Cookie Policy</h1>
          <p className="text-foreground-muted">Last updated: December 29, 2025</p>
        </div>

        {/* Content */}
        <div className="space-y-8">
          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">What Are Cookies?</h2>
            <p className="text-foreground-muted leading-relaxed">
              Cookies are small text files that are stored on your device when you visit a website. 
              They help websites remember your preferences and improve your browsing experience.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">How We Use Cookies</h2>
            <p className="text-foreground-muted leading-relaxed mb-4">
              Daily Habit OS uses cookies and similar technologies for the following purposes:
            </p>
            
            <div className="space-y-4">
              <div className="p-4 bg-card border border-border rounded-xl">
                <h3 className="font-semibold text-foreground mb-2">Essential Cookies</h3>
                <p className="text-sm text-foreground-muted">
                  Required for the website to function properly. These include authentication cookies 
                  that keep you logged in and security cookies that protect against fraud.
                </p>
                <p className="text-xs text-primary mt-2">Cannot be disabled</p>
              </div>

              <div className="p-4 bg-card border border-border rounded-xl">
                <h3 className="font-semibold text-foreground mb-2">Functional Cookies</h3>
                <p className="text-sm text-foreground-muted">
                  Remember your preferences such as theme (light/dark mode), language settings, 
                  and other customizations to enhance your experience.
                </p>
              </div>

              <div className="p-4 bg-card border border-border rounded-xl">
                <h3 className="font-semibold text-foreground mb-2">Analytics Cookies</h3>
                <p className="text-sm text-foreground-muted">
                  Help us understand how visitors interact with our website by collecting anonymous 
                  information about page visits, time spent, and navigation patterns.
                </p>
              </div>

              <div className="p-4 bg-card border border-border rounded-xl">
                <h3 className="font-semibold text-foreground mb-2">Performance Cookies</h3>
                <p className="text-sm text-foreground-muted">
                  Monitor website performance and help us identify and fix issues to provide 
                  a faster, more reliable experience.
                </p>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">Cookies We Use</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-3 px-4 text-foreground font-semibold">Cookie Name</th>
                    <th className="text-left py-3 px-4 text-foreground font-semibold">Purpose</th>
                    <th className="text-left py-3 px-4 text-foreground font-semibold">Duration</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  <tr>
                    <td className="py-3 px-4 text-foreground-muted font-mono text-xs">sb-access-token</td>
                    <td className="py-3 px-4 text-foreground-muted">Authentication</td>
                    <td className="py-3 px-4 text-foreground-muted">Session</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 text-foreground-muted font-mono text-xs">sb-refresh-token</td>
                    <td className="py-3 px-4 text-foreground-muted">Authentication refresh</td>
                    <td className="py-3 px-4 text-foreground-muted">7 days</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 text-foreground-muted font-mono text-xs">theme</td>
                    <td className="py-3 px-4 text-foreground-muted">Theme preference</td>
                    <td className="py-3 px-4 text-foreground-muted">1 year</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 text-foreground-muted font-mono text-xs">_ga</td>
                    <td className="py-3 px-4 text-foreground-muted">Google Analytics</td>
                    <td className="py-3 px-4 text-foreground-muted">2 years</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">Third-Party Cookies</h2>
            <p className="text-foreground-muted leading-relaxed">
              We may use third-party services that set their own cookies:
            </p>
            <ul className="list-disc list-inside text-foreground-muted space-y-2 mt-4">
              <li><strong>Google Analytics</strong> - For website analytics</li>
              <li><strong>Supabase</strong> - For authentication and database services</li>
              <li><strong>Stripe</strong> - For payment processing (on checkout pages)</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">Managing Cookies</h2>
            <p className="text-foreground-muted leading-relaxed mb-4">
              You can control and manage cookies in several ways:
            </p>
            <ul className="list-disc list-inside text-foreground-muted space-y-2">
              <li>
                <strong>Browser Settings:</strong> Most browsers allow you to refuse or delete cookies 
                through their settings menu
              </li>
              <li>
                <strong>Theme Preference:</strong> Use the theme toggle in our footer to change 
                your display preference
              </li>
              <li>
                <strong>Opt-Out Links:</strong> Visit{' '}
                <a href="https://tools.google.com/dlpage/gaoptout" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                  Google Analytics Opt-out
                </a>
              </li>
            </ul>
            <p className="text-foreground-muted leading-relaxed mt-4">
              Note: Disabling certain cookies may affect the functionality of our website.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">Updates to This Policy</h2>
            <p className="text-foreground-muted leading-relaxed">
              We may update this Cookie Policy from time to time. Any changes will be posted on 
              this page with an updated revision date.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">Contact Us</h2>
            <p className="text-foreground-muted leading-relaxed">
              If you have questions about our use of cookies:
            </p>
            <div className="mt-4 p-4 bg-card border border-border rounded-xl">
              <div className="flex items-center gap-3">
                <Mail className="h-5 w-5 text-primary" />
                <a href="mailto:privacy@dailyhabitos.online" className="text-primary hover:underline">
                  privacy@dailyhabitos.online
                </a>
              </div>
            </div>
          </section>

          <section className="pt-4">
            <p className="text-sm text-foreground-muted">
              See also: <Link href="/privacy" className="text-primary hover:underline">Privacy Policy</Link>
            </p>
          </section>
        </div>
      </div>
    </div>
  )
}
