import Link from 'next/link'
import { Ban, Download, Lock, UserCheck } from 'lucide-react'
import { LegalPage, MailTo, type LegalSection } from '@/components/site/LegalPage'
import { CARD, IconTile } from '@/components/site/ui'
import { pageMeta } from '@/lib/site'

export const metadata = pageMeta({
  title: 'Privacy Policy',
  description: 'What Habitos stores about you, why, who else can see it, and how to export or delete it.',
  path: '/privacy',
})

const SHORT = [
  { icon: Ban, tone: 'pink', text: 'We do not sell your data, and we show no adverts.' },
  { icon: Lock, tone: 'blue', text: 'Journal entries and habits are not public.' },
  { icon: Download, tone: 'green', text: 'You can download everything in one click.' },
  { icon: UserCheck, tone: 'purple', text: 'You can delete your account and everything in it yourself.' },
] as const

const SECTIONS: LegalSection[] = [
  {
    id: 'introduction',
    title: '1. Introduction',
    body: (
      <>
        <p>
          Habitos (&quot;we&quot;, &quot;our&quot;, or &quot;us&quot;) is committed to protecting your privacy. This policy
          explains how we collect, use, disclose, and safeguard your information when you use our habit tracking application
          and website at dailyhabitos.online.
        </p>
        <p>
          <strong>Note:</strong> Habitos is an independent project created and maintained by an individual developer. It is
          not a registered company.
        </p>
      </>
    ),
  },
  {
    id: 'information-we-collect',
    title: '2. Information we collect',
    body: (
      <>
        <h3>Personal information</h3>
        <ul>
          <li>Email address, for your account and to contact you</li>
          <li>The name you give us, and the avatar you pick</li>
          <li>Your time zone, so your day ends at your midnight</li>
          <li>What you write to us, with your name and email address, so we can answer</li>
          <li>Your email address on the newsletter list, if you ask for it and confirm it</li>
        </ul>
        <h3>What you put into the app</h3>
        <ul>
          <li>Habits and when you completed them</li>
          <li>Journal entries and moods</li>
          <li>Focus sessions</li>
        </ul>
        <h3>Technical information</h3>
        <ul>
          <li>Pages visited and features used</li>
          <li>Device information, such as browser and operating system</li>
          <li>IP address, for security and to limit abuse</li>
          <li>If you turn on reminders, the address your browser gives us for sending notifications to that device</li>
        </ul>
        <h3>What stays on your device</h3>
        <p>
          So that the app opens without internet, your browser keeps a copy of your habits, and any ticks that are still
          waiting to be sent. The copy is removed when you log out. Ticks that were not sent yet stay on the device, and
          are sent when you log in there again.
        </p>
      </>
    ),
  },
  {
    id: 'how-we-use',
    title: '3. How we use it',
    body: (
      <ul>
        <li>To provide and maintain the service</li>
        <li>To personalize your experience</li>
        <li>To send the reminders you turn on</li>
        <li>To improve the app, based on overall usage patterns</li>
        <li>To tell you about important updates and new features</li>
        <li>To answer you when you contact us</li>
      </ul>
    ),
  },
  {
    id: 'storage-security',
    title: '4. Storage and security',
    body: (
      <>
        <p>Your data is stored in a PostgreSQL database run by a hosting provider. To protect it:</p>
        <ul>
          <li>Data is encrypted on its way between your device and our server</li>
          <li>Passwords are stored only as a scrypt hash, so we cannot read them</li>
          <li>You can see where you are logged in, and log those devices out</li>
          <li>You can turn on two-step login</li>
        </ul>
        <h3>What we can see ourselves</h3>
        <p>
          The people who run Habitos have an admin page. It shows your name, email address, time zone, when you joined and
          were last here, and numbers such as how many habits you have. It does not show the names of your habits, your
          notes or your journal. It opens only with two-step login, and every change made there is written down.
        </p>
      </>
    ),
  },
  {
    id: 'data-sharing',
    title: '5. Who we share it with',
    body: (
      <>
        <p>We do not sell your personal information. We may share limited data with:</p>
        <ul>
          <li>Service providers we need to run Habitos, such as hosting, email and analytics</li>
          <li>
            The company behind your browser (such as Google, Apple, Mozilla or Microsoft), which delivers the reminders you
            turn on. They are encrypted, so it cannot read them.
          </li>
          <li>Legal authorities, when the law requires it</li>
        </ul>
      </>
    ),
  },
  {
    id: 'your-rights',
    title: '6. Your rights',
    body: (
      <>
        <p>You have these rights, as the GDPR (the data protection law of the European Union) describes them:</p>
        <ul>
          <li><strong>Access:</strong> get a copy of all personal data we hold about you</li>
          <li><strong>Portability:</strong> export your data as JSON or CSV</li>
          <li><strong>Erasure:</strong> have your account and its data deleted</li>
          <li><strong>Rectification:</strong> correct data that is wrong or incomplete</li>
          <li><strong>Restriction and objection:</strong> limit how we use your data, or say no to it, also for marketing emails</li>
          <li><strong>Withdraw consent</strong> at any time</li>
        </ul>
        <h3>How to use them</h3>
        <ul>
          <li><strong>Export:</strong> open <Link href="/settings?section=data">Settings, Data &amp; privacy</Link> and choose the file you want. JSON has everything, and CSV opens in a spreadsheet.</li>
          <li><strong>Delete:</strong> in the same place, choose Delete my account. You have 7 days to change your mind. After that it cannot be undone.</li>
          <li><strong>Anything else:</strong> write to <MailTo address="privacy@dailyhabitos.online" /> and tell us what you need.</li>
        </ul>
        <p>
          If you believe we have not handled your data properly, you can complain to your local data protection authority. Please
          write to us first, so we can put it right.
        </p>
      </>
    ),
  },
  {
    id: 'legal-basis',
    title: '7. Why we may use your data, and for how long',
    body: (
      <>
        <ul>
          <li><strong>Contract:</strong> to provide the service, as agreed in our <Link href="/terms">terms</Link></li>
          <li><strong>Consent:</strong> for marketing emails, analytics cookies and optional features</li>
          <li><strong>Legitimate interest:</strong> for security, preventing fraud and improving the service</li>
          <li><strong>Legal obligation:</strong> to follow the law</li>
        </ul>
        <p>
          We keep your data only for as long as we need it. When you delete your account, you have 7 days to change your mind. Then
          we delete your data, and it is gone from our backups within 30 days, except where the law requires us to keep something.
        </p>
        <p>
          Your data may be processed outside the European Economic Area. Then we make sure it is protected, for example with the
          Standard Contractual Clauses of the European Commission.
        </p>
      </>
    ),
  },
  {
    id: 'cookies',
    title: '8. Cookies',
    body: (
      <p>
        We use cookies and similar technologies to keep you logged in and to understand how the app is used. The{' '}
        <Link href="/cookies">cookie policy</Link> lists them.
      </p>
    ),
  },
  {
    id: 'childrens-privacy',
    title: '9. Children',
    body: (
      <p>
        Habitos is not intended for children under 13, and we do not knowingly collect personal information from them. If you
        believe a child has given us data, contact us and we will remove it.
      </p>
    ),
  },
  {
    id: 'changes',
    title: '10. Changes to this policy',
    body: (
      <p>
        We may update this policy from time to time. We will post the new version on this page and change the date at the top.
      </p>
    ),
  },
  {
    id: 'contact',
    title: '11. Contact',
    body: <p>Questions about this policy: <MailTo address="privacy@dailyhabitos.online" /></p>,
  },
]

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy policy"
      path="/privacy"
      updated="27 December 2026"
      intro="A habit tracker learns a lot about you. This page says what we store, why, and how to get it back or have it removed."
      sections={SECTIONS}
      short={
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {SHORT.map((s) => (
            <li key={s.text} className={`${CARD} p-5`}>
              <IconTile icon={s.icon} tone={s.tone} size="sm" />
              <p className="mt-3 text-[15px] font-medium leading-snug">{s.text}</p>
            </li>
          ))}
        </ul>
      }
    />
  )
}
