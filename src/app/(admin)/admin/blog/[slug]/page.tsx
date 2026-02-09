'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { 
  ArrowLeft, Save, Eye, Image, Tag, Calendar, Clock,
  FileText, Star, MessageSquare, List, Settings, Sparkles, Trash2, History
} from 'lucide-react'
import { useAuth } from '@/lib/hooks/use-auth'

interface Category {
  id: string
  slug: string
  name: string
  icon: string
}

interface Revision {
  id: string
  revision_number: number
  title: string
  change_summary: string
  created_at: string
}

export default function EditBlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params)
  const router = useRouter()
  const { session } = useAuth()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [categories, setCategories] = useState<Category[]>([])
  const [revisions, setRevisions] = useState<Revision[]>([])
  const [activeTab, setActiveTab] = useState<'content' | 'seo' | 'settings' | 'history'>('content')
  
  const [formData, setFormData] = useState({
    title: '',
    slug: '',
    excerpt: '',
    content: '',
    featured_image: '',
    featured_image_alt: '',
    og_image: '',
    category_id: '',
    tags: [] as string[],
    tagInput: '',
    meta_title: '',
    meta_description: '',
    meta_keywords: [] as string[],
    canonical_url: '',
    status: 'draft' as 'draft' | 'published' | 'scheduled' | 'archived',
    scheduled_at: '',
    is_featured: false,
    allow_comments: true,
    show_toc: true,
    view_count: 0,
    like_count: 0,
  })

  useEffect(() => {
    fetchPost()
    fetchCategories()
  }, [slug, session])

  async function fetchPost() {
    if (!session?.access_token) return
    try {
      const res = await fetch(`/api/blog/${slug}?view=false`, {
        headers: { Authorization: `Bearer ${session.access_token}` },
      })
      const data = await res.json()
      if (data.success && data.data) {
        const post = data.data
        setFormData({
          title: post.title || '',
          slug: post.slug || '',
          excerpt: post.excerpt || '',
          content: post.content || '',
          featured_image: post.featured_image || '',
          featured_image_alt: post.featured_image_alt || '',
          og_image: post.og_image || '',
          category_id: post.category_id || '',
          tags: post.tags || [],
          tagInput: '',
          meta_title: post.meta_title || '',
          meta_description: post.meta_description || '',
          meta_keywords: post.meta_keywords || [],
          canonical_url: post.canonical_url || '',
          status: post.status || 'draft',
          scheduled_at: post.scheduled_at || '',
          is_featured: post.is_featured || false,
          allow_comments: post.allow_comments !== false,
          show_toc: post.show_toc !== false,
          view_count: post.view_count || 0,
          like_count: post.like_count || 0,
        })
      }
    } catch (error) {
      console.error('Failed to fetch post:', error)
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

  function addTag() {
    if (formData.tagInput.trim() && !formData.tags.includes(formData.tagInput.trim())) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, prev.tagInput.trim()],
        tagInput: ''
      }))
    }
  }

  function removeTag(tag: string) {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(t => t !== tag)
    }))
  }

  async function handleSubmit(publishNow = false) {
    if (!formData.title || !formData.content) {
      alert('Title and content are required')
      return
    }

    setSaving(true)
    try {
      const res = await fetch(`/api/blog/${slug}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session?.access_token}`,
        },
        body: JSON.stringify({
          ...formData,
          newSlug: formData.slug !== slug ? formData.slug : undefined,
          status: publishNow ? 'published' : formData.status,
        }),
      })

      const data = await res.json()
      if (data.success) {
        if (formData.slug !== slug) {
          router.push(`/admin/blog/${formData.slug}`)
        } else {
          fetchPost()
        }
        alert('Post saved successfully!')
      } else {
        alert(data.error || 'Failed to save post')
      }
    } catch (error) {
      console.error('Failed to save post:', error)
      alert('Failed to save post')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!confirm('Are you sure you want to delete this post? This cannot be undone.')) return
    
    try {
      const res = await fetch(`/api/blog/${slug}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${session?.access_token}` },
      })
      if (res.ok) {
        router.push('/admin/blog')
      }
    } catch (error) {
      console.error('Failed to delete post:', error)
    }
  }

  const wordCount = formData.content.split(/\s+/).filter(Boolean).length
  const readTime = Math.max(1, Math.ceil(wordCount / 200))

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link
            href="/admin/blog"
            className="p-2 hover:bg-surface rounded-lg transition-colors"
          >
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Edit Post</h1>
            <p className="text-sm text-foreground-muted">
              {formData.view_count} views • {formData.like_count} likes
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href={`/blog/${slug}`}
            target="_blank"
            className="flex items-center gap-2 px-4 py-2 border border-border rounded-lg hover:bg-surface transition-colors"
          >
            <Eye size={16} />
            Preview
          </Link>
          <button
            onClick={() => handleSubmit(false)}
            disabled={saving}
            className="flex items-center gap-2 px-4 py-2 border border-border rounded-lg hover:bg-surface transition-colors disabled:opacity-50"
          >
            <Save size={16} />
            Save
          </button>
          {formData.status !== 'published' && (
            <button
              onClick={() => handleSubmit(true)}
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              <Sparkles size={16} />
              Publish
            </button>
          )}
          <button
            onClick={handleDelete}
            className="flex items-center gap-2 px-4 py-2 text-red-400 border border-red-500/30 rounded-lg hover:bg-red-500/10 transition-colors"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-surface rounded-lg w-fit">
        {[
          { id: 'content', label: 'Content', icon: FileText },
          { id: 'seo', label: 'SEO', icon: Eye },
          { id: 'settings', label: 'Settings', icon: Settings },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as typeof activeTab)}
            className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? 'bg-card text-foreground shadow-sm'
                : 'text-foreground-muted hover:text-foreground'
            }`}
          >
            <tab.icon size={16} />
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {activeTab === 'content' && (
            <>
              {/* Title */}
              <div className="bg-card rounded-xl border border-border p-6">
                <input
                  type="text"
                  placeholder="Post title..."
                  value={formData.title}
                  onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  className="w-full text-3xl font-bold bg-transparent border-none outline-none text-foreground placeholder:text-foreground-muted"
                />
                <div className="mt-2 flex items-center gap-2 text-sm text-foreground-muted">
                  <span>Slug:</span>
                  <input
                    type="text"
                    value={formData.slug}
                    onChange={(e) => setFormData(prev => ({ ...prev, slug: e.target.value }))}
                    className="flex-1 bg-transparent border-none outline-none text-foreground"
                    placeholder="post-url-slug"
                  />
                </div>
              </div>

              {/* Excerpt */}
              <div className="bg-card rounded-xl border border-border p-6">
                <label className="block text-sm font-medium text-foreground mb-2">
                  Excerpt
                </label>
                <textarea
                  placeholder="Brief description of the post..."
                  value={formData.excerpt}
                  onChange={(e) => setFormData(prev => ({ ...prev, excerpt: e.target.value }))}
                  rows={3}
                  className="w-full bg-background border border-border rounded-lg px-4 py-3 text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                />
              </div>

              {/* Content */}
              <div className="bg-card rounded-xl border border-border p-6">
                <div className="flex items-center justify-between mb-4">
                  <label className="text-sm font-medium text-foreground">
                    Content (Markdown)
                  </label>
                  <div className="flex items-center gap-4 text-sm text-foreground-muted">
                    <span>{wordCount} words</span>
                    <span className="flex items-center gap-1">
                      <Clock size={14} /> {readTime} min read
                    </span>
                  </div>
                </div>
                <textarea
                  placeholder="Write your post content here..."
                  value={formData.content}
                  onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
                  rows={20}
                  className="w-full bg-background border border-border rounded-lg px-4 py-3 text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary resize-y font-mono text-sm"
                />
              </div>
            </>
          )}

          {activeTab === 'seo' && (
            <div className="bg-card rounded-xl border border-border p-6 space-y-6">
              <h3 className="text-lg font-semibold text-foreground">SEO Settings</h3>
              
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Meta Title
                </label>
                <input
                  type="text"
                  placeholder={formData.title || 'SEO title'}
                  value={formData.meta_title}
                  onChange={(e) => setFormData(prev => ({ ...prev, meta_title: e.target.value }))}
                  maxLength={70}
                  className="w-full bg-background border border-border rounded-lg px-4 py-3 text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary"
                />
                <p className="mt-1 text-xs text-foreground-muted">
                  {(formData.meta_title || formData.title).length}/70
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Meta Description
                </label>
                <textarea
                  placeholder={formData.excerpt || 'SEO description'}
                  value={formData.meta_description}
                  onChange={(e) => setFormData(prev => ({ ...prev, meta_description: e.target.value }))}
                  maxLength={160}
                  rows={3}
                  className="w-full bg-background border border-border rounded-lg px-4 py-3 text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                />
                <p className="mt-1 text-xs text-foreground-muted">
                  {(formData.meta_description || formData.excerpt).length}/160
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Canonical URL
                </label>
                <input
                  type="url"
                  placeholder="https://example.com/original-post"
                  value={formData.canonical_url}
                  onChange={(e) => setFormData(prev => ({ ...prev, canonical_url: e.target.value }))}
                  className="w-full bg-background border border-border rounded-lg px-4 py-3 text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              {/* Preview */}
              <div className="p-4 bg-surface rounded-lg">
                <p className="text-xs text-foreground-muted mb-2">Google Preview</p>
                <div className="space-y-1">
                  <p className="text-blue-500 text-lg">
                    {formData.meta_title || formData.title || 'Post Title'}
                  </p>
                  <p className="text-green-600 text-sm">
                    dailyhabitos.online/blog/{formData.slug}
                  </p>
                  <p className="text-sm text-foreground-muted line-clamp-2">
                    {formData.meta_description || formData.excerpt || 'Description...'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="bg-card rounded-xl border border-border p-6 space-y-6">
              <h3 className="text-lg font-semibold text-foreground">Post Settings</h3>
              
              <div className="space-y-4">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.is_featured}
                    onChange={(e) => setFormData(prev => ({ ...prev, is_featured: e.target.checked }))}
                    className="w-5 h-5 rounded border-border text-primary focus:ring-primary"
                  />
                  <div>
                    <p className="font-medium text-foreground">Featured Post</p>
                    <p className="text-sm text-foreground-muted">Show prominently on blog</p>
                  </div>
                </label>

                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.allow_comments}
                    onChange={(e) => setFormData(prev => ({ ...prev, allow_comments: e.target.checked }))}
                    className="w-5 h-5 rounded border-border text-primary focus:ring-primary"
                  />
                  <div>
                    <p className="font-medium text-foreground">Allow Comments</p>
                    <p className="text-sm text-foreground-muted">Let readers comment</p>
                  </div>
                </label>

                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.show_toc}
                    onChange={(e) => setFormData(prev => ({ ...prev, show_toc: e.target.checked }))}
                    className="w-5 h-5 rounded border-border text-primary focus:ring-primary"
                  />
                  <div>
                    <p className="font-medium text-foreground">Show Table of Contents</p>
                    <p className="text-sm text-foreground-muted">Auto-generate from headings</p>
                  </div>
                </label>
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Featured Image */}
          <div className="bg-card rounded-xl border border-border p-6">
            <label className="block text-sm font-medium text-foreground mb-3">
              Featured Image
            </label>
            {formData.featured_image ? (
              <div className="relative">
                <img
                  src={formData.featured_image}
                  alt="Featured"
                  className="w-full aspect-video object-cover rounded-lg"
                />
                <button
                  onClick={() => setFormData(prev => ({ ...prev, featured_image: '' }))}
                  className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full"
                >
                  ×
                </button>
              </div>
            ) : (
              <div className="border-2 border-dashed border-border rounded-lg p-8 text-center">
                <Image className="h-8 w-8 mx-auto text-foreground-muted mb-2" />
                <p className="text-sm text-foreground-muted">Enter image URL</p>
              </div>
            )}
            <input
              type="url"
              placeholder="https://example.com/image.jpg"
              value={formData.featured_image}
              onChange={(e) => setFormData(prev => ({ ...prev, featured_image: e.target.value }))}
              className="mt-3 w-full bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          {/* Category */}
          <div className="bg-card rounded-xl border border-border p-6">
            <label className="block text-sm font-medium text-foreground mb-3">
              Category
            </label>
            <select
              value={formData.category_id}
              onChange={(e) => setFormData(prev => ({ ...prev, category_id: e.target.value }))}
              className="w-full bg-background border border-border rounded-lg px-3 py-2 text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="">Select category</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.icon} {cat.name}
                </option>
              ))}
            </select>
          </div>

          {/* Tags */}
          <div className="bg-card rounded-xl border border-border p-6">
            <label className="block text-sm font-medium text-foreground mb-3">
              Tags
            </label>
            <div className="flex gap-2 mb-3">
              <input
                type="text"
                placeholder="Add tag..."
                value={formData.tagInput}
                onChange={(e) => setFormData(prev => ({ ...prev, tagInput: e.target.value }))}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
                className="flex-1 bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <button onClick={addTag} className="px-3 py-2 bg-primary text-white rounded-lg text-sm">
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {formData.tags.map((tag) => (
                <span key={tag} className="inline-flex items-center gap-1 px-2 py-1 bg-surface rounded-full text-xs">
                  <Tag size={12} />
                  {tag}
                  <button onClick={() => removeTag(tag)} className="ml-1 text-foreground-muted hover:text-foreground">×</button>
                </span>
              ))}
            </div>
          </div>

          {/* Status */}
          <div className="bg-card rounded-xl border border-border p-6">
            <label className="block text-sm font-medium text-foreground mb-3">
              Status
            </label>
            <select
              value={formData.status}
              onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value as typeof formData.status }))}
              className="w-full bg-background border border-border rounded-lg px-3 py-2 text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="scheduled">Scheduled</option>
              <option value="archived">Archived</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  )
}
