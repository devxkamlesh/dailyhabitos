import Link from 'next/link'
import { LegalPage, MailTo, type LegalSection } from '@/components/site/LegalPage'
import { pageMeta } from '@/lib/site'

export const metadata = pageMeta({
  title: 'GDPR and Data Protection',
  description: 'Your rights under the GDPR, and how to access, export, correct or delete your data in Habitos.',
  path: '/gdpr',
})

const RIGHTS = [
  ['Access', 'Ask for a copy of all personal data we hold about you.'],
  ['Portability', 'Export your data in a machine-readable format (JSON or CSV).'],
  ['Erasure', 'Ask us to delete your personal data ("right to be forgotten").'],
  ['Rectification', 'Correct personal data that is inaccurate or incomplete.'],
  ['Restriction', 'Limit how we process your personal data in certain circumstances.'],
  ['Objection', 'Object to processing based on legitimate interests or for direct marketing.'],
]

const DATA = [
  ['Account', 'Email, name, time zone, password (hashed)', 'Logging in, and knowing when your day ends'],
  ['Profile', 'Avatar, theme and other settings', 'Showing the app the way you like it'],
  ['App', 'Habits, completions, streaks, journal entries, moods, focus sessions', 'Providing the service'],
  ['Technical', 'IP address, device info, logs', 'Security and analytics'],
]

const SECTIONS: LegalSection[] = [
  {
    id: 'commitment',
    title: 'Our commitment',
    body: (
      <p>
        Habitos is committed to protecting your personal data and respecting your rights under the General Data Protection
        Regulation (GDPR). This page explains how we do that and what your rights are.
      </p>
    ),
  },
  {
    id: 'rights',
    title: 'Your rights',
    body: (
      <dl className="grid gap-4 sm:grid-cols-2">
        {RIGHTS.map(([name, text]) => (
          <div key={name} className="rounded-2xl border border-border bg-card p-5">
            <dt className="font-semibold text-foreground">{name}</dt>
            <dd className="mt-1">{text}</dd>
          </div>
        ))}
      </dl>
    ),
  },
  {
    id: 'how',
    title: 'How to use them',
    body: (
      <>
        <h3>Export your data</h3>
        <p>
          Open <Link href="/settings">Settings</Link>, choose Data &amp; Privacy, then the file you want. JSON has everything, and CSV opens in a spreadsheet.
        </p>
        <h3>Delete your account</h3>
        <p>
          Open <Link href="/settings">Settings</Link>, choose Data &amp; Privacy, then Delete my account. You have 7 days to change your mind. After that it cannot be undone.
        </p>
        <h3>Anything else</h3>
        <p>Write to <MailTo address="privacy@dailyhabitos.online" /> and tell us what you need.</p>
      </>
    ),
  },
  {
    id: 'data',
    title: 'Data we collect',
    body: (
      <div className="overflow-x-auto">
        <table>
          <thead>
            <tr><th scope="col">Category</th><th scope="col">Data</th><th scope="col">Purpose</th></tr>
          </thead>
          <tbody>
            {DATA.map((row) => <tr key={row[0]}>{row.map((cell) => <td key={cell}>{cell}</td>)}</tr>)}
          </tbody>
        </table>
      </div>
    ),
  },
  {
    id: 'legal-basis',
    title: 'Legal basis for processing',
    body: (
      <ul>
        <li><strong>Contract:</strong> to provide our services as agreed in our Terms of Service</li>
        <li><strong>Consent:</strong> for marketing emails, analytics cookies and optional features</li>
        <li><strong>Legitimate interest:</strong> for security, fraud prevention, and service improvement</li>
        <li><strong>Legal obligation:</strong> to comply with applicable laws and regulations</li>
      </ul>
    ),
  },
  {
    id: 'retention',
    title: 'How long we keep it',
    body: (
      <p>
        We keep your personal data only for as long as we need it to provide the service and for the purposes in our{' '}
        <Link href="/privacy">privacy policy</Link>. When you delete your account, you have 7 days to change your mind. Then we
        delete your data, and it is gone from our backups within 30 days, except where the law requires us to keep certain information.
      </p>
    ),
  },
  {
    id: 'security',
    title: 'Security',
    body: (
      <ul>
        <li>Encryption in transit (TLS)</li>
        <li>Passwords stored only as a hash</li>
        <li>Optional two-step login</li>
      </ul>
    ),
  },
  {
    id: 'transfers',
    title: 'International transfers',
    body: (
      <p>
        Your data may be processed in countries outside the European Economic Area (EEA). When we transfer data internationally,
        we ensure appropriate safeguards are in place, such as Standard Contractual Clauses approved by the European Commission.
      </p>
    ),
  },
  {
    id: 'complaints',
    title: 'Complaints',
    body: (
      <p>
        If you believe we have not handled your personal data properly, you have the right to lodge a complaint with your local
        data protection authority. We encourage you to contact us first so we can address your concerns directly.
      </p>
    ),
  },
]

export default function GdprPage() {
  return (
    <LegalPage
      title="GDPR and your data"
      path="/gdpr"
      updated="24 December 2026"
      intro="Your rights over your personal data, and where to find the button for each of them."
      sections={SECTIONS}
    />
  )
}
