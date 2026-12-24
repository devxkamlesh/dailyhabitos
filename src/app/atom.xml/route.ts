import { NextResponse } from 'next/server'
import { GUIDES } from '@/components/site/guides'

const SITE_URL = 'https://dailyhabitos.online'

function generateAtomFeed() {
  const entries = GUIDES
    .map(
      (post) => `
  <entry>
    <title><![CDATA[${post.title}]]></title>
    <link href="${SITE_URL}/blog/${post.slug}" rel="alternate" type="text/html"/>
    <id>${SITE_URL}/blog/${post.slug}</id>
    <published>${new Date(post.published).toISOString()}</published>
    <updated>${new Date(post.published).toISOString()}</updated>
    <summary><![CDATA[${post.excerpt}]]></summary>
    <category term="${post.category}"/>
    <author>
      <name>Habitos</name>
      <email>hello@dailyhabitos.online</email>
    </author>
  </entry>`
    )
    .join('')

  return `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>Habitos Blog</title>
  <subtitle>Short, practical guides on building habits</subtitle>
  <link href="${SITE_URL}/atom.xml" rel="self" type="application/atom+xml"/>
  <link href="${SITE_URL}" rel="alternate" type="text/html"/>
  <id>${SITE_URL}/</id>
  <updated>${new Date().toISOString()}</updated>
  <author>
    <name>Habitos</name>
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
