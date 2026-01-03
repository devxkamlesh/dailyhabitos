import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

    const serviceClient = createServiceClient()

    // Insert dismissal record
    const { error } = await serviceClient
      .from('announcement_dismissal')
      .upsert({
        user_id: user.id,
        announcement_id: id,
        dismissed_at: new Date().toISOString(),
      }, { onConflict: 'user_id,announcement_id' })

    if (error) {
      console.error('Error dismissing announcement:', error)
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Announcement dismiss error:', error)
    return NextResponse.json({ success: false, error: 'Failed to dismiss announcement' }, { status: 500 })
  }
}
