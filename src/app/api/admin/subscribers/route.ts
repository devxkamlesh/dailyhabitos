/** GET /api/admin/subscribers: everybody who said yes, as a CSV file for the program that sends the newsletter. */

import { NextResponse } from 'next/server'
import { exportSubscribers } from '@/lib/admin/subscribers'
import { adminRoute } from '@/lib/middleware/admin-route'

export const GET = adminRoute('newsletter', { limit: 'sensitive' }, async ({ admin }) =>
  new NextResponse(await exportSubscribers(admin), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="habitos-newsletter-${new Date().toISOString().slice(0, 10)}.csv"`,
      'Cache-Control': 'no-store',
    },
  })
)
