import Link from 'next/link'
import { ConsentChoice } from '@/components/Analytics'
import { LegalPage, MailTo, type LegalSection } from '@/components/site/LegalPage'
import { pageMeta } from '@/lib/site'

export const metadata = pageMeta({
  title: 'Cookie Policy',
  description: 'The cookies Habitos sets, what each one does, how long it lasts, and how to refuse it.',
  path: '/cookies',
})

const COOKIES = [
  ['__Host-dhos_session', 'Keeps you logged in', '30 days after your last visit, or until you log out'],
  ['habitos_code', 'Remembers that your password was right while you enter your two-step code', '10 minutes'],
  ['dhos_oauth_*', 'Protect logging in with Google', '10 minutes'],
  ['_ga, _ga_*', 'Google Analytics: counts visits and page views. Only set if you say yes.', 'Up to 2 years'],
]

const SECTIONS: LegalSection[] = [
  {
    id: 'what',
    title: 'What cookies are',
    body: (
      <p>
        Cookies are small text files that a website stores on your device. They let it recognise your browser, for example to
        keep you logged in.
      </p>
    ),
  },
  {
    id: 'list',
    title: 'Cookies we use',
    body: (
      <div className="overflow-x-auto">
        <table>
          <thead>
            <tr><th scope="col">Name</th><th scope="col">What it does</th><th scope="col">Lasts</th></tr>
          </thead>
          <tbody>
            {COOKIES.map(([name, use, time]) => (
              <tr key={name}><td className="font-mono text-xs [overflow-wrap:anywhere]">{name}</td><td>{use}</td><td>{time}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    ),
  },
  {
    id: 'storage',
    title: 'Settings saved in your browser',
    body: (
      <>
        <p>Some choices are saved in your browser&apos;s own storage. They stay on your device:</p>
        <ul>
          <li>Light, dark or system theme</li>
          <li>Your answer about analytics cookies</li>
          <li>Your last focus timer length and mode</li>
          <li>Whether the sidebar is folded, and the period shown on the dashboard chart</li>
        </ul>
      </>
    ),
  },
  {
    id: 'third-party',
    title: 'Third parties',
    body: (
      <p>
        If you say yes, we use Google Analytics to see which pages are visited. Google sets its own cookies for this. If you log in with Google,
        Google also uses its cookies on its own login page.
      </p>
    ),
  },
  {
    id: 'manage',
    title: 'Managing cookies',
    body: (
      <>
        <ul>
          <li><strong>In your browser:</strong> most browsers let you refuse or delete cookies in their settings</li>
          <li><strong>Google Analytics:</strong> change your answer here</li>
        </ul>
        <ConsentChoice />
        <p>Without the login cookie you can read this website, but you cannot use your account.</p>
      </>
    ),
  },
  {
    id: 'changes',
    title: 'Updates to this policy',
    body: <p>We may update this policy from time to time. Changes are posted on this page with a new date.</p>,
  },
  {
    id: 'contact',
    title: 'Contact',
    body: (
      <p>
        Questions about cookies: <MailTo address="privacy@dailyhabitos.online" />. The{' '}
        <Link href="/privacy">privacy policy</Link> covers everything else we store.
      </p>
    ),
  },
]

export default function CookiesPage() {
  return (
    <LegalPage
      title="Cookie policy"
      path="/cookies"
      updated="24 December 2026"
      intro="Which cookies Habitos sets, what each one is for, and how to refuse them."
      sections={SECTIONS}
    />
  )
}
