import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'

// GET - List all services
export async function GET() {
  try {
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
