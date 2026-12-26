'use client'

import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ExternalLink } from 'lucide-react'
import { INPUT, MAIN_BUTTON, PLAIN_BUTTON, Result } from '@/components/features/settings/SettingBlock'
import { ARTICLE } from '@/components/site/ui'
import { useDialog } from '@/components/ui/dialog'
import type { Post, PostInput } from '@/lib/admin/posts'
import { renderMarkdown, slugOf } from '@/lib/markdown'
import { PageHead, Section } from './parts'
import { useChange } from './useChange'

const EMPTY: PostInput = { title: '', slug: '', excerpt: '', content: '', category: '', coverImage: '', coverAlt: '', metaTitle: '', metaDescription: '', publishedAt: null }

/** `stay` keeps a published post as it is. */
type When = 'draft' | 'now' | 'later' | 'stay'
const SAVE: Record<When, string> = { draft: 'Save the draft', now: 'Publish', later: 'Schedule', stay: 'Save the changes' }
const SAVED: Record<When, string> = { draft: 'Saved as a draft.', now: 'Published.', later: 'Scheduled. It appears by itself.', stay: 'Saved.' }

const whenOf = (post: Post | undefined): When => (post?.live ? 'stay' : post?.publishedAt ? 'later' : 'draft')
/** What a date field of the browser understands, by the clock of this device. */
const toField = (iso: string) => {
  const date = new Date(iso)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

export function PostEditor({ post: first, categories, saved = false }: { post?: Post; categories: string[]; saved?: boolean }) {
  const router = useRouter()
  const dialog = useDialog()
  const { busy, error, done, change } = useChange()
  const [post, setPost] = useState(first)
  const [form, setForm] = useState<PostInput>(first ?? EMPTY)
  const [when, setWhen] = useState<When>(whenOf(first))
  const [time, setTime] = useState('')
  const [preview, setPreview] = useState(false)
  const [dirty, setDirty] = useState(false)
  // The address follows the title until somebody writes their own.
  const [ownSlug, setOwnSlug] = useState(Boolean(first))

  useEffect(() => {
    if (first?.publishedAt && !first.live) setTime(toField(first.publishedAt))
  }, [first])

  // Nobody should lose a text by pressing the wrong thing.
  useEffect(() => {
    if (!dirty) return
    const closing = (event: BeforeUnloadEvent) => event.preventDefault()
    const leaving = (event: MouseEvent) => {
      const link = (event.target as Element).closest?.('a[href]')
      if (!link || link.getAttribute('target') === '_blank' || window.confirm('Leave without saving this post?')) return
      event.preventDefault()
      event.stopPropagation()
    }
    window.addEventListener('beforeunload', closing)
    document.addEventListener('click', leaving, true)
    return () => {
      window.removeEventListener('beforeunload', closing)
      document.removeEventListener('click', leaving, true)
    }
  }, [dirty])

  const set = (changes: Partial<PostInput>) => {
    setForm((now) => ({ ...now, ...changes }))
    setDirty(true)
  }
  const field = (name: keyof PostInput, max: number) => ({
    value: form[name] ?? '', maxLength: max, className: INPUT,
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set({ [name]: event.target.value }),
  })

  const text = useDeferredValue(form.content)
  const html = useMemo(() => (preview ? renderMarkdown(text).html : ''), [preview, text])

  const save = async (event: React.FormEvent) => {
    event.preventDefault()
    if (post?.live && when === 'draft') {
      const sure = await dialog.showDialog({ type: 'confirm', title: 'Take this post offline?', message: 'Links to it stop working until you publish it again.', confirmText: 'Take offline' })
      if (!sure) return
    }
    const publishedAt = when === 'draft' ? null : when === 'now' ? new Date().toISOString() : when === 'later' ? new Date(time).toISOString() : form.publishedAt
    const { title, slug, excerpt, content, category, coverImage, coverAlt, metaTitle, metaDescription } = form
    const body = { title, slug, excerpt, content, category, coverImage: coverImage.trim(), coverAlt, metaTitle, metaDescription, publishedAt }
    const result = post
      ? await change<Post>('save', SAVED[when], 'PUT', `posts/${post.id}`, { ...body, version: post.version })
      : await change<Post>('save', SAVED[when], 'POST', 'posts', body)
    if (!result) return
    setDirty(false)
    setForm(result)
    setWhen(whenOf(result))
    setPost(result)
    if (!post) router.replace(`/admin/blog/${result.id}?saved=1`)
  }

  const remove = async () => {
    const sure = await dialog.showDialog({ type: 'confirm', title: 'Delete this post?', message: 'It cannot be brought back. To hide it, make it a draft instead.', confirmText: 'Delete' })
    if (!sure || !(await change('delete', null, 'DELETE', `posts/${post!.id}`))) return
    setDirty(false)
    router.push('/admin/blog')
  }

  return (
    <form onSubmit={save} className="space-y-6">
      <PageHead title={post ? 'Edit post' : 'New post'} back={{ href: '/admin/blog', label: 'All posts' }}>
        {post?.live && (
          <a href={`/blog/${post.slug}`} target="_blank" rel="noreferrer" className={PLAIN_BUTTON}>See it<ExternalLink className="h-4 w-4" aria-hidden /></a>
        )}
      </PageHead>
      <Result error={error} done={dirty ? null : done ?? (saved ? 'Saved.' : null)} />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-4">
          <Labelled label="Title">
            <input {...field('title', 200)} required className={`${INPUT} !text-lg font-semibold`} onChange={(event) => set({ title: event.target.value, ...(!ownSlug && { slug: slugOf(event.target.value).slice(0, 80).replace(/-$/, '') }) })} />
          </Labelled>
          <div>
            <div className="mb-2 flex items-center justify-between gap-3">
              <span id="text-label" className="text-sm font-medium text-foreground">Text</span>
              <div role="group" aria-label="Show" className="flex rounded-xl bg-surface p-1">
                {[false, true].map((value) => (
                  <button
                    key={String(value)} type="button" aria-pressed={preview === value} onClick={() => setPreview(value)}
                    className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${preview === value ? 'bg-card text-foreground shadow-sm' : 'text-foreground-muted hover:text-foreground'}`}
                  >
                    {value ? 'Preview' : 'Write'}
                  </button>
                ))}
              </div>
            </div>
            {preview ? (
              <div className={`${ARTICLE} min-h-96 rounded-xl border border-border bg-card p-5 sm:p-6 [&>h2:first-child]:mt-0`} dangerouslySetInnerHTML={{ __html: html || '<p>Nothing written yet.</p>' }} />
            ) : (
              <>
                <textarea {...field('content', 200_000)} rows={22} aria-labelledby="text-label" className={`${INPUT} resize-y font-mono leading-relaxed`} />
                <p className="mt-2 text-xs text-foreground-muted">
                  ## Heading, ### small heading, **bold**, *italic*, [link](https://…), ![picture](https://…), - list, 1. numbered list, &gt; quote
                </p>
              </>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <Section title="Publish">
            <div className="space-y-4">
              <Labelled label="Status">
                <select value={when} onChange={(event) => { setWhen(event.target.value as When); setDirty(true) }} className={INPUT}>
                  {post?.live ? <option value="stay">Published</option> : <><option value="now">Publish now</option><option value="later">Publish later</option></>}
                  <option value="draft">{post?.live ? 'Take offline' : 'Draft'}</option>
                </select>
              </Labelled>
              {when === 'later' && (
                <Labelled label="Date and time" hint="By the clock of this device.">
                  <input type="datetime-local" required value={time} onChange={(event) => { setTime(event.target.value); setDirty(true) }} className={INPUT} />
                </Labelled>
              )}
              <button type="submit" disabled={busy !== null} className={`${MAIN_BUTTON} w-full`}>{busy === 'save' ? 'Saving...' : post?.live && when === 'draft' ? 'Take offline' : SAVE[when]}</button>
              {post && <button type="button" onClick={remove} disabled={busy !== null} className={`${PLAIN_BUTTON} w-full !text-accent-error`}>Delete</button>}
            </div>
          </Section>
          <Section title="In lists and links">
            <div className="space-y-4">
              <Labelled label="Address" hint={post?.live ? 'Stays the same while the post is published, so links keep working.' : `dailyhabitos.online/blog/${form.slug || '…'}`}>
                <input
                  {...field('slug', 200)} required readOnly={post?.live} pattern="[a-z0-9]+(-[a-z0-9]+)*" title="Small letters, numbers and dashes"
                  onChange={(event) => { setOwnSlug(event.target.value !== ''); set({ slug: event.target.value.toLowerCase().replace(/[\s_]+/g, '-') }) }}
                  className={`${INPUT} read-only:opacity-60`}
                />
              </Labelled>
              <Labelled label="Summary" hint="One or two sentences, shown under the title."><textarea {...field('excerpt', 500)} rows={3} className={`${INPUT} resize-y`} /></Labelled>
              <Labelled label="Topic" hint="Choose one or write a new one."><input {...field('category', 60)} list="topics" /></Labelled>
              <datalist id="topics">{categories.map((name) => <option key={name} value={name} />)}</datalist>
              <Labelled label="Picture" hint="An address that starts with https://. Without one, the post gets a drawing."><input {...field('coverImage', 1000)} inputMode="url" /></Labelled>
              {form.coverImage && <Labelled label="What the picture shows" hint="For people who cannot see it."><input {...field('coverAlt', 300)} /></Labelled>}
            </div>
          </Section>
          <details className="rounded-2xl border border-border bg-card p-5 sm:p-6">
            <summary className="cursor-pointer font-semibold text-foreground">For search engines</summary>
            <div className="mt-4 space-y-4">
              <Labelled label="Title in search results" hint="The post title when empty."><input {...field('metaTitle', 200)} /></Labelled>
              <Labelled label="Text in search results" hint="The summary when empty."><textarea {...field('metaDescription', 500)} rows={3} className={`${INPUT} resize-y`} /></Labelled>
            </div>
          </details>
        </div>
      </div>
    </form>
  )
}

const Labelled = ({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) => (
  <label className="block">
    <span className="mb-2 block text-sm font-medium text-foreground">{label}</span>
    {children}
    {hint && <span className="mt-1.5 block text-xs text-foreground-muted [overflow-wrap:anywhere]">{hint}</span>}
  </label>
)
