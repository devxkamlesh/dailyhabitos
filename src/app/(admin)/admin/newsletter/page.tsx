import { Download, Mail } from 'lucide-react'
import { Empty, Filters, List, PageHead, Pages } from '@/components/admin/parts'
import { RemoveSubscriber } from '@/components/admin/RemoveSubscriber'
import { PLAIN_BUTTON } from '@/components/features/settings/SettingBlock'
import { adminPage } from '@/lib/admin/page'
import { countSubscribers, findSubscribers, LISTS, type List as ListName } from '@/lib/admin/subscribers'
import { dateIn } from '@/lib/admin/words'

export const metadata = { title: 'Newsletter' }

const LABELS: Record<ListName, string> = { members: 'On the list', waiting: 'Not confirmed', stopped: 'Stopped' }
const SINCE: Record<ListName, string> = { members: 'Said yes', waiting: 'Asked', stopped: 'Stopped' }

export default async function NewsletterPage({ searchParams }: { searchParams: Promise<{ q?: string; show?: string; after?: string }> }) {
  const { user } = await adminPage('newsletter')
  const { q = '', show, after } = await searchParams
  const list = LISTS.find((name) => name === show) ?? 'members'
  const [counts, { subscribers, next }] = await Promise.all([countSubscribers(), findSubscribers({ q: String(q), list, after })])

  return (
    <>
      <PageHead title="Newsletter" text="Nobody is on the list before they opened the link in our first email.">
        {counts.members > 0 && <a href="/api/admin/subscribers" download className={PLAIN_BUTTON}><Download className="h-4 w-4" aria-hidden />Download the list</a>}
      </PageHead>
      <p className="rounded-xl border border-border bg-surface p-4 text-sm text-foreground">
        Habitos does not send the newsletter itself. Download the list and load it into the program you send with. Everybody on it has
        their own link to stop: put that link in every newsletter.
      </p>
      <Filters
        path="/admin/newsletter" q={String(q)} name="show" current={list} placeholder="Email"
        options={LISTS.map((value) => ({ value, label: `${LABELS[value]} (${counts[value].toLocaleString('en-US')})` }))}
      />
      {subscribers.length ? (
        <List label="Addresses">
          {subscribers.map((subscriber) => (
            <li key={subscriber.id} className="flex items-center gap-3 px-4 py-3">
              <span className="min-w-0 flex-1 text-sm">
                <span className="block truncate font-medium text-foreground">{subscriber.email}</span>
                <span className="text-foreground-muted">{SINCE[list]} {dateIn(subscriber.at, user.timeZone)}</span>
              </span>
              <RemoveSubscriber id={subscriber.id} email={subscriber.email} />
            </li>
          ))}
        </List>
      ) : (
        <Empty icon={Mail}>{q ? `Nobody found for “${q}”.` : 'Nobody here yet.'}</Empty>
      )}
      <Pages path="/admin/newsletter" parts={{ q: String(q), show: list === 'members' ? null : list }} after={after} next={next} />
    </>
  )
}
