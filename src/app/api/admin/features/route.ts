import { getServiceClient } from '@/lib/db/server'
import { NextRequest, NextResponse } from 'next/server'
import { validateAdminAuth, adminAuthError } from '@/lib/middleware/admin-auth'

const supabase = getServiceClient()

// GET - Fetch all feature requests (admin)
export async function GET(request: NextRequest) {
  const authResult = await validateAdminAuth(request)
  if (!authResult.success) {
    return adminAuthError(authResult)
  }

  try {
    const { data, error } = await supabase
      .from('feature_request')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) throw error

    return NextResponse.json({ features: data })
  } catch (error) {
    console.error('Error fetching features:', error)
    return NextResponse.json({ error: 'Failed to fetch features' }, { status: 500 })
  }
}
