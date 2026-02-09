/**
 * Blog Posts API
 * GET /api/blog - List published posts
 * POST /api/blog - Create new post (admin only)
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { validateAuth } from '@/lib/middleware/auth'
import { env } from '@/lib/config/env'

function getServiceClient() {
  return createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY || env.SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = Math.min(parseInt(searchParams.get('limit') || '10'), 50)
    const category = searchParams.get('category')
    const tag = searchParams.get('tag')
    const featured = searchParams.get('featured') === 'true'
    const search = searchParams.get('search')
    const status = searchParams.get('status') || 'published'
    const offset = (page - 1) * limit

    const supabase = getServiceClient()

    let query = supabase
      .from('blog_post')
      .select(`
        id, slug, title, excerpt, featured_image, featured_image_alt,
        category_id, tags, author_name, author_avatar,
        status, published_at, read_time, view_count, like_count,
        is_featured, created_at,
        blog_category (id, slug, name, icon, color)
      `, { count: 'exact' })

    // Filter by status (admin can see all, public only sees published)
    if (status === 'all') {
      // Admin request - validate auth
      const authResult = await validateAuth(request)
      if (!authResult.success) {
        query = query.eq('status', 'published')
      }
    } else {
      query = query.eq('status', status)
    }

    // Apply filters
    if (category) {
      const { data: cat } = await supabase
        .from('blog_category')
        .select('id')
        .eq('slug', category)
        .single()
      if (cat) query = query.eq('category_id', cat.id)
    }

    if (tag) {
      query = query.contains('tags', [tag])
    }

    if (featured) {
      query = query.eq('is_featured', true)
    }

    if (search) {
      query = query.or(`title.ilike.%${search}%,excerpt.ilike.%${search}%`)
    }

    // Order and paginate
    query = query
      .order('is_featured', { ascending: false })
      .order('published_at', { ascending: false, nullsFirst: false })
      .range(offset, offset + limit - 1)

    const { data: posts, error, count } = await query

    if (error) {
      console.error('Blog fetch error:', error)
      return NextResponse.json({ success: false, error: 'Failed to fetch posts' }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      data: posts,
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit),
      },
    })
  } catch (error) {
    console.error('Blog API error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    // Validate admin auth
    const authResult = await validateAuth(request)
    if (!authResult.success || !authResult.context) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const supabase = getServiceClient()

    // Check if user is admin
    const { data: adminRole } = await supabase
      .from('user_admin_role')
      .select('role')
      .eq('user_id', authResult.context.userId)
      .single()

    if (!adminRole) {
      return NextResponse.json({ success: false, error: 'Admin access required' }, { status: 403 })
    }

    const body = await request.json()
    const {
      title, slug, excerpt, content, content_html,
      featured_image, featured_image_alt, 
      // SEO fields
      og_image, og_title, og_description,
      twitter_image, twitter_title, twitter_description,
      category_id, tags,
      meta_title, meta_description, meta_keywords, canonical_url,
      focus_keyword, noindex, nofollow,
      status, scheduled_at,
      is_featured, allow_comments, show_toc,
    } = body

    if (!title || !slug || !content) {
      return NextResponse.json({ success: false, error: 'Title, slug, and content are required' }, { status: 400 })
    }

    // Get author info
    const { data: profile } = await supabase
      .from('user_profile')
      .select('display_name, avatar_url')
      .eq('user_id', authResult.context.userId)
      .single()

    // Calculate read time
    const wordCount = content.split(/\s+/).filter(Boolean).length
    const readTime = Math.max(1, Math.ceil(wordCount / 200))

    const postData = {
      title,
      slug: slug.toLowerCase().replace(/[^a-z0-9-]/g, '-'),
      excerpt: excerpt || content.slice(0, 300).replace(/[#*`]/g, '').trim(),
      content,
      content_html,
      featured_image,
      featured_image_alt,
      // SEO - Open Graph
      og_image: og_image || featured_image,
      og_title: og_title || meta_title || title,
      og_description: og_description || meta_description || excerpt,
      // SEO - Twitter
      twitter_image: twitter_image || og_image || featured_image,
      twitter_title: twitter_title || og_title || meta_title || title,
      twitter_description: twitter_description || og_description || meta_description || excerpt,
      // SEO - Meta
      meta_title: meta_title || title.slice(0, 70),
      meta_description: meta_description || excerpt?.slice(0, 160),
      meta_keywords: meta_keywords || tags || [],
      canonical_url,
      focus_keyword,
      noindex: noindex || false,
      nofollow: nofollow || false,
      // Categorization
      category_id,
      tags: tags || [],
      // Author
      author_id: authResult.context.userId,
      author_name: profile?.display_name || 'Habitos Team',
      author_avatar: profile?.avatar_url,
      // Status & Scheduling
      status: status || 'draft',
      published_at: status === 'published' ? new Date().toISOString() : null,
      scheduled_at: status === 'scheduled' ? scheduled_at : null,
      // Settings
      read_time: readTime,
      is_featured: is_featured || false,
      allow_comments: allow_comments !== false,
      show_toc: show_toc !== false,
    }

    const { data: post, error } = await supabase
      .from('blog_post')
      .insert(postData)
      .select()
      .single()

    if (error) {
      if (error.code === '23505') {
        return NextResponse.json({ success: false, error: 'Slug already exists' }, { status: 409 })
      }
      console.error('Blog create error:', error)
      return NextResponse.json({ success: false, error: 'Failed to create post' }, { status: 500 })
    }

    return NextResponse.json({ success: true, data: post }, { status: 201 })
  } catch (error) {
    console.error('Blog POST error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
