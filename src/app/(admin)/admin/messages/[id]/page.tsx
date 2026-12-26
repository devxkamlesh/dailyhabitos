import Link from 'next/link'
import { notFound } from 'next/navigation'
import { MessageActions } from '@/components/admin/MessageActions'
import { Facts, PageHead, Section, Tag } from '@/components/admin/parts'
import { getMessage } from '@/lib/admin/messages'
import { adminPage } from '@/lib/admin/page'
import { momentIn } from '@/lib/admin/words'
import { kindName } from '@/lib/messages'

export const metadata = { title: 'Message' }

export default async function MessagePage({ params }: { params: Promise<{ id: string }> }) {
  const { user } = await adminPage('messages')
  const message = await getMessage((await params).id)
  if (!message) notFound()
  const TEXT = 'whitespace-pre-wrap text-[15px] leading-relaxed text-foreground [overflow-wrap:anywhere]'

  return (
    <>
      <PageHead title={kindName(message.kind)} back={{ href: '/admin/messages', label: 'All messages' }}>
        <Tag tone={message.answeredAt ? 'green' : 'amber'}>{message.answeredAt ? 'Done' : 'Waiting'}</Tag>
      </PageHead>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-6">
          <Section title="They wrote"><p className={TEXT}>{message.body}</p></Section>
          {message.answer && <Section title="Your answer"><p className={TEXT}>{message.answer}</p></Section>}
        </div>
        <Section title="From">
          <Facts rows={[
            ['Name', message.name ?? 'Not given'],
            ['Email', message.email ?? 'Not given'],
            ['Account', message.accountId ? <Link key="account" href={`/admin/users/${message.accountId}`} className="underline underline-offset-4 hover:text-primary">Open</Link> : 'Not logged in'],
            ['Sent', momentIn(message.at, user.timeZone)],
            ...(message.answeredAt ? [['Done', `${momentIn(message.answeredAt, user.timeZone)}${message.answeredBy ? `, ${message.answeredBy}` : ''}`] as [string, string]] : []),
          ]} />
        </Section>
      </div>
      <MessageActions key={message.answeredAt ?? 'waiting'} id={message.id} email={message.email} done={message.answeredAt !== null} note={message.note ?? ''} />
    </>
  )
}
