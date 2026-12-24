import { LegalPage, MailTo, type LegalSection } from '@/components/site/LegalPage'
import { pageMeta } from '@/lib/site'

export const metadata = pageMeta({
  title: 'Open Source Licenses',
  description: 'The open source software Habitos is built with, and the license of each package.',
  path: '/licenses',
})

const PACKAGES: { id: string; title: string; items: [name: string, license: string][] }[] = [
  { id: 'framework', title: 'Framework', items: [['Next.js', 'MIT'], ['React', 'MIT'], ['Tailwind CSS', 'MIT'], ['TypeScript', 'Apache-2.0']] },
  {
    id: 'interface',
    title: 'Interface',
    items: [
      ['Lucide icons', 'ISC'], ['Radix UI', 'MIT'], ['Framer Motion', 'MIT'], ['NumberFlow', 'MIT'], ['Recharts', 'MIT'], ['DiceBear', 'MIT'],
      ['React PDF', 'MIT'], ['qrcode', 'MIT'], ['clsx', 'MIT'], ['tailwind-merge', 'MIT'], ['class-variance-authority', 'Apache-2.0'],
      ['Inter typeface', 'OFL-1.1'],
    ],
  },
  {
    id: 'server',
    title: 'Server',
    items: [
      ['node-postgres', 'MIT'], ['Zod', 'MIT'], ['bcrypt.js', 'BSD-3-Clause'], ['OTPAuth', 'MIT'], ['Resend', 'MIT'], ['web-push', 'MPL-2.0'],
      ['pako', 'MIT and Zlib'],
    ],
  },
]

const SECTIONS: LegalSection[] = [
  ...PACKAGES.map(({ id, title, items }) => ({
    id,
    title,
    body: (
      <table>
        <thead><tr><th scope="col">Package</th><th scope="col">License</th></tr></thead>
        <tbody>{items.map(([name, license]) => <tr key={name}><td>{name}</td><td>{license}</td></tr>)}</tbody>
      </table>
    ),
  })),
  {
    id: 'question',
    title: 'Something missing?',
    body: <p>If a package is missing or listed wrongly, write to <MailTo address="legal@dailyhabitos.online" />.</p>,
  },
]

export default function LicensesPage() {
  return (
    <LegalPage
      title="Built on other people's work"
      path="/licenses"
      intro="Habitos uses these open source packages. Thank you to everyone who writes and looks after them."
      sections={SECTIONS}
    />
  )
}
