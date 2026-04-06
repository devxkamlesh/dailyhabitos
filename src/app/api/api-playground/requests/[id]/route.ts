import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// PUT /api/api-playground/requests/[id] - Update request
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await createClient()
    
    // Get current user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { name, method, url, headers, params: queryParams, body: requestBody, auth, order_index } = body

    if (!name || !method || !url) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Update request (RLS will ensure user owns the collection)
    const { data: updatedRequest, error: updateError } = await supabase
      .from('api_playground_requests')
      .update({
        name: name.trim(),
        method,
        url,
        headers: headers || {},
        params: queryParams || {},
        body: requestBody || null,
        auth: auth || { type: 'none' },
        order_index: order_index !== undefined ? order_index : 0
      })
      .eq('id', id)
      .select()
      .single()

    if (updateError) {
      console.error('Error updating request:', updateError)
      return NextResponse.json({ error: 'Failed to update request' }, { status: 500 })
    }

    if (!updatedRequest) {
      return NextResponse.json({ error: 'Request not found' }, { status: 404 })
    }

    return NextResponse.json({ request: updatedRequest })
  } catch (error) {
    console.error('Error in PUT /api/api-playground/requests/[id]:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// DELETE /api/api-playground/requests/[id] - Delete request
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await createClient()
    
    // Get current user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Delete request (RLS will ensure user owns the collection)
    const { error: deleteError } = await supabase
      .from('api_playground_requests')
      .delete()
      .eq('id', id)

    if (deleteError) {
      console.error('Error deleting request:', deleteError)
      return NextResponse.json({ error: 'Failed to delete request' }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error in DELETE /api/api-playground/requests/[id]:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
