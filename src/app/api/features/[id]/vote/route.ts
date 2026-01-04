import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

// POST - Vote for a feature
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0] || 
               request.headers.get('x-real-ip') || 
               'unknown'

    // Check if already voted by IP
    const { data: existingVote } = await supabase
      .from('feature_vote')
      .select('id')
      .eq('feature_id', id)
      .eq('voter_ip', ip)
      .single()

    if (existingVote) {
      return NextResponse.json({ error: 'You have already voted for this feature' }, { status: 400 })
    }

    // Add vote
    const { error: voteError } = await supabase
      .from('feature_vote')
      .insert({
        feature_id: id,
        voter_ip: ip
      })

    if (voteError) throw voteError

    // Get updated vote count
    const { data: feature } = await supabase
      .from('feature_request')
      .select('votes')
      .eq('id', id)
      .single()

    return NextResponse.json({ success: true, votes: feature?.votes || 0 })
  } catch (error) {
    console.error('Error voting:', error)
    return NextResponse.json({ error: 'Failed to vote' }, { status: 500 })
  }
}
