'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { 
  ArrowLeft, Save, Eye, Image, Tag, Clock, Globe, Search,
  FileText, Star, Settings, Sparkles, AlertCircle, CheckCircle,
  Calendar, Link2, Share2, BarChart3
} from 'lucide-react'
import { useAuth } from '@/lib/hooks/use-auth'

interface Category {
  id: string
  slug: string
  name: string
  icon: string
}

export default function NewBlogPostPage() {
  const router = useRouter()
  const { session } = useAuth()
  const [saving, setSaving] = useState(false)
  const [categories, setCategories] = useState<Category[]>([])
  const [activeTab, setActiveTab] = useState<'content' | 'seo' | 'social' | 'settings'>('content')
  const [seoScore, setSeoScore] = useState(0)
  
  const [formData, setFormData] = useState({
    title: '',
    slug: '',
    excerpt: '',
    content: '',
    featured_image: '',
    featured_image_alt: '',
    og_image: '',
    og_title: '',
    og_description: '',
    twitter_image: '',
    twitter_title: '',
    twitter_description: '',
    category_id: '',
    tags: [] as string[],
    tagInput: '',
    meta_title: '',
    meta_description: '',
    meta_keywords: [] as string[],
    keywordInput: '',
    canonical_url: '',
    focus_keyword: '',
    status: 'draft' as 'draft' | 'published' | 'scheduled',
    scheduled_at: '',
    is_featured: false,
    allow_comments: true,
    show_toc: true,
    noindex: false,
    nofollow: false,
  })

  useEffect(() => {
    fetchCategories()
  }, [])

  // Auto-generate slug from title
  useEffect(() => {
    if (formData.title && !formData.slug) {
      setFormData(prev => ({
        ...prev,
        slug: formData.title
          .toLowerCase()
          .replace(/[^a-z0-9\s-]/g, '')
          .replace(/\s+/g, '-')
          .slice(0, 100)
      }))
    }
  }, [formData.title])

  // Calculate SEO score
  useEffect(() => {
    let score = 0
    const title = formData.meta_title || formData.title
    const desc = formData.meta_description || formData.excerpt
    const keyword = formData.focus_keyword.toLowerCase()

    // Title checks (30 points)
    if (title.length >= 30 && title.length <= 60) score += 15
    else if (title.length > 0) score += 5
    if (keyword && title.toLowerCase().includes(keyword)) score += 15

    // Description checks (25 points)
    if (desc.length >= 120 && desc.length <= 160) score += 15
    else if (desc.length > 0) score += 5
    if (keyword && desc.toLowerCase().includes(keyword)) score += 10

    // Content checks (25 points)
    if (formData.content.length > 300) score += 10
    if (keyword && formData.content.toLowerCase().includes(keyword)) score += 10
    if (formData.content.includes('##')) score += 5 // Has headings

    // Image checks (10 points)
    if (formData.featured_image) score += 5
    if (formData.featured_image_alt) score += 5

    // Other checks (10 points)
    if (formData.slug.length > 0) score += 5
    if (formData.tags.length > 0) score += 5

    setSeoScore(score)
  }, [formData])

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
    setFormData(prev => ({ ...prev, tags: prev.tags.filter(t => t !== tag) }))
  }

  function addKeyword() {
    if (formData.keywordInput.trim() && !formData.meta_keywords.includes(formData.keywordInput.trim())) {
      setFormData(prev => ({
        ...prev,
        meta_keywords: [...prev.meta_keywords, prev.keywordInput.trim()],
        keywordInput: ''
      }))
    }
  }

  function removeKeyword(kw: string) {
    setFormData(prev => ({ ...prev, meta_keywords: prev.meta_keywords.filter(k => k !== kw) }))
  }

  async function handleSubmit(publishNow = false) {
    if (!formData.title || !formData.content) {
      alert('Title and content are required')
      return
    }

    setSaving(true)
    try {
      const submitData = {
        ...formData,
        status: publishNow ? 'published' : formData.status,
        meta_keywords: formData.meta_keywords.length > 0 ? formData.meta_keywords : formData.tags,
        // Use custom OG fields or fallback to meta
        og_title: formData.og_title || formData.meta_title || formData.title,
        og_description: formData.og_description || formData.meta_description || formData.excerpt,
        og_image: formData.og_image || formData.featured_image,
        twitter_title: formData.twitter_title || formData.og_title || formData.meta_title || formData.title,
        twitter_description: formData.twitter_description || formData.og_description || formData.meta_description || formData.excerpt,
        twitter_image: formData.twitter_image || formData.og_image || formData.featured_image,
      }

      const res = await fetch('/api/blog', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session?.access_token}`,
        },
        body: JSON.stringify(submitData),
      })

      const data = await res.json()
      if (data.success) {
        router.push('/admin/blog')
      } else {
        alert(data.error || 'Failed to create post')
      }
    } catch (error) {
      console.error('Failed to create post:', error)
      alert('Failed to create post')
    } finally {
      setSaving(false)
    }
  }

  const wordCount = formData.content.split(/\s+/).filter(Boolean).length
  const readTime = Math.max(1, Math.ceil(wordCount / 200))

  const getSeoScoreColor = () => {
    if (seoScore >= 80) return 'text-green-400'
    if (seoScore >= 50) return 'text-yellow-400'
    return 'text-red-400'
  }

  const getSeoScoreBg = () => {
    if (seoScore >= 80) return 'bg-green-500/20'
    if (seoScore >= 50) return 'bg-yellow-500/20'
    return 'bg-red-500/20'
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/admin/blog" className="p-2 hover:bg-surface rounded-lg transition-colors">
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-foreground">New Blog Post</h1>
            <p className="text-sm text-foreground-muted">Create a new article with full SEO optimization</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {/* SEO Score Badge */}
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full ${getSeoScoreBg()}`}>
            <BarChart3 size={16} className={getSeoScoreColor()} />
            <span className={`text-sm font-medium ${getSeoScoreColor()}`}>SEO: {seoScore}%</span>
          </div>
          <button
            onClick={() => handleSubmit(false)}
            disabled={saving}
            className="flex items-center gap-2 px-4 py-2 border border-border rounded-lg hover:bg-surface transition-colors disabled:opacity-50"
          >
            <Save size={16} />
            Save Draft
          </button>
          <button
            onClick={() => handleSubmit(true)}
            disabled={saving}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            <Sparkles size={16} />
            Publish
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-surface rounded-lg w-fit">
        {[
          { id: 'content', label: 'Content', icon: FileText },
          { id: 'seo', label: 'SEO', icon: Search },
          { id: 'social', label: 'Social', icon: Share2 },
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
                  <Globe size={14} />
                  <span>dailyhabitos.online/blog/</span>
                  <input
                    type="text"
                    value={formData.slug}
                    onChange={(e) => setFormData(prev => ({ ...prev, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') }))}
                    className="flex-1 bg-transparent border-none outline-none text-primary"
                    placeholder="post-url-slug"
                  />
                </div>
              </div>

              {/* Excerpt */}
              <div className="bg-card rounded-xl border border-border p-6">
                <label className="block text-sm font-medium text-foreground mb-2">Excerpt / Summary</label>
                <textarea
                  placeholder="Brief description shown in listings and search results..."
                  value={formData.excerpt}
                  onChange={(e) => setFormData(prev => ({ ...prev, excerpt: e.target.value }))}
                  rows={3}
                  maxLength={300}
                  className="w-full bg-background border border-border rounded-lg px-4 py-3 text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                />
                <p className="mt-1 text-xs text-foreground-muted">{formData.excerpt.length}/300 characters</p>
              </div>

              {/* Content */}
              <div className="bg-card rounded-xl border border-border p-6">
                <div className="flex items-center justify-between mb-4">
                  <label className="text-sm font-medium text-foreground">Content (Markdown)</label>
                  <div className="flex items-center gap-4 text-sm text-foreground-muted">
                    <span>{wordCount} words</span>
                    <span className="flex items-center gap-1"><Clock size={14} /> {readTime} min read</span>
                  </div>
                </div>
                <textarea
                  placeholder="Write your post content here... (Markdown supported)&#10;&#10;## Use headings for structure&#10;&#10;**Bold** and *italic* text&#10;&#10;- Bullet points&#10;- For lists"
                  value={formData.content}
                  onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
                  rows={25}
                  className="w-full bg-background border border-border rounded-lg px-4 py-3 text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary resize-y font-mono text-sm"
                />
              </div>
            </>
          )}

          {activeTab === 'seo' && (
            <div className="space-y-6">
              {/* SEO Score Card */}
              <div className={`rounded-xl border p-6 ${getSeoScoreBg()} border-transparent`}>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-foreground">SEO Analysis</h3>
                  <span className={`text-3xl font-bold ${getSeoScoreColor()}`}>{seoScore}%</span>
                </div>
                <div className="space-y-2 text-sm">
                  {formData.focus_keyword ? (
                    <div className="flex items-center gap-2 text-green-400">
                      <CheckCircle size={16} /> Focus keyword set: "{formData.focus_keyword}"
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-yellow-400">
                      <AlertCircle size={16} /> Set a focus keyword for better SEO
                    </div>
                  )}
                  {(formData.meta_title || formData.title).length >= 30 && (formData.meta_title || formData.title).length <= 60 ? (
                    <div className="flex items-center gap-2 text-green-400">
                      <CheckCircle size={16} /> Title length is optimal (30-60 chars)
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-yellow-400">
                      <AlertCircle size={16} /> Title should be 30-60 characters
                    </div>
                  )}
                  {(formData.meta_description || formData.excerpt).length >= 120 && (formData.meta_description || formData.excerpt).length <= 160 ? (
                    <div className="flex items-center gap-2 text-green-400">
                      <CheckCircle size={16} /> Meta description length is optimal
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-yellow-400">
                      <AlertCircle size={16} /> Meta description should be 120-160 characters
                    </div>
                  )}
                  {formData.featured_image && formData.featured_image_alt ? (
                    <div className="flex items-center gap-2 text-green-400">
                      <CheckCircle size={16} /> Featured image has alt text
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-yellow-400">
                      <AlertCircle size={16} /> Add featured image with alt text
                    </div>
                  )}
                </div>
              </div>

              {/* Focus Keyword */}
              <div className="bg-card rounded-xl border border-border p-6">
                <label className="block text-sm font-medium text-foreground mb-2">
                  <Search size={14} className="inline mr-2" />
                  Focus Keyword
                </label>
                <input
                  type="text"
                  placeholder="e.g., habit tracker app"
                  value={formData.focus_keyword}
                  onChange={(e) => setFormData(prev => ({ ...prev, focus_keyword: e.target.value }))}
                  className="w-full bg-background border border-border rounded-lg px-4 py-3 text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary"
                />
                <p className="mt-1 text-xs text-foreground-muted">The main keyword you want this post to rank for</p>
              </div>

              {/* Meta Title */}
              <div className="bg-card rounded-xl border border-border p-6">
                <label className="block text-sm font-medium text-foreground mb-2">Meta Title</label>
                <input
                  type="text"
                  placeholder={formData.title || 'SEO title (max 60 characters)'}
                  value={formData.meta_title}
                  onChange={(e) => setFormData(prev => ({ ...prev, meta_title: e.target.value }))}
                  maxLength={60}
                  className="w-full bg-background border border-border rounded-lg px-4 py-3 text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary"
                />
                <div className="mt-1 flex justify-between text-xs text-foreground-muted">
                  <span>Appears in search results and browser tab</span>
                  <span className={(formData.meta_title || formData.title).length > 60 ? 'text-red-400' : ''}>
                    {(formData.meta_title || formData.title).length}/60
                  </span>
                </div>
              </div>

              {/* Meta Description */}
              <div className="bg-card rounded-xl border border-border p-6">
                <label className="block text-sm font-medium text-foreground mb-2">Meta Description</label>
                <textarea
                  placeholder={formData.excerpt || 'SEO description (max 160 characters)'}
                  value={formData.meta_description}
                  onChange={(e) => setFormData(prev => ({ ...prev, meta_description: e.target.value }))}
                  maxLength={160}
                  rows={3}
                  className="w-full bg-background border border-border rounded-lg px-4 py-3 text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                />
                <div className="mt-1 flex justify-between text-xs text-foreground-muted">
                  <span>Appears below title in search results</span>
                  <span className={(formData.meta_description || formData.excerpt).length > 160 ? 'text-red-400' : ''}>
                    {(formData.meta_description || formData.excerpt).length}/160
                  </span>
                </div>
              </div>

              {/* Meta Keywords */}
              <div className="bg-card rounded-xl border border-border p-6">
                <label className="block text-sm font-medium text-foreground mb-2">Meta Keywords</label>
                <div className="flex gap-2 mb-3">
                  <input
                    type="text"
                    placeholder="Add keyword..."
                    value={formData.keywordInput}
                    onChange={(e) => setFormData(prev => ({ ...prev, keywordInput: e.target.value }))}
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addKeyword())}
                    className="flex-1 bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                  <button onClick={addKeyword} className="px-3 py-2 bg-primary text-white rounded-lg text-sm">Add</button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {formData.meta_keywords.map((kw) => (
                    <span key={kw} className="inline-flex items-center gap-1 px-2 py-1 bg-surface rounded-full text-xs">
                      {kw}
                      <button onClick={() => removeKeyword(kw)} className="ml-1 text-foreground-muted hover:text-foreground">×</button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Canonical URL */}
              <div className="bg-card rounded-xl border border-border p-6">
                <label className="block text-sm font-medium text-foreground mb-2">
                  <Link2 size={14} className="inline mr-2" />
                  Canonical URL (optional)
                </label>
                <input
                  type="url"
                  placeholder="https://example.com/original-post"
                  value={formData.canonical_url}
                  onChange={(e) => setFormData(prev => ({ ...prev, canonical_url: e.target.value }))}
                  className="w-full bg-background border border-border rounded-lg px-4 py-3 text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary"
                />
                <p className="mt-1 text-xs text-foreground-muted">Use if this content was originally published elsewhere</p>
              </div>

              {/* Google Preview */}
              <div className="bg-card rounded-xl border border-border p-6">
                <h4 className="text-sm font-medium text-foreground mb-4">Google Search Preview</h4>
                <div className="p-4 bg-white rounded-lg">
                  <p className="text-[#1a0dab] text-xl hover:underline cursor-pointer font-medium">
                    {formData.meta_title || formData.title || 'Post Title'}
                  </p>
                  <p className="text-[#006621] text-sm mt-1">
                    dailyhabitos.online › blog › {formData.slug || 'post-slug'}
                  </p>
                  <p className="text-[#545454] text-sm mt-1 line-clamp-2">
                    {formData.meta_description || formData.excerpt || 'Post description will appear here...'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'social' && (
            <div className="space-y-6">
              {/* Open Graph */}
              <div className="bg-card rounded-xl border border-border p-6 space-y-4">
                <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                  <Globe size={18} />
                  Open Graph (Facebook, LinkedIn)
                </h3>
                
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">OG Title</label>
                  <input
                    type="text"
                    placeholder={formData.meta_title || formData.title || 'Same as meta title'}
                    value={formData.og_title}
                    onChange={(e) => setFormData(prev => ({ ...prev, og_title: e.target.value }))}
                    className="w-full bg-background border border-border rounded-lg px-4 py-3 text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">OG Description</label>
                  <textarea
                    placeholder={formData.meta_description || formData.excerpt || 'Same as meta description'}
                    value={formData.og_description}
                    onChange={(e) => setFormData(prev => ({ ...prev, og_description: e.target.value }))}
                    rows={2}
                    className="w-full bg-background border border-border rounded-lg px-4 py-3 text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">OG Image URL (1200x630 recommended)</label>
                  <input
                    type="url"
                    placeholder={formData.featured_image || 'https://example.com/og-image.jpg'}
                    value={formData.og_image}
                    onChange={(e) => setFormData(prev => ({ ...prev, og_image: e.target.value }))}
                    className="w-full bg-background border border-border rounded-lg px-4 py-3 text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                {/* Facebook Preview */}
                <div className="mt-4">
                  <p className="text-xs text-foreground-muted mb-2">Facebook Preview</p>
                  <div className="border border-gray-300 rounded-lg overflow-hidden bg-white max-w-md">
                    <div className="aspect-[1.91/1] bg-gray-200 flex items-center justify-center">
                      {(formData.og_image || formData.featured_image) ? (
                        <img src={formData.og_image || formData.featured_image} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <Image size={48} className="text-gray-400" />
                      )}
                    </div>
                    <div className="p-3">
                      <p className="text-[#606770] text-xs uppercase">dailyhabitos.online</p>
                      <p className="text-[#1d2129] font-semibold mt-1 line-clamp-2">
                        {formData.og_title || formData.meta_title || formData.title || 'Post Title'}
                      </p>
                      <p className="text-[#606770] text-sm mt-1 line-clamp-2">
                        {formData.og_description || formData.meta_description || formData.excerpt || 'Description'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Twitter Card */}
              <div className="bg-card rounded-xl border border-border p-6 space-y-4">
                <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                  Twitter Card
                </h3>
                
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">Twitter Title</label>
                  <input
                    type="text"
                    placeholder={formData.og_title || formData.meta_title || formData.title || 'Same as OG title'}
                    value={formData.twitter_title}
                    onChange={(e) => setFormData(prev => ({ ...prev, twitter_title: e.target.value }))}
                    className="w-full bg-background border border-border rounded-lg px-4 py-3 text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">Twitter Description</label>
                  <textarea
                    placeholder={formData.og_description || formData.meta_description || formData.excerpt || 'Same as OG description'}
                    value={formData.twitter_description}
                    onChange={(e) => setFormData(prev => ({ ...prev, twitter_description: e.target.value }))}
                    rows={2}
                    className="w-full bg-background border border-border rounded-lg px-4 py-3 text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">Twitter Image URL</label>
                  <input
                    type="url"
                    placeholder={formData.og_image || formData.featured_image || 'https://example.com/twitter-image.jpg'}
                    value={formData.twitter_image}
                    onChange={(e) => setFormData(prev => ({ ...prev, twitter_image: e.target.value }))}
                    className="w-full bg-background border border-border rounded-lg px-4 py-3 text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                {/* Twitter Preview */}
                <div className="mt-4">
                  <p className="text-xs text-foreground-muted mb-2">Twitter Preview</p>
                  <div className="border border-gray-700 rounded-2xl overflow-hidden bg-black max-w-md">
                    <div className="aspect-[2/1] bg-gray-800 flex items-center justify-center">
                      {(formData.twitter_image || formData.og_image || formData.featured_image) ? (
                        <img src={formData.twitter_image || formData.og_image || formData.featured_image} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <Image size={48} className="text-gray-600" />
                      )}
                    </div>
                    <div className="p-3">
                      <p className="text-white font-medium line-clamp-2">
                        {formData.twitter_title || formData.og_title || formData.meta_title || formData.title || 'Post Title'}
                      </p>
                      <p className="text-gray-500 text-sm mt-1 line-clamp-2">
                        {formData.twitter_description || formData.og_description || formData.meta_description || formData.excerpt || 'Description'}
                      </p>
                      <p className="text-gray-500 text-sm mt-2 flex items-center gap-1">
                        <Link2 size={12} /> dailyhabitos.online
                      </p>
                    </div>
                  </div>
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
                    <p className="font-medium text-foreground flex items-center gap-2"><Star size={16} className="text-yellow-400" /> Featured Post</p>
                    <p className="text-sm text-foreground-muted">Show prominently on blog homepage</p>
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
                    <p className="text-sm text-foreground-muted">Let readers comment on this post</p>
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
                    <p className="text-sm text-foreground-muted">Auto-generate TOC from headings</p>
                  </div>
                </label>

                <div className="border-t border-border pt-4 mt-4">
                  <p className="text-sm font-medium text-foreground mb-3">Advanced SEO</p>
                  
                  <label className="flex items-center gap-3 cursor-pointer mb-3">
                    <input
                      type="checkbox"
                      checked={formData.noindex}
                      onChange={(e) => setFormData(prev => ({ ...prev, noindex: e.target.checked }))}
                      className="w-5 h-5 rounded border-border text-primary focus:ring-primary"
                    />
                    <div>
                      <p className="font-medium text-foreground">No Index</p>
                      <p className="text-sm text-foreground-muted">Hide from search engines</p>
                    </div>
                  </label>

                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.nofollow}
                      onChange={(e) => setFormData(prev => ({ ...prev, nofollow: e.target.checked }))}
                      className="w-5 h-5 rounded border-border text-primary focus:ring-primary"
                    />
                    <div>
                      <p className="font-medium text-foreground">No Follow</p>
                      <p className="text-sm text-foreground-muted">Don't pass link equity to outbound links</p>
                    </div>
                  </label>
                </div>
              </div>

              {/* Schedule */}
              <div className="border-t border-border pt-6">
                <label className="block text-sm font-medium text-foreground mb-2">
                  <Calendar size={14} className="inline mr-2" />
                  Schedule Publication
                </label>
                <input
                  type="datetime-local"
                  value={formData.scheduled_at}
                  onChange={(e) => setFormData(prev => ({ 
                    ...prev, 
                    scheduled_at: e.target.value,
                    status: e.target.value ? 'scheduled' : 'draft'
                  }))}
                  min={new Date().toISOString().slice(0, 16)}
                  className="w-full bg-background border border-border rounded-lg px-4 py-3 text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
                {formData.scheduled_at && (
                  <p className="mt-2 text-sm text-primary flex items-center gap-2">
                    <Clock size={14} />
                    Will be published on {new Date(formData.scheduled_at).toLocaleString()}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Featured Image */}
          <div className="bg-card rounded-xl border border-border p-6">
            <label className="block text-sm font-medium text-foreground mb-3">Featured Image</label>
            {formData.featured_image ? (
              <div className="relative">
                <img src={formData.featured_image} alt="Featured" className="w-full aspect-video object-cover rounded-lg" />
                <button
                  onClick={() => setFormData(prev => ({ ...prev, featured_image: '' }))}
                  className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full text-sm"
                >×</button>
              </div>
            ) : (
              <div className="border-2 border-dashed border-border rounded-lg p-8 text-center">
                <Image className="h-8 w-8 mx-auto text-foreground-muted mb-2" />
                <p className="text-sm text-foreground-muted">Enter image URL below</p>
              </div>
            )}
            <input
              type="url"
              placeholder="https://example.com/image.jpg"
              value={formData.featured_image}
              onChange={(e) => setFormData(prev => ({ ...prev, featured_image: e.target.value }))}
              className="mt-3 w-full bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <input
              type="text"
              placeholder="Image alt text (for SEO & accessibility)"
              value={formData.featured_image_alt}
              onChange={(e) => setFormData(prev => ({ ...prev, featured_image_alt: e.target.value }))}
              className="mt-2 w-full bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          {/* Category */}
          <div className="bg-card rounded-xl border border-border p-6">
            <label className="block text-sm font-medium text-foreground mb-3">Category</label>
            <select
              value={formData.category_id}
              onChange={(e) => setFormData(prev => ({ ...prev, category_id: e.target.value }))}
              className="w-full bg-background border border-border rounded-lg px-3 py-2 text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="">Select category</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>{cat.icon} {cat.name}</option>
              ))}
            </select>
          </div>

          {/* Tags */}
          <div className="bg-card rounded-xl border border-border p-6">
            <label className="block text-sm font-medium text-foreground mb-3">Tags</label>
            <div className="flex gap-2 mb-3">
              <input
                type="text"
                placeholder="Add tag..."
                value={formData.tagInput}
                onChange={(e) => setFormData(prev => ({ ...prev, tagInput: e.target.value }))}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
                className="flex-1 bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <button onClick={addTag} className="px-3 py-2 bg-primary text-white rounded-lg text-sm">Add</button>
            </div>
            <div className="flex flex-wrap gap-2">
              {formData.tags.map((tag) => (
                <span key={tag} className="inline-flex items-center gap-1 px-2 py-1 bg-surface rounded-full text-xs">
                  <Tag size={12} />{tag}
                  <button onClick={() => removeTag(tag)} className="ml-1 text-foreground-muted hover:text-foreground">×</button>
                </span>
              ))}
            </div>
          </div>

          {/* Status */}
          <div className="bg-card rounded-xl border border-border p-6">
            <label className="block text-sm font-medium text-foreground mb-3">Status</label>
            <select
              value={formData.status}
              onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value as typeof formData.status }))}
              className="w-full bg-background border border-border rounded-lg px-3 py-2 text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="draft">📝 Draft</option>
              <option value="published">✅ Published</option>
              <option value="scheduled">📅 Scheduled</option>
            </select>
          </div>

          {/* Quick Stats */}
          <div className="bg-card rounded-xl border border-border p-6">
            <h4 className="text-sm font-medium text-foreground mb-3">Post Stats</h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-foreground-muted">Words</span>
                <span className="text-foreground">{wordCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-foreground-muted">Read time</span>
                <span className="text-foreground">{readTime} min</span>
              </div>
              <div className="flex justify-between">
                <span className="text-foreground-muted">Characters</span>
                <span className="text-foreground">{formData.content.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-foreground-muted">Tags</span>
                <span className="text-foreground">{formData.tags.length}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
