import Link from 'next/link'
import { MessageSquare } from 'lucide-react'
import { Empty, Filters, List, PageHead, Pages, Tag } from '@/components/admin/parts'
import { findMessages } from '@/lib/admin/messages'
import { adminPage } from '@/lib/admin/page'
import { dateIn } from '@/lib/admin/words'
import { kindName } from '@/lib/messages'

export const metadata = { title: 'Messages' }

export default async function MessagesPage({ searchParams }: { searchParams: Promise<{ q?: string; show?: string; after?: string }> }) {
  const { user } = await adminPage('messages')
  const { q = '', show, after } = await searchParams
  const answered = show === 'done'
  const { messages, next } = await findMessages({ q: String(q), answered, after })

  return (
    <>
      <PageHead title="Messages" text="From the contact page, and from Feedback in the app." />
      <Filters
        path="/admin/messages" q={String(q)} name="show" current={answered ? 'done' : 'waiting'} placeholder="Name, email or words"
        options={[{ value: 'waiting', label: 'Waiting' }, { value: 'done', label: 'Done' }]}
      />
      {messages.length ? (
        <List label="Messages">
          {messages.map((message) => (
            <li key={message.id}>
              <Link href={`/admin/messages/${message.id}`} className="block p-4 transition-colors hover:bg-card-hover focus-visible:bg-card-hover focus-visible:outline-none">
                <span className="flex items-center justify-between gap-3">
                  <span className="truncate text-sm font-medium text-foreground">{message.name ?? message.email ?? 'Somebody'}</span>
                  <span className="shrink-0 text-sm text-foreground-muted">{dateIn(message.at, user.timeZone)}</span>
                </span>
                <span className="mt-1 line-clamp-2 text-sm text-foreground-muted [overflow-wrap:anywhere]">{message.body}</span>
                <span className="mt-2 flex gap-1.5"><Tag tone={message.kind === 'bug' ? 'red' : 'plain'}>{kindName(message.kind)}</Tag>{message.note && <Tag tone="blue">Note</Tag>}</span>
              </Link>
            </li>
          ))}
        </List>
      ) : (
        <Empty icon={MessageSquare}>{q ? `Nothing found for “${q}”.` : answered ? 'Nothing here yet.' : 'Everything is answered.'}</Empty>
      )}
      <Pages path="/admin/messages" parts={{ q: String(q), show: answered ? 'done' : null }} after={after} next={next} />
    </>
  )
}
