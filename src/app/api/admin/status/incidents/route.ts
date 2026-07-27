import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/db/server'
import { validateAdminAuth, adminAuthError } from '@/lib/middleware/admin-auth'

// GET - List all incidents
export async function GET(request: NextRequest) {
  try {
    // SECURITY: this had no check at all. The public status page reads /api/status,
    // which is the endpoint meant to be unauthenticated; this one is not.
    const authResult = await validateAdminAuth(request)
    if (!authResult.success || !authResult.context) {
      return adminAuthError(authResult)
    }

    const supabase = createServiceClient()
    
    const { data: incidents, error } = await supabase
      .from('status_incident')
      .select(`
        *,
        updates:status_incident_update(*),
        affected_services:status_incident_service(
          service:status_service(id, name)
        )
      `)
      .order('created_at', { ascending: false })
    
    if (error) throw error
    
    return NextResponse.json({ success: true, data: incidents })
  } catch (error) {
    console.error('Failed to fetch incidents:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch incidents' }, { status: 500 })
  }
}

// POST - Create new incident
export async function POST(request: NextRequest) {
  try {
    // SECURITY: this only checked that the caller was signed in, so any registered
    // user could post an incident to the public status page. Authentication is not
    // authorization.
    const authResult = await validateAdminAuth(request)
    if (!authResult.success || !authResult.context) {
      return adminAuthError(authResult)
    }
    const adminId = authResult.context.userId

    const body = await request.json()
    const { title, severity, message, affectedServices } = body

    if (!title || !message) {
      return NextResponse.json({ success: false, error: 'Title and message are required' }, { status: 400 })
    }

    const supabase = createServiceClient()

    // Create incident
    const { data: incident, error: incidentError } = await supabase
      .from('status_incident')
      .insert({
        title,
        severity: severity || 'minor',
        status: 'investigating',
        created_by: adminId,
      })
      .select()
      .single()

    if (incidentError) throw incidentError

    // Add initial update
    await supabase
      .from('status_incident_update')
      .insert({
        incident_id: incident.id,
        message,
        status: 'investigating',
        created_by: adminId,
      })

    // Link affected services
    if (affectedServices?.length > 0) {
      await supabase
        .from('status_incident_service')
        .insert(
          affectedServices.map((serviceId: string) => ({
            incident_id: incident.id,
            service_id: serviceId,
          }))
        )
    }

    return NextResponse.json({ success: true, data: incident })
  } catch (error) {
    console.error('Failed to create incident:', error)
    return NextResponse.json({ success: false, error: 'Failed to create incident' }, { status: 500 })
  }
}
