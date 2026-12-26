import Link from 'next/link'
import { UserSearch } from 'lucide-react'
import { Empty, Filters, List, PageHead, Pages, Tag } from '@/components/admin/parts'
import { UserAvatar } from '@/components/shared/UserAvatar'
import { adminPage } from '@/lib/admin/page'
import { ROLE_WORDS } from '@/lib/admin/roles'
import { findPeople, SHOW, type Show } from '@/lib/admin/users'
import { dateIn } from '@/lib/admin/words'

export const metadata = { title: 'Users' }

const LABELS: Record<Show, string> = { all: 'Everybody', admins: 'Admins', closed: 'Closed', leaving: 'Leaving' }

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ q?: string; show?: string; after?: string }> }) {
  const { user } = await adminPage('users')
  const { q = '', show: asked, after } = await searchParams
  const show = SHOW.find((s) => s === asked) ?? 'all'
  const { people, next } = await findPeople({ q: String(q), show, after })

  return (
    <>
      <PageHead title="Users" text="You see numbers and dates here, never what somebody wrote." />
      <Filters path="/admin/users" q={String(q)} name="show" current={show} options={SHOW.map((value) => ({ value, label: LABELS[value] }))} placeholder="Name or email" />
      {people.length ? (
        <List label="Users">
          {people.map((person) => (
            <li key={person.id}>
              <Link href={`/admin/users/${person.id}`} className="flex items-center gap-3 p-4 transition-colors hover:bg-card-hover focus-visible:bg-card-hover focus-visible:outline-none">
                <UserAvatar userId={person.id} avatar={person.avatar} size={40} className="shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-foreground">{person.name}</span>
                  <span className="block truncate text-sm text-foreground-muted">{person.email}</span>
                </span>
                <span className="flex shrink-0 flex-wrap justify-end gap-1.5 max-sm:max-w-28">
                  {person.role && <Tag tone="blue">{ROLE_WORDS[person.role].name}</Tag>}
                  {person.closed && <Tag tone="red">Closed</Tag>}
                  {person.deleteAt && <Tag tone="amber">Leaving</Tag>}
                  {!person.confirmed && <span className="max-sm:hidden"><Tag>Email not confirmed</Tag></span>}
                </span>
                <span className="hidden w-28 shrink-0 text-right text-sm text-foreground-muted lg:block">{dateIn(person.joinedAt, user.timeZone)}</span>
              </Link>
            </li>
          ))}
        </List>
      ) : (
        <Empty icon={UserSearch}>{q ? `Nobody found for “${q}”.` : 'Nobody here.'}</Empty>
      )}
      <Pages path="/admin/users" parts={{ q: String(q), show: show === 'all' ? null : show }} after={after} next={next} />
    </>
  )
}
