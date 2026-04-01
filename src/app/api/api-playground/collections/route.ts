import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// GET /api/api-playground/collections - Get all collections for current user
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    
    // Get current user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get collections with their requests
    const { data: collections, error: collectionsError } = await supabase
      .from('api_playground_collections')
      .select(`
        *,
        requests:api_playground_requests(*)
      `)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (collectionsError) {
      console.error('Error fetching collections:', collectionsError)
      return NextResponse.json({ error: 'Failed to fetch collections' }, { status: 500 })
    }

    // Sort requests by order_index
    const collectionsWithSortedRequests = collections?.map(collection => ({
      ...collection,
      requests: collection.requests?.sort((a: any, b: any) => a.order_index - b.order_index) || []
    }))

    return NextResponse.json({ collections: collectionsWithSortedRequests || [] })
  } catch (error) {
    console.error('Error in GET /api/api-playground/collections:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST /api/api-playground/collections - Create new collection
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    
    // Get current user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { name, description, is_public } = body

    if (!name || name.trim().length === 0) {
      return NextResponse.json({ error: 'Collection name is required' }, { status: 400 })
    }

    // Create collection
    const { data: collection, error: createError } = await supabase
      .from('api_playground_collections')
      .insert({
        user_id: user.id,
        name: name.trim(),
        description: description?.trim() || null,
        is_public: is_public || false
      })
      .select()
      .single()

    if (createError) {
      console.error('Error creating collection:', createError)
      return NextResponse.json({ error: 'Failed to create collection' }, { status: 500 })
    }

    return NextResponse.json({ collection }, { status: 201 })
  } catch (error) {
    console.error('Error in POST /api/api-playground/collections:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
