import type { NextResponse } from 'next/server'
import { checkAdmin, type Admin, type Refusal } from '@/lib/admin/access'
import type { Area } from '@/lib/admin/roles'
import { accountRoute, problem } from './account-route'

const REFUSED: Record<Refusal, string> = {
  'not-admin': 'This is only for admins.',
  address: 'The admin area cannot be used from this internet address.',
  'two-step': 'Turn on two-step login first. It is in Settings, under Security.',
  role: 'Your admin role does not cover this.',
}

type Options<B> = Parameters<typeof accountRoute<B>>[0]
type Input<B> = Parameters<Parameters<typeof accountRoute<B>>[1]>[0]

/** Like `accountRoute`, for an admin whose role covers this area. */
export function adminRoute<B = undefined>(area: Area, options: Options<B>, handler: (input: Input<B> & { admin: Admin }) => Promise<NextResponse>) {
  return accountRoute<B>(options, async (input) => {
    const admin = await checkAdmin(input.user.id, input.request.headers, area)
    return typeof admin === 'string' ? problem(REFUSED[admin], 403) : handler({ ...input, admin })
  })
}
