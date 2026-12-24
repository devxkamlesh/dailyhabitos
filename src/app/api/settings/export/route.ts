/**
 * GET /api/settings/export: everything the account holds, as a file.
 * `?file=ticks` or `?file=journal` gives a CSV for a spreadsheet instead of the full JSON.
 */

import { NextResponse } from 'next/server'
import { exportEverything, exportJournalCsv, exportTicksCsv } from '@/lib/auth/export'
import { dayIn } from '@/lib/habits/day'
import { accountRoute } from '@/lib/middleware/account-route'

export const dynamic = 'force-dynamic'

export const GET = accountRoute({ limit: 'api' }, async ({ request, user }) => {
  const file = request.nextUrl.searchParams.get('file')
  const [content, name, type] =
    file === 'ticks' ? [await exportTicksCsv(user.id), 'habits.csv', 'text/csv']
    : file === 'journal' ? [await exportJournalCsv(user.id), 'journal.csv', 'text/csv']
    : [JSON.stringify(await exportEverything(user.id), null, 2), 'everything.json', 'application/json']

  return new NextResponse(content, {
    headers: {
      'Content-Type': `${type}; charset=utf-8`,
      'Content-Disposition': `attachment; filename="habitos-${dayIn(user.timeZone)}-${name}"`,
      'Cache-Control': 'no-store',
    },
  })
})
