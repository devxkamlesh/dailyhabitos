import Link from 'next/link'
import type { Metadata } from 'next'
import { Shield, Mail, Download, Trash2, Eye, Lock, Globe, UserCheck } from 'lucide-react'

export const metadata: Metadata = {
  title: 'GDPR Compliance - Your Data Rights | Habitos',
  description: 'Learn about your data protection rights under GDPR and how Habitos protects your personal information.',
  openGraph: {
    title: 'GDPR Compliance | Habitos',
    description: 'Your data protection rights and how we protect your information.',
  },
}

export default function GDPRPage() {
  return (
    <div className="min-h-screen py-16 px-4">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-6">
            <Shield className="h-4 w-4" />
            GDPR Compliance
          </div>
          <h1 className="text-4xl font-bold text-foreground mb-4">GDPR & Data Protection</h1>
          <p className="text-foreground-muted">Last updated: January 2, 2026</p>
        </div>

        {/* Content */}
        <div className="space-y-8">
          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">Our Commitment to GDPR</h2>
            <p className="text-foreground-muted leading-relaxed">
              Habitos is committed to protecting your personal data and respecting your privacy rights 
              under the General Data Protection Regulation (GDPR). This page explains how we comply 
              with GDPR requirements and outlines your rights as a data subject.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">Your Rights Under GDPR</h2>
            <p className="text-foreground-muted leading-relaxed mb-4">
              As a user of Habitos, you have the following rights regarding your personal data:
            </p>
            
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="p-4 bg-card border border-border rounded-xl">
                <div className="flex items-center gap-3 mb-2">
                  <Eye className="h-5 w-5 text-primary" />
                  <h3 className="font-semibold text-foreground">Right to Access</h3>
                </div>
                <p className="text-sm text-foreground-muted">
                  You can request a copy of all personal data we hold about you.
                </p>
              </div>

              <div className="p-4 bg-card border border-border rounded-xl">
                <div className="flex items-center gap-3 mb-2">
                  <Download className="h-5 w-5 text-primary" />
                  <h3 className="font-semibold text-foreground">Right to Portability</h3>
                </div>
                <p className="text-sm text-foreground-muted">
                  Export your data in a machine-readable format (JSON/CSV).
                </p>
              </div>

              <div className="p-4 bg-card border border-border rounded-xl">
                <div className="flex items-center gap-3 mb-2">
                  <Trash2 className="h-5 w-5 text-primary" />
                  <h3 className="font-semibold text-foreground">Right to Erasure</h3>
                </div>
                <p className="text-sm text-foreground-muted">
                  Request deletion of your personal data ("right to be forgotten").
                </p>
              </div>

              <div className="p-4 bg-card border border-border rounded-xl">
                <div className="flex items-center gap-3 mb-2">
                  <UserCheck className="h-5 w-5 text-primary" />
                  <h3 className="font-semibold text-foreground">Right to Rectification</h3>
                </div>
                <p className="text-sm text-foreground-muted">
                  Correct any inaccurate or incomplete personal data.
                </p>
              </div>

              <div className="p-4 bg-card border border-border rounded-xl">
                <div className="flex items-center gap-3 mb-2">
                  <Lock className="h-5 w-5 text-primary" />
                  <h3 className="font-semibold text-foreground">Right to Restrict</h3>
                </div>
                <p className="text-sm text-foreground-muted">
                  Limit how we process your personal data in certain circumstances.
                </p>
              </div>

              <div className="p-4 bg-card border border-border rounded-xl">
                <div className="flex items-center gap-3 mb-2">
                  <Globe className="h-5 w-5 text-primary" />
                  <h3 className="font-semibold text-foreground">Right to Object</h3>
                </div>
                <p className="text-sm text-foreground-muted">
                  Object to processing based on legitimate interests or direct marketing.
                </p>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">How to Exercise Your Rights</h2>
            <div className="space-y-4">
              <div className="p-4 bg-card border border-border rounded-xl">
                <h3 className="font-semibold text-foreground mb-2">Export Your Data</h3>
                <p className="text-sm text-foreground-muted mb-3">
                  Go to Settings → Account → Export Data to download all your personal data in JSON or CSV format.
                </p>
                <Link href="/settings" className="text-sm text-primary hover:underline">
                  Go to Settings →
                </Link>
              </div>

              <div className="p-4 bg-card border border-border rounded-xl">
                <h3 className="font-semibold text-foreground mb-2">Delete Your Account</h3>
                <p className="text-sm text-foreground-muted mb-3">
                  Go to Settings → Account → Delete Account to permanently delete all your data. 
                  This action is irreversible.
                </p>
                <Link href="/settings" className="text-sm text-primary hover:underline">
                  Go to Settings →
                </Link>
              </div>

              <div className="p-4 bg-card border border-border rounded-xl">
                <h3 className="font-semibold text-foreground mb-2">Contact Us</h3>
                <p className="text-sm text-foreground-muted mb-3">
                  For any other GDPR requests or questions, contact our Data Protection team:
                </p>
                <div className="flex items-center gap-3">
                  <Mail className="h-5 w-5 text-primary" />
                  <a href="mailto:privacy@dailyhabitos.online" className="text-primary hover:underline">
                    privacy@dailyhabitos.online
                  </a>
                </div>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">Data We Collect</h2>
            <p className="text-foreground-muted leading-relaxed mb-4">
              We collect and process the following categories of personal data:
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-3 px-4 text-foreground font-semibold">Category</th>
                    <th className="text-left py-3 px-4 text-foreground font-semibold">Data Types</th>
                    <th className="text-left py-3 px-4 text-foreground font-semibold">Purpose</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  <tr>
                    <td className="py-3 px-4 text-foreground">Account Data</td>
                    <td className="py-3 px-4 text-foreground-muted">Email, username, password (hashed)</td>
                    <td className="py-3 px-4 text-foreground-muted">Authentication</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 text-foreground">Profile Data</td>
                    <td className="py-3 px-4 text-foreground-muted">Display name, avatar, bio</td>
                    <td className="py-3 px-4 text-foreground-muted">Personalization</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 text-foreground">Usage Data</td>
                    <td className="py-3 px-4 text-foreground-muted">Habits, completions, streaks</td>
                    <td className="py-3 px-4 text-foreground-muted">Core service</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 text-foreground">Payment Data</td>
                    <td className="py-3 px-4 text-foreground-muted">Transaction IDs (no card details)</td>
                    <td className="py-3 px-4 text-foreground-muted">Billing</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 text-foreground">Technical Data</td>
                    <td className="py-3 px-4 text-foreground-muted">IP address, device info, logs</td>
                    <td className="py-3 px-4 text-foreground-muted">Security & analytics</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">Legal Basis for Processing</h2>
            <p className="text-foreground-muted leading-relaxed mb-4">
              We process your personal data based on the following legal grounds:
            </p>
            <ul className="list-disc list-inside text-foreground-muted space-y-2">
              <li><strong>Contract:</strong> To provide our services as agreed in our Terms of Service</li>
              <li><strong>Consent:</strong> For marketing communications and optional features</li>
              <li><strong>Legitimate Interest:</strong> For security, fraud prevention, and service improvement</li>
              <li><strong>Legal Obligation:</strong> To comply with applicable laws and regulations</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">Data Retention</h2>
            <p className="text-foreground-muted leading-relaxed">
              We retain your personal data only for as long as necessary to provide our services 
              and fulfill the purposes outlined in our Privacy Policy. When you delete your account, 
              we permanently delete your data within 30 days, except where we are required by law 
              to retain certain information.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">Data Security</h2>
            <p className="text-foreground-muted leading-relaxed mb-4">
              We implement appropriate technical and organizational measures to protect your data:
            </p>
            <ul className="list-disc list-inside text-foreground-muted space-y-2">
              <li>Encryption in transit (TLS/SSL) and at rest</li>
              <li>Secure authentication with hashed passwords</li>
              <li>Regular security audits and monitoring</li>
              <li>Access controls and employee training</li>
              <li>Data hosted on secure, GDPR-compliant infrastructure</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">International Transfers</h2>
            <p className="text-foreground-muted leading-relaxed">
              Your data may be processed in countries outside the European Economic Area (EEA). 
              When we transfer data internationally, we ensure appropriate safeguards are in place, 
              such as Standard Contractual Clauses approved by the European Commission.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-foreground mb-4">Complaints</h2>
            <p className="text-foreground-muted leading-relaxed">
              If you believe we have not handled your personal data properly, you have the right 
              to lodge a complaint with your local data protection authority. We encourage you to 
              contact us first so we can address your concerns directly.
            </p>
          </section>

          <section className="pt-4 border-t border-border">
            <p className="text-sm text-foreground-muted">
              Related policies:{' '}
              <Link href="/privacy" className="text-primary hover:underline">Privacy Policy</Link>
              {' • '}
              <Link href="/cookies" className="text-primary hover:underline">Cookie Policy</Link>
              {' • '}
              <Link href="/terms" className="text-primary hover:underline">Terms of Service</Link>
            </p>
          </section>
        </div>
      </div>
    </div>
  )
}
