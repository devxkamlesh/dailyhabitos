import { redirect } from 'next/navigation'
import { SettingsPageClient } from '@/components/features/settings'
import { getCurrentUser } from '@/lib/auth/server'
import { loginMethods } from '@/lib/auth/service'
import { twoStepStatus } from '@/lib/auth/two-step'
import { queryOne } from '@/lib/db/pg'

export const metadata = { title: 'Settings' }

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ section?: string }> }) {
  const user = await getCurrentUser()
  if (!user) redirect('/auth/expired?next=/settings')

  const [{ section }, methods, twoStep, profile] = await Promise.all([
    searchParams,
    loginMethods(user.id),
    twoStepStatus(user.id),
    queryOne<{ sound: boolean; reminders: boolean; from: string | null; until: string | null }>(
      `select sound, push_reminders as reminders, to_char(quiet_from, 'HH24:MI') as "from", to_char(quiet_until, 'HH24:MI') as until
         from profile where account_id = $1`,
      [user.id]
    ),
  ])

  const phone = {
    reminders: profile?.reminders ?? true,
    quiet: profile?.from && profile.until ? { from: profile.from, until: profile.until } : null,
  }
  return <SettingsPageClient user={user} section={section} sound={profile?.sound ?? true} phone={phone} methods={methods} twoStep={twoStep} />
}
