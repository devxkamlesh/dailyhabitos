import { NextRequest, NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'

// GET - Get single incident
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const supabase = createServiceClient()
    
    const { data: incident, error } = await supabase
      .from('status_incident')
      .select(`
        *,
        updates:status_incident_update(*),
        affected_services:status_incident_service(
          service:status_service(id, name)
        )
      `)
      .eq('id', id)
      .single()
    
    if (error) throw error
    
    return NextResponse.json({ success: true, data: incident })
  } catch (error) {
    console.error('Failed to fetch incident:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch incident' }, { status: 500 })
  }
}

// PATCH - Update incident (add update, change status)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const userSupabase = await createClient()
    const { data: { user } } = await userSupabase.auth.getUser()
    
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { status, message, severity } = body

    const supabase = createServiceClient()

    // Update incident status/severity if provided
    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() }
    if (status) {
      updates.status = status
      if (status === 'resolved') {
        updates.resolved_at = new Date().toISOString()
      }
    }
    if (severity) updates.severity = severity

    const { error: updateError } = await supabase
      .from('status_incident')
      .update(updates)
      .eq('id', id)

    if (updateError) throw updateError

    // Add update message if provided
    if (message) {
      await supabase
        .from('status_incident_update')
        .insert({
          incident_id: id,
          message,
          status: status || 'monitoring',
          created_by: user.id,
        })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Failed to update incident:', error)
    return NextResponse.json({ success: false, error: 'Failed to update incident' }, { status: 500 })
  }
}

// DELETE - Delete incident
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const userSupabase = await createClient()
    const { data: { user } } = await userSupabase.auth.getUser()
    
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const supabase = createServiceClient()

    const { error } = await supabase
      .from('status_incident')
      .delete()
      .eq('id', id)

    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Failed to delete incident:', error)
    return NextResponse.json({ success: false, error: 'Failed to delete incident' }, { status: 500 })
  }
}
