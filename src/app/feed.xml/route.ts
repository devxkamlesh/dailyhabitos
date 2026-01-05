import { NextResponse } from 'next/server'

const SITE_URL = 'https://dailyhabitos.online'

// Blog posts data - in production, this would come from a CMS or database
const blogPosts = [
  {
    slug: 'daily-habit-tracker-guide',
    title: 'How to Build a Daily Habit Tracker That Actually Works in 2026',
    description: 'Discover science-backed strategies for creating a daily habit tracker system. Learn why most habit tracker apps fail and how to build habits that stick.',
    date: '2026-01-02T00:00:00Z',
    category: 'Habit Building',
  },
  {
    slug: 'monthly-habit-tracker-guide',
    title: 'The Ultimate Guide to Monthly Habit Tracking in 2026',
    description: 'Master monthly habit tracking with bullet journal methods, digital templates, and proven strategies for tracking 30 days of habits effectively.',
    date: '2026-01-01T00:00:00Z',
    category: 'Productivity',
  },
]

function generateRSSFeed() {
  const items = blogPosts
    .map(
      (post) => `
    <item>
      <title><![CDATA[${post.title}]]></title>
      <link>${SITE_URL}/blog/${post.slug}</link>
      <guid isPermaLink="true">${SITE_URL}/blog/${post.slug}</guid>
      <description><![CDATA[${post.description}]]></description>
      <pubDate>${new Date(post.date).toUTCString()}</pubDate>
      <category>${post.category}</category>
    </item>`
    )
    .join('')

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>Habitos Blog - Habit Tracking Tips &amp; Guides</title>
    <link>${SITE_URL}</link>
    <description>Expert guides, tips, and insights to help you build better habits, achieve your goals, and stay focused. The best habit tracker app blog for 2026.</description>
    <language>en-US</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml"/>
    <image>
      <url>${SITE_URL}/logo.png</url>
      <title>Habitos Blog</title>
      <link>${SITE_URL}</link>
    </image>
    <copyright>© ${new Date().getFullYear()} Habitos. All rights reserved.</copyright>
    <managingEditor>hello@dailyhabitos.online (Habitos Team)</managingEditor>
    <webMaster>hello@dailyhabitos.online (Habitos Team)</webMaster>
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
