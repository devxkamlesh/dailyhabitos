'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { 
  Plus, Search, Filter, Eye, Edit2, Trash2, Calendar, 
  Clock, TrendingUp, FileText, Star, MoreHorizontal,
  CheckCircle, XCircle, Clock3, Archive
} from 'lucide-react'
import { useAuth } from '@/lib/hooks/use-auth'

interface BlogPost {
  id: string
  slug: string
  title: string
  excerpt: string
  featured_image: string | null
  status: 'draft' | 'published' | 'scheduled' | 'archived'
  published_at: string | null
  read_time: number
  view_count: number
  like_count: number
  is_featured: boolean
  created_at: string
  blog_category: {
    id: string
    slug: string
    name: string
    icon: string
    color: string
  } | null
}

interface Category {
  id: string
  slug: string
  name: string
  icon: string
  post_count: number
}

const statusConfig = {
  draft: { label: 'Draft', icon: FileText, color: 'text-gray-400', bg: 'bg-gray-500/20' },
  published: { label: 'Published', icon: CheckCircle, color: 'text-green-400', bg: 'bg-green-500/20' },
  scheduled: { label: 'Scheduled', icon: Clock3, color: 'text-blue-400', bg: 'bg-blue-500/20' },
  archived: { label: 'Archived', icon: Archive, color: 'text-amber-400', bg: 'bg-amber-500/20' },
}

