import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ActionLog } from '@/components/admin/ActionLog'
import { Facts, PageHead, Section, Tag } from '@/components/admin/parts'
import { UserActions } from '@/components/admin/UserActions'
import { latestActions } from '@/lib/admin/log'
import { adminPage } from '@/lib/admin/page'
import { may, ROLE_WORDS } from '@/lib/admin/roles'
import { getPerson } from '@/lib/admin/users'
import { dateIn, momentIn } from '@/lib/admin/words'
import { longDay } from '@/lib/habits/words'
import { kindName } from '@/lib/messages'

export const metadata = { title: 'User' }

export default async function UserPage({ params }: { params: Promise<{ id: string }> }) {
  const { admin, user } = await adminPage('users')
  const { id } = await params
  const person = await getPerson(id)
  if (!person) notFound()
  const actions = await latestActions(10, `user:${person.id}`)
  const number = (value: number) => value.toLocaleString('en-US')

  return (
    <>
      <PageHead title={person.name} text={person.email} back={{ href: '/admin/users', label: 'All users' }}>
        <div className="flex flex-wrap gap-1.5">
          {person.role && <Tag tone="blue">{ROLE_WORDS[person.role].name}</Tag>}
          {person.closed && <Tag tone="red">Closed</Tag>}
          {!person.confirmed && <Tag tone="amber">Email not confirmed</Tag>}
          {person.deleteAt && <Tag tone="amber">Will be deleted {dateIn(person.deleteAt, user.timeZone)}</Tag>}
        </div>
      </PageHead>
      {person.closed && person.closedReason && <p className="rounded-xl border border-border bg-surface p-4 text-sm text-foreground">Closed because: {person.closedReason}</p>}

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Section title="Account">
          <Facts rows={[
            ['Joined', dateIn(person.joinedAt, user.timeZone)],
            ['Last seen', person.seenAt ? momentIn(person.seenAt, user.timeZone) : 'Never'],
            ['Email', person.confirmed ? 'Confirmed' : 'Not confirmed'],
            ['Logs in with', [person.password && 'Password', person.google && 'Google'].filter(Boolean).join(' and ')],
            ['Two-step login', person.twoStep ? 'On' : 'Off'],
            ['Logged in on', `${person.sessions} ${person.sessions === 1 ? 'device' : 'devices'}`],
            ['Time zone', person.timeZone],
          ]} />
        </Section>
        <Section title="Use">
          <Facts rows={[
            ['Habits', number(person.habits)],
            ['Days with a tick', number(person.daysTicked)],
            ['Last tick', person.lastTick ? longDay(person.lastTick) : 'None yet'],
            ['Focus time', `${number(person.focusMinutes)} min`],
            ['Days in the journal', number(person.journalDays)],
            ['Devices with reminders', number(person.notificationDevices)],
          ]} />
        </Section>
      </div>

      {person.messages.length > 0 && may(admin.role, 'messages') && (
        <Section title="Messages">
          <ul className="space-y-2 text-sm">
            {person.messages.map((message) => (
              <li key={message.id} className="flex items-center justify-between gap-3">
                <Link href={`/admin/messages/${message.id}`} className="font-medium text-foreground underline decoration-foreground/30 underline-offset-4 hover:text-primary">
                  {kindName(message.kind)}, {dateIn(message.at, user.timeZone)}
                </Link>
                <Tag tone={message.answered ? 'green' : 'amber'}>{message.answered ? 'Done' : 'Waiting'}</Tag>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <UserActions
        id={person.id} name={person.name} email={person.email} role={person.role} closed={person.closed} sessions={person.sessions}
        yourself={person.id === admin.id} owner={admin.role === 'owner'}
      />
      {actions.length > 0 && <Section title="What admins did here"><ActionLog entries={actions} timeZone={user.timeZone} /></Section>}
    </>
  )
}
