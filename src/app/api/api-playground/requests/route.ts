import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// POST /api/api-playground/requests - Create new request
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    
    // Get current user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { collection_id, name, method, url, headers, params, body: requestBody, auth, order_index } = body

    if (!collection_id || !name || !method || !url) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Verify collection belongs to user
    const { data: collection, error: collectionError } = await supabase
      .from('api_playground_collections')
      .select('id')
      .eq('id', collection_id)
      .eq('user_id', user.id)
      .single()

    if (collectionError || !collection) {
      return NextResponse.json({ error: 'Collection not found' }, { status: 404 })
    }

    // Create request
    const { data: newRequest, error: createError } = await supabase
      .from('api_playground_requests')
      .insert({
        collection_id,
        name: name.trim(),
        method,
        url,
        headers: headers || {},
        params: params || {},
        body: requestBody || null,
        auth: auth || { type: 'none' },
        order_index: order_index || 0
      })
      .select()
      .single()

    if (createError) {
      console.error('Error creating request:', createError)
      return NextResponse.json({ error: 'Failed to create request' }, { status: 500 })
    }

    return NextResponse.json({ request: newRequest }, { status: 201 })
  } catch (error) {
    console.error('Error in POST /api/api-playground/requests:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