export default function AdminBlogPage() {
  const { session } = useAuth()
  const [posts, setPosts] = useState<BlogPost[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [stats, setStats] = useState({ total: 0, published: 0, draft: 0, views: 0 })

  useEffect(() => {
    fetchPosts()
    fetchCategories()
  }, [session, page, statusFilter, categoryFilter, search])

  async function fetchPosts() {
    if (!session?.access_token) return
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20',
        status: statusFilter === 'all' ? 'all' : statusFilter,
      })
      if (categoryFilter !== 'all') params.set('category', categoryFilter)
      if (search) params.set('search', search)

      const res = await fetch(`/api/blog?${params}`, {
        headers: { Authorization: `Bearer ${session.access_token}` },
      })
      const data = await res.json()
      if (data.success) {
        setPosts(data.data || [])
        setTotalPages(data.pagination?.totalPages || 1)
        
        // Calculate stats
        const allPosts = data.data || []
        setStats({
          total: data.pagination?.total || 0,
          published: allPosts.filter((p: BlogPost) => p.status === 'published').length,
          draft: allPosts.filter((p: BlogPost) => p.status === 'draft').length,
          views: allPosts.reduce((sum: number, p: BlogPost) => sum + p.view_count, 0),
        })
      }
    } catch (error) {
      console.error('Failed to fetch posts:', error)
    } finally {
      setLoading(false)
    }
  }

  async function fetchCategories() {
    try {
      const res = await fetch('/api/blog/categories')
      const data = await res.json()
      if (data.success) setCategories(data.data || [])
    } catch (error) {
      console.error('Failed to fetch categories:', error)
    }
  }

  async function deletePost(slug: string) {
    if (!confirm('Are you sure you want to delete this post?')) return
    try {
      const res = await fetch(`/api/blog/${slug}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${session?.access_token}` },
      })
      if (res.ok) fetchPosts()
    } catch (error) {
      console.error('Failed to delete post:', error)
    }
  }

  async function toggleFeatured(post: BlogPost) {
    try {
      await fetch(`/api/blog/${post.slug}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session?.access_token}` 
        },
        body: JSON.stringify({ is_featured: !post.is_featured }),
      })
      fetchPosts()
    } catch (error) {
      console.error('Failed to update post:', error)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Blog Management</h1>
          <p className="text-sm text-foreground-muted">Create and manage blog posts</p>
        </div>
        <Link
          href="/admin/blog/new"
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
        >
          <Plus size={18} />
          New Post
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-card rounded-xl border border-border p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/20">
              <FileText className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{stats.total}</p>
              <p className="text-xs text-foreground-muted">Total Posts</p>
            </div>
          </div>
        </div>
        <div className="bg-card rounded-xl border border-border p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-green-500/20">
              <CheckCircle className="h-5 w-5 text-green-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{stats.published}</p>
              <p className="text-xs text-foreground-muted">Published</p>
            </div>
          </div>
        </div>
        <div className="bg-card rounded-xl border border-border p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-gray-500/20">
              <FileText className="h-5 w-5 text-gray-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{stats.draft}</p>
              <p className="text-xs text-foreground-muted">Drafts</p>
            </div>
          </div>
        </div>
        <div className="bg-card rounded-xl border border-border p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-500/20">
              <Eye className="h-5 w-5 text-blue-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{stats.views.toLocaleString()}</p>
              <p className="text-xs text-foreground-muted">Total Views</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4">
        <div className="flex-1 min-w-[200px]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground-muted" />
            <input
              type="text"
              placeholder="Search posts..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-background border border-border rounded-lg text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="all">All Status</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="scheduled">Scheduled</option>
          <option value="archived">Archived</option>
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-4 py-2 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="all">All Categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.slug}>
              {cat.icon} {cat.name} ({cat.post_count})
            </option>
          ))}
        </select>
      </div>

      {/* Posts Table */}
      <div className="bg-card rounded-xl border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-surface border-b border-border">
              <tr>
                <th className="text-left px-4 py-3 text-sm font-medium text-foreground-muted">Post</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-foreground-muted">Category</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-foreground-muted">Status</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-foreground-muted">Stats</th>
                <th className="text-left px-4 py-3 text-sm font-medium text-foreground-muted">Date</th>
                <th className="text-right px-4 py-3 text-sm font-medium text-foreground-muted">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-foreground-muted">
                    Loading...
                  </td>
                </tr>
              ) : posts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-foreground-muted">
                    No posts found. Create your first post!
                  </td>
                </tr>
              ) : (
                posts.map((post) => {
                  const status = statusConfig[post.status]
                  const StatusIcon = status.icon
                  return (
                    <tr key={post.id} className="hover:bg-surface/50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {post.featured_image ? (
                            <img
                              src={post.featured_image}
                              alt=""
                              className="w-12 h-12 rounded-lg object-cover"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-lg bg-surface flex items-center justify-center">
                              <FileText className="h-5 w-5 text-foreground-muted" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="font-medium text-foreground truncate max-w-[300px]">
                                {post.title}
                              </p>
                              {post.is_featured && (
                                <Star className="h-4 w-4 text-amber-400 fill-amber-400 flex-shrink-0" />
                              )}
                            </div>
                            <p className="text-xs text-foreground-muted truncate max-w-[300px]">
                              /{post.slug}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {post.blog_category ? (
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs bg-surface">
                            {post.blog_category.icon} {post.blog_category.name}
                          </span>
                        ) : (
                          <span className="text-foreground-muted text-sm">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs ${status.bg} ${status.color}`}>
                          <StatusIcon size={12} />
                          {status.label}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-4 text-sm text-foreground-muted">
                          <span className="flex items-center gap-1">
                            <Eye size={14} /> {post.view_count}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock size={14} /> {post.read_time}m
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-foreground-muted">
                        {post.published_at
                          ? new Date(post.published_at).toLocaleDateString()
                          : new Date(post.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            href={`/blog/${post.slug}`}
                            target="_blank"
                            className="p-2 text-foreground-muted hover:text-foreground hover:bg-surface rounded-lg transition-colors"
                            title="View"
                          >
                            <Eye size={16} />
                          </Link>
                          <Link
                            href={`/admin/blog/${post.slug}`}
                            className="p-2 text-foreground-muted hover:text-foreground hover:bg-surface rounded-lg transition-colors"
                            title="Edit"
                          >
                            <Edit2 size={16} />
                          </Link>
                          <button
                            onClick={() => toggleFeatured(post)}
                            className={`p-2 rounded-lg transition-colors ${
                              post.is_featured
                                ? 'text-amber-400 hover:bg-amber-500/20'
                                : 'text-foreground-muted hover:text-foreground hover:bg-surface'
                            }`}
                            title={post.is_featured ? 'Remove from featured' : 'Mark as featured'}
                          >
                            <Star size={16} className={post.is_featured ? 'fill-current' : ''} />
                          </button>
                          <button
                            onClick={() => deletePost(post.slug)}
                            className="p-2 text-foreground-muted hover:text-red-400 hover:bg-red-500/20 rounded-lg transition-colors"
                            title="Delete"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-border">
            <p className="text-sm text-foreground-muted">
              Page {page} of {totalPages}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page === 1}
                className="px-3 py-1 text-sm border border-border rounded-lg disabled:opacity-50"
              >
                Previous
              </button>
              <button
                onClick={() => setPage(Math.min(totalPages, page + 1))}
                disabled={page === totalPages}
                className="px-3 py-1 text-sm border border-border rounded-lg disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
