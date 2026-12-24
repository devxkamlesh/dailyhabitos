import { entrySearch } from '@/lib/journal/input'
import { searchEntries } from '@/lib/journal/store'
import { accountRoute, ok, problem } from '@/lib/middleware/account-route'

/** GET /api/journal?q=rain&mood=4&before=2026-12-01: entries, the newest first. */
export const GET = accountRoute({ limit: 'api' }, async ({ user, request }) => {
  const search = entrySearch.safeParse(Object.fromEntries(request.nextUrl.searchParams))
  return search.success ? ok(await searchEntries(user.id, search.data)) : problem('That search does not work.')
})
