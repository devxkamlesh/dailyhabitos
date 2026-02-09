/**
 * Single Blog Post API
 * GET /api/blog/[slug] - Get post by slug
 * PUT /api/blog/[slug] - Update post (admin only)
 * DELETE /api/blog/[slug] - Delete post (admin only)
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

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params
    const { searchParams } = new URL(request.url)
    const incrementView = searchParams.get('view') !== 'false'
    const sessionId = searchParams.get('session')

    const supabase = getServiceClient()

    // Get post with category
    const { data: post, error } = await supabase
      .from('blog_post')
      .select(`
        *,
        blog_category (id, slug, name, icon, color)
      `)
      .eq('slug', slug)
      .single()

    if (error || !post) {
      return NextResponse.json({ success: false, error: 'Post not found' }, { status: 404 })
    }

    // Check if post is published (or user is admin)
    if (post.status !== 'published') {
      const authResult = await validateAuth(request)
      if (!authResult.success) {
        return NextResponse.json({ success: false, error: 'Post not found' }, { status: 404 })
      }
      
      const { data: adminRole } = await supabase
        .from('user_admin_role')
        .select('role')
        .eq('user_id', authResult.context?.userId)
        .single()
      
      if (!adminRole) {
        return NextResponse.json({ success: false, error: 'Post not found' }, { status: 404 })
      }
    }

    // Increment view count
    if (incrementView && post.status === 'published') {
      await supabase.rpc('increment_blog_view', { 
        p_post_id: post.id, 
        p_session_id: sessionId 
      })
    }

    // Get related posts
    const { data: relatedPosts } = await supabase
      .from('blog_post')
      .select('id, slug, title, excerpt, featured_image, read_time, published_at')
      .eq('status', 'published')
      .eq('category_id', post.category_id)
      .neq('id', post.id)
      .order('published_at', { ascending: false })
      .limit(3)

    return NextResponse.json({
      success: true,
      data: {
        ...post,
        related_posts: relatedPosts || [],
      },
    })
  } catch (error) {
    console.error('Blog GET error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params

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

    // Get existing post
    const { data: existingPost } = await supabase
      .from('blog_post')
      .select('id, content, title')
      .eq('slug', slug)
      .single()

    if (!existingPost) {
      return NextResponse.json({ success: false, error: 'Post not found' }, { status: 404 })
    }

    const body = await request.json()
    const {
      title, newSlug, excerpt, content, content_html,
      featured_image, featured_image_alt, og_image,
      category_id, tags,
      meta_title, meta_description, meta_keywords, canonical_url,
      status, scheduled_at,
      is_featured, allow_comments, show_toc,
    } = body

    // Save revision if content changed
    if (content && content !== existingPost.content) {
      const { data: lastRevision } = await supabase
        .from('blog_post_revision')
        .select('revision_number')
        .eq('post_id', existingPost.id)
        .order('revision_number', { ascending: false })
        .limit(1)
        .single()

      await supabase.from('blog_post_revision').insert({
        post_id: existingPost.id,
        title: existingPost.title,
        content: existingPost.content,
        revision_number: (lastRevision?.revision_number || 0) + 1,
        editor_id: authResult.context.userId,
        change_summary: body.change_summary || 'Content updated',
      })
    }

    const updateData: Record<string, unknown> = { updated_at: new Date().toISOString() }

    if (title !== undefined) updateData.title = title
    if (newSlug !== undefined) updateData.slug = newSlug.toLowerCase().replace(/[^a-z0-9-]/g, '-')
    if (excerpt !== undefined) updateData.excerpt = excerpt
    if (content !== undefined) updateData.content = content
    if (content_html !== undefined) updateData.content_html = content_html
    if (featured_image !== undefined) updateData.featured_image = featured_image
    if (featured_image_alt !== undefined) updateData.featured_image_alt = featured_image_alt
    if (og_image !== undefined) updateData.og_image = og_image
    if (category_id !== undefined) updateData.category_id = category_id
    if (tags !== undefined) updateData.tags = tags
    if (meta_title !== undefined) updateData.meta_title = meta_title
    if (meta_description !== undefined) updateData.meta_description = meta_description
    if (meta_keywords !== undefined) updateData.meta_keywords = meta_keywords
    if (canonical_url !== undefined) updateData.canonical_url = canonical_url
    if (is_featured !== undefined) updateData.is_featured = is_featured
    if (allow_comments !== undefined) updateData.allow_comments = allow_comments
    if (show_toc !== undefined) updateData.show_toc = show_toc

    // Handle status changes
    if (status !== undefined) {
      updateData.status = status
      if (status === 'published') {
        updateData.published_at = new Date().toISOString()
        updateData.scheduled_at = null
      } else if (status === 'scheduled' && scheduled_at) {
        updateData.scheduled_at = scheduled_at
        updateData.published_at = null
      }
    }

    const { data: post, error } = await supabase
      .from('blog_post')
      .update(updateData)
      .eq('slug', slug)
      .select()
      .single()

    if (error) {
      if (error.code === '23505') {
        return NextResponse.json({ success: false, error: 'Slug already exists' }, { status: 409 })
      }
      console.error('Blog update error:', error)
      return NextResponse.json({ success: false, error: 'Failed to update post' }, { status: 500 })
    }

    return NextResponse.json({ success: true, data: post })
  } catch (error) {
    console.error('Blog PUT error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params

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

    const { error } = await supabase
      .from('blog_post')
      .delete()
      .eq('slug', slug)

    if (error) {
      console.error('Blog delete error:', error)
      return NextResponse.json({ success: false, error: 'Failed to delete post' }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Blog DELETE error:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
