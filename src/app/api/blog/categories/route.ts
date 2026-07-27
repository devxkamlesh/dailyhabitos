/**
 * Blog Categories API
 * GET /api/blog/categories - List all categories
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/db/server'

export async function GET(request: NextRequest) {
  try {
    const supabase = getServiceClient()

    const { data: categories, error } = await supabase
      .from('blog_category')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true })

    if (error) {
      console.error('Categories fetch error:', error)
      return NextResponse.json({ success: false, error: 'Failed to fetch categories' }, { status: 500 })
    }

    return NextResponse.json({ success: true, data: categories })
  } catch (error) {
    console.error('Categories API error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
