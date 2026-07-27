import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/db/server'
import { validateAdminAuth, adminAuthError } from '@/lib/middleware/admin-auth'

// GET - List all services
export async function GET(request: NextRequest) {
  try {
    // SECURITY: this had no check at all. The public status page reads /api/status.
    const authResult = await validateAdminAuth(request)
    if (!authResult.success || !authResult.context) {
      return adminAuthError(authResult)
    }

    const supabase = createServiceClient()
    
    const { data: services, error } = await supabase
      .from('status_service')
      .select('*')
      .order('display_order')
    
    if (error) throw error
    
    return NextResponse.json({ success: true, data: services })
  } catch (error) {
    console.error('Failed to fetch services:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch services' }, { status: 500 })
  }
}
