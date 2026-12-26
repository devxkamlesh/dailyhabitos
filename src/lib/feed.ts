import { getPublishedPosts } from './blog'
import { CONTACT_EMAIL } from './email'
import { SITE_URL } from './site'

const xml = (text: string) => text.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const RIGHTS = () => `© ${new Date().getFullYear()} Habitos. All rights reserved.`
const TEXT = 'Short, practical guides on building habits.'

const answer = (body: string, type: string) =>
  new Response(`<?xml version="1.0" encoding="UTF-8"?>\n${body}`, { headers: { 'Content-Type': `${type}; charset=utf-8`, 'Cache-Control': 'public, max-age=3600' } })

export async function rss(): Promise<Response> {
  const items = (await getPublishedPosts()).map((post) => `
    <item>
      <title>${xml(post.title)}</title>
      <link>${SITE_URL}/blog/${post.slug}</link>
      <guid isPermaLink="true">${SITE_URL}/blog/${post.slug}</guid>
      <description>${xml(post.excerpt ?? '')}</description>
      <pubDate>${new Date(post.published).toUTCString()}</pubDate>${post.category ? `
      <category>${xml(post.category)}</category>` : ''}
    </item>`)
  return answer(`<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Habitos Blog</title>
    <link>${SITE_URL}</link>
    <description>${TEXT}</description>
    <language>en-US</language>
    <atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml"/>
    <image><url>${SITE_URL}/logo.png</url><title>Habitos Blog</title><link>${SITE_URL}</link></image>
    <copyright>${RIGHTS()}</copyright>
    <managingEditor>${CONTACT_EMAIL} (Habitos)</managingEditor>
    <ttl>60</ttl>${items.join('')}
  </channel>
</rss>`, 'application/xml')
}

export async function atom(): Promise<Response> {
  const articles = await getPublishedPosts()
  const entries = articles.map((post) => `
  <entry>
    <title>${xml(post.title)}</title>
    <link href="${SITE_URL}/blog/${post.slug}" rel="alternate" type="text/html"/>
    <id>${SITE_URL}/blog/${post.slug}</id>
    <published>${new Date(post.published).toISOString()}</published>
    <updated>${new Date(post.updated).toISOString()}</updated>
    <summary>${xml(post.excerpt ?? '')}</summary>${post.category ? `
    <category term="${xml(post.category)}"/>` : ''}
  </entry>`)
  // A feed needs a date, also before the first post.
  const newest = articles.length ? Math.max(...articles.map((post) => new Date(post.updated).getTime())) : Date.now()
  return answer(`<feed xmlns="http://www.w3.org/2005/Atom">
  <title>Habitos Blog</title>
  <subtitle>${TEXT}</subtitle>
  <link href="${SITE_URL}/atom.xml" rel="self" type="application/atom+xml"/>
  <link href="${SITE_URL}" rel="alternate" type="text/html"/>
  <id>${SITE_URL}/</id>
  <updated>${new Date(newest).toISOString()}</updated>
  <author><name>Habitos</name><email>${CONTACT_EMAIL}</email><uri>${SITE_URL}</uri></author>
  <rights>${RIGHTS()}</rights>
  <icon>${SITE_URL}/favicon.ico</icon>
  <logo>${SITE_URL}/logo.png</logo>${entries.join('')}
</feed>`, 'application/atom+xml')
}
