import Link from 'next/link'
import type { Metadata } from 'next'
import { Shield, Mail } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Privacy Policy - How We Protect Your Data',
  description: 'Learn how Habitos protects your privacy and handles your data. We are committed to keeping your habit tracking data secure and private.',
  openGraph: {
    title: 'Privacy Policy | Habitos',
    description: 'How we protect your privacy and handle your data.',
  },
}

export default function PrivacyPage() {
  return (
    <div className="min-h-screen py-16 px-4">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-6">
            <Shield className="h-4 w-4" />
            Privacy Policy
          </div>
          <h1 className="text-4xl font-bold text-foreground mb-4">Privacy Policy</h1>
          <p className="text-foreground-muted">Last updated: December 29, 2025</p>
        </div>

        {/* Content */}
        <div className="prose prose-invert max-w-none">
          <div className="space-y-8">
            <section>
              <h2 className="text-2xl font-bold text-foreground mb-4">1. Introduction</h2>
              <p className="text-foreground-muted leading-relaxed">
                Daily Habit OS (&quot;we&quot;, &quot;our&quot;, or &quot;us&quot;) is committed to protecting your privacy. 
                This Privacy Policy explains how we collect, use, disclose, and safeguard your information 
                when you use our habit tracking application and website.
              </p>
              <p className="text-foreground-muted leading-relaxed mt-4">
                <strong className="text-foreground">Note:</strong> Daily Habit OS is an independent project 
                created and maintained by an individual developer. This is not a registered company.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-foreground mb-4">2. Information We Collect</h2>
              <h3 className="text-lg font-semibold text-foreground mb-2">Personal Information</h3>
              <ul className="list-disc list-inside text-foreground-muted space-y-2 mb-4">
                <li>Email address (for account creation and communication)</li>
                <li>Name (optional, for personalization)</li>
                <li>Profile picture (optional)</li>
                <li>Payment information (processed securely by our payment provider)</li>
              </ul>
              
              <h3 className="text-lg font-semibold text-foreground mb-2">Usage Data</h3>
              <ul className="list-disc list-inside text-foreground-muted space-y-2">
                <li>Habit tracking data (habits, completions, streaks)</li>
                <li>Journal entries and mood data</li>
                <li>Focus session history</li>
                <li>App usage analytics (pages visited, features used)</li>
                <li>Device information (browser type, operating system)</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-foreground mb-4">3. How We Use Your Information</h2>
              <ul className="list-disc list-inside text-foreground-muted space-y-2">
                <li>To provide and maintain our service</li>
                <li>To personalize your experience</li>
                <li>To send habit reminders and notifications</li>
                <li>To process payments and manage subscriptions</li>
                <li>To improve our app based on usage patterns</li>
                <li>To communicate updates and new features</li>
                <li>To provide customer support</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-foreground mb-4">4. Data Storage and Security</h2>
              <p className="text-foreground-muted leading-relaxed">
                Your data is stored securely using industry-standard encryption. We use Supabase 
                for our database infrastructure, which provides enterprise-grade security including:
              </p>
              <ul className="list-disc list-inside text-foreground-muted space-y-2 mt-4">
                <li>Data encryption at rest and in transit</li>
                <li>Regular security audits</li>
                <li>Secure authentication protocols</li>
                <li>Automatic backups</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-foreground mb-4">5. Data Sharing</h2>
              <p className="text-foreground-muted leading-relaxed">
                We do not sell your personal information. We may share data with:
              </p>
              <ul className="list-disc list-inside text-foreground-muted space-y-2 mt-4">
                <li>Service providers (hosting, analytics, payment processing)</li>
                <li>Legal authorities when required by law</li>
                <li>Other users (only data you choose to make public)</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-foreground mb-4">6. Your Rights</h2>
              <p className="text-foreground-muted leading-relaxed">You have the right to:</p>
              <ul className="list-disc list-inside text-foreground-muted space-y-2 mt-4">
                <li>Access your personal data</li>
                <li>Correct inaccurate data</li>
                <li>Delete your account and data</li>
                <li>Export your data</li>
                <li>Opt-out of marketing communications</li>
                <li>Withdraw consent at any time</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-foreground mb-4">7. Cookies</h2>
              <p className="text-foreground-muted leading-relaxed">
                We use cookies and similar technologies to enhance your experience. 
                See our <Link href="/cookies" className="text-primary hover:underline">Cookie Policy</Link> for details.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-foreground mb-4">8. Children&apos;s Privacy</h2>
              <p className="text-foreground-muted leading-relaxed">
                Our service is not intended for children under 13. We do not knowingly collect 
                personal information from children under 13.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-foreground mb-4">9. Changes to This Policy</h2>
              <p className="text-foreground-muted leading-relaxed">
                We may update this Privacy Policy from time to time. We will notify you of any 
                changes by posting the new policy on this page and updating the &quot;Last updated&quot; date.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-foreground mb-4">10. Contact Us</h2>
              <p className="text-foreground-muted leading-relaxed">
                If you have questions about this Privacy Policy, please contact us:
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
          </div>
        </div>
      </div>
    </div>
  )
}
