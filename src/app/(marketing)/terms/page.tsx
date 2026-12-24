import { LegalPage, MailTo, type LegalSection } from '@/components/site/LegalPage'
import { pageMeta } from '@/lib/site'

export const metadata = pageMeta({
  title: 'Terms of Service',
  description: 'The rules for using Habitos: accounts, acceptable use, your content, and what we are and are not responsible for.',
  path: '/terms',
})

const SECTIONS: LegalSection[] = [
  {
    id: 'acceptance',
    title: '1. Acceptance of terms',
    body: (
      <>
        <p>
          By accessing or using Habitos (dailyhabitos.online), you agree to be bound by these Terms of Service. If you do not
          agree to these terms, please do not use our service.
        </p>
        <p>
          <strong>Note:</strong> Habitos is an independent project created and maintained by an individual developer. It is
          not a registered company.
        </p>
      </>
    ),
  },
  {
    id: 'service',
    title: '2. Description of service',
    body: (
      <p>
        Habitos is a habit tracking application that helps users build and maintain positive habits. Our service includes habit
        tracking, a focus timer, journaling, insights and streak badges.
      </p>
    ),
  },
  {
    id: 'accounts',
    title: '3. User accounts',
    body: (
      <ul>
        <li>You must provide accurate and complete information when creating an account</li>
        <li>You are responsible for maintaining the security of your account</li>
        <li>You must be at least 13 years old to use our service</li>
        <li>One person may not maintain more than one account</li>
        <li>You are responsible for all activity that occurs under your account</li>
      </ul>
    ),
  },
  {
    id: 'acceptable-use',
    title: '4. Acceptable use',
    body: (
      <>
        <p>You agree not to:</p>
        <ul>
          <li>Use the service for any illegal purpose</li>
          <li>Harass, abuse, or harm other users</li>
          <li>Upload malicious code or attempt to hack the service</li>
          <li>Impersonate others or provide false information</li>
          <li>Spam or send unsolicited communications</li>
          <li>Violate any applicable laws or regulations</li>
          <li>Attempt to reverse engineer the service</li>
          <li>Use automated systems to access the service without permission</li>
        </ul>
      </>
    ),
  },
  {
    id: 'content',
    title: '5. User content',
    body: (
      <p>
        You retain ownership of content you create (habits, journal entries, etc.). By using our service, you grant us a license
        to store and display your content as necessary to provide the service. Public content may be visible to other users.
      </p>
    ),
  },
  { id: 'price', title: '6. Price', body: <p>Habitos is free to use. We do not take payments in the app.</p> },
  {
    id: 'intellectual-property',
    title: '7. Intellectual property',
    body: (
      <p>
        Habitos and its original content, features, and functionality are owned by us and are protected by international
        copyright, trademark, and other intellectual property laws.
      </p>
    ),
  },
  {
    id: 'termination',
    title: '8. Termination',
    body: (
      <p>
        We may terminate or suspend your account at any time for violations of these terms. You may delete your account at any
        time through the app settings. Upon termination, your right to use the service will immediately cease.
      </p>
    ),
  },
  {
    id: 'warranties',
    title: '9. Disclaimer of warranties',
    body: (
      <p>
        The service is provided &quot;as is&quot; without warranties of any kind. We do not guarantee that the service will be
        uninterrupted, secure, or error-free. We are not responsible for any health or lifestyle outcomes from using our service.
      </p>
    ),
  },
  {
    id: 'liability',
    title: '10. Limitation of liability',
    body: (
      <p>
        To the maximum extent permitted by law, we shall not be liable for any indirect, incidental, special, consequential, or
        punitive damages resulting from your use of the service.
      </p>
    ),
  },
  {
    id: 'changes',
    title: '11. Changes to terms',
    body: (
      <p>
        We reserve the right to modify these terms at any time. We will notify users of significant changes via email or in-app
        notification. Continued use of the service after changes constitutes acceptance of the new terms.
      </p>
    ),
  },
  {
    id: 'law',
    title: '12. Governing law',
    body: (
      <p>
        These terms shall be governed by and construed in accordance with the laws of India, without regard to conflict of law
        principles.
      </p>
    ),
  },
  {
    id: 'contact',
    title: '13. Contact',
    body: <p>Questions about these terms: <MailTo address="legal@dailyhabitos.online" /></p>,
  },
]

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of service"
      path="/terms"
      updated="24 December 2026"
      intro="The rules for using Habitos, and what you can expect from us in return."
      sections={SECTIONS}
    />
  )
}
