import { NextResponse } from 'next/server'
import { GUIDES } from '@/components/site/guides'

const SITE_URL = 'https://dailyhabitos.online'

function generateRSSFeed() {
  const items = GUIDES
    .map(
      (post) => `
    <item>
      <title><![CDATA[${post.title}]]></title>
      <link>${SITE_URL}/blog/${post.slug}</link>
      <guid isPermaLink="true">${SITE_URL}/blog/${post.slug}</guid>
      <description><![CDATA[${post.excerpt}]]></description>
      <pubDate>${new Date(post.published).toUTCString()}</pubDate>
      <category>${post.category}</category>
    </item>`
    )
    .join('')

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>Habitos Blog</title>
    <link>${SITE_URL}</link>
    <description>Short, practical guides on building habits.</description>
    <language>en-US</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml"/>
    <image>
      <url>${SITE_URL}/logo.png</url>
      <title>Habitos Blog</title>
      <link>${SITE_URL}</link>
    </image>
    <copyright>© ${new Date().getFullYear()} Habitos. All rights reserved.</copyright>
    <managingEditor>hello@dailyhabitos.online (Habitos)</managingEditor>
    <webMaster>hello@dailyhabitos.online (Habitos)</webMaster>
    <ttl>60</ttl>
    ${items}
  </channel>
</rss>`
}

export async function GET() {
  const feed = generateRSSFeed()

  return new NextResponse(feed, {
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  })
}
