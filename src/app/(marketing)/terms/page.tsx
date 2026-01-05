import Link from 'next/link'
import type { Metadata } from 'next'
import { FileText, Mail } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Terms of Service - Usage Agreement',
  description: 'Read the Terms of Service for using Habitos habit tracker app. Understand your rights and responsibilities as a user.',
  openGraph: {
    title: 'Terms of Service | Habitos',
    description: 'Terms and conditions for using Habitos.',
  },
}

export default function TermsPage() {
  return (
    <div className="min-h-screen py-16 px-4">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-6">
            <FileText className="h-4 w-4" />
            Terms of Service
          </div>
          <h1 className="text-4xl font-bold text-foreground mb-4">Terms of Service</h1>
          <p className="text-foreground-muted">Last updated: December 29, 2025</p>
        </div>

        {/* Content */}
        <div className="space-y-8">
          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">1. Acceptance of Terms</h2>
            <p className="text-foreground-muted leading-relaxed">
              By accessing or using Daily Habit OS, you agree to be bound by these Terms of Service. 
              If you do not agree to these terms, please do not use our service.
            </p>
            <p className="text-foreground-muted leading-relaxed mt-4">
              <strong className="text-foreground">Note:</strong> Daily Habit OS is an independent project 
              created and maintained by an individual developer. This is not a registered company.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">2. Description of Service</h2>
            <p className="text-foreground-muted leading-relaxed">
              Daily Habit OS is a habit tracking application that helps users build and maintain 
              positive habits. Our service includes habit tracking, focus timer, journaling, 
              gamification features, and social features.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">3. User Accounts</h2>
            <ul className="list-disc list-inside text-foreground-muted space-y-2">
              <li>You must provide accurate and complete information when creating an account</li>
              <li>You are responsible for maintaining the security of your account</li>
              <li>You must be at least 13 years old to use our service</li>
              <li>One person may not maintain more than one account</li>
              <li>You are responsible for all activity that occurs under your account</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">4. Acceptable Use</h2>
            <p className="text-foreground-muted leading-relaxed mb-4">You agree not to:</p>
            <ul className="list-disc list-inside text-foreground-muted space-y-2">
              <li>Use the service for any illegal purpose</li>
              <li>Harass, abuse, or harm other users</li>
              <li>Upload malicious code or attempt to hack the service</li>
              <li>Impersonate others or provide false information</li>
              <li>Spam or send unsolicited communications</li>
              <li>Violate any applicable laws or regulations</li>
              <li>Attempt to reverse engineer the service</li>
              <li>Use automated systems to access the service without permission</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">5. User Content</h2>
            <p className="text-foreground-muted leading-relaxed">
              You retain ownership of content you create (habits, journal entries, etc.). 
              By using our service, you grant us a license to store and display your content 
              as necessary to provide the service. Public content may be visible to other users.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">6. Subscriptions and Payments</h2>
            <ul className="list-disc list-inside text-foreground-muted space-y-2">
              <li>Some features require a paid subscription</li>
              <li>Subscriptions automatically renew unless cancelled</li>
              <li>Prices may change with 30 days notice</li>
              <li>Refunds are handled on a case-by-case basis</li>
              <li>You can cancel your subscription at any time</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">7. Virtual Currency and Items</h2>
            <p className="text-foreground-muted leading-relaxed">
              Coins and virtual items earned or purchased within the app have no real-world value 
              and cannot be exchanged for cash. We reserve the right to modify the virtual economy 
              at any time.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">8. Intellectual Property</h2>
            <p className="text-foreground-muted leading-relaxed">
              Daily Habit OS and its original content, features, and functionality are owned by us 
              and are protected by international copyright, trademark, and other intellectual 
              property laws.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">9. Termination</h2>
            <p className="text-foreground-muted leading-relaxed">
              We may terminate or suspend your account at any time for violations of these terms. 
              You may delete your account at any time through the app settings. Upon termination, 
              your right to use the service will immediately cease.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">10. Disclaimer of Warranties</h2>
            <p className="text-foreground-muted leading-relaxed">
              The service is provided &quot;as is&quot; without warranties of any kind. We do not guarantee 
              that the service will be uninterrupted, secure, or error-free. We are not responsible 
              for any health or lifestyle outcomes from using our service.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">11. Limitation of Liability</h2>
            <p className="text-foreground-muted leading-relaxed">
              To the maximum extent permitted by law, we shall not be liable for any indirect, 
              incidental, special, consequential, or punitive damages resulting from your use 
              of the service.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">12. Changes to Terms</h2>
            <p className="text-foreground-muted leading-relaxed">
              We reserve the right to modify these terms at any time. We will notify users of 
              significant changes via email or in-app notification. Continued use of the service 
              after changes constitutes acceptance of the new terms.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">13. Governing Law</h2>
            <p className="text-foreground-muted leading-relaxed">
              These terms shall be governed by and construed in accordance with applicable laws, 
              without regard to conflict of law principles.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">14. Contact</h2>
            <p className="text-foreground-muted leading-relaxed">
              For questions about these Terms of Service:
            </p>
            <div className="mt-4 p-4 bg-card border border-border rounded-xl">
              <div className="flex items-center gap-3">
                <Mail className="h-5 w-5 text-primary" />
                <a href="mailto:legal@dailyhabitos.online" className="text-primary hover:underline">
                  legal@dailyhabitos.online
                </a>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
