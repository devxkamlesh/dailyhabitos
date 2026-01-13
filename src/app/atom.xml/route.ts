import { NextResponse } from 'next/server'

const SITE_URL = 'https://dailyhabitos.online'

// Blog posts data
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

function generateAtomFeed() {
  const entries = blogPosts
    .map(
      (post) => `
  <entry>
    <title><![CDATA[${post.title}]]></title>
    <link href="${SITE_URL}/blog/${post.slug}" rel="alternate" type="text/html"/>
    <id>${SITE_URL}/blog/${post.slug}</id>
    <published>${post.date}</published>
    <updated>${post.date}</updated>
    <summary><![CDATA[${post.description}]]></summary>
    <category term="${post.category}"/>
    <author>
      <name>Habitos Team</name>
      <email>hello@dailyhabitos.online</email>
    </author>
  </entry>`
    )
    .join('')

  return `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>Habitos Blog - Habit Tracking Tips &amp; Guides</title>
  <subtitle>Expert guides to help you build better habits in 2026</subtitle>
  <link href="${SITE_URL}/atom.xml" rel="self" type="application/atom+xml"/>
  <link href="${SITE_URL}" rel="alternate" type="text/html"/>
  <id>${SITE_URL}/</id>
  <updated>${new Date().toISOString()}</updated>
  <author>
    <name>Habitos Team</name>
    <email>hello@dailyhabitos.online</email>
    <uri>${SITE_URL}</uri>
  </author>
  <rights>© ${new Date().getFullYear()} Habitos. All rights reserved.</rights>
  <icon>${SITE_URL}/favicon.ico</icon>
  <logo>${SITE_URL}/logo.png</logo>
  ${entries}
</feed>`
}

export async function GET() {
  const feed = generateAtomFeed()

  return new NextResponse(feed, {
    headers: {
      'Content-Type': 'application/atom+xml',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  })
}
