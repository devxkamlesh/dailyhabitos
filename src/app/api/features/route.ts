import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

// GET - Fetch all public feature requests
export async function GET() {
  try {
    const { data, error } = await supabase
      .from('feature_request')
      .select('id, title, description, category, status, votes, quarter')
      .eq('is_public', true)
      .order('votes', { ascending: false })

    if (error) throw error

    return NextResponse.json({ features: data })
  } catch (error) {
    console.error('Error fetching features:', error)
    return NextResponse.json({ error: 'Failed to fetch features' }, { status: 500 })
  }
}

// POST - Submit a new feature request
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { title, description, category, email } = body

    if (!title || title.length < 5) {
      return NextResponse.json({ error: 'Title must be at least 5 characters' }, { status: 400 })
    }

    if (title.length > 200) {
      return NextResponse.json({ error: 'Title must be less than 200 characters' }, { status: 400 })
    }

    const { data, error } = await supabase
      .from('feature_request')
      .insert({
        title: title.trim(),
        description: description?.trim() || null,
        category: category || 'general',
        submitted_email: email?.trim() || null,
        status: 'pending',
        votes: 1,
        is_public: false
      })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ success: true, feature: data })
  } catch (error) {
    console.error('Error submitting feature:', error)
    return NextResponse.json({ error: 'Failed to submit feature' }, { status: 500 })
  }
}
