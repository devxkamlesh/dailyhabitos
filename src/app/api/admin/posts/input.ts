import { z } from 'zod'
import type { SaveResult } from '@/lib/admin/posts'
import { ok, problem } from '@/lib/middleware/account-route'

const text = (max: number) => z.string().max(max)

export const postInput = z.object({
  title: text(200).refine((title) => title.trim()),
  slug: text(200).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  excerpt: text(500),
  content: text(200_000),
  category: text(60),
  coverImage: text(1000).regex(/^(https:\/\/\S+|\/[^/\s]\S*)?$/),
  coverAlt: text(300),
  metaTitle: text(200),
  metaDescription: text(500),
  publishedAt: z.string().datetime().nullable(),
}).refine((post) => !post.publishedAt || post.content.trim())

export const POST_ERROR = 'A post needs a title, an address of small letters, numbers and dashes, and text before it can be published. A picture starts with https://.'

const PROBLEMS = {
  taken: 'Another page already has this address. Choose a different one.',
  missing: 'This post was deleted in the meantime.',
  changed: 'Somebody else saved this post while you were writing. Copy your text, and open the post again.',
  'live-address': 'This post is published, so its address has to stay. Links and search results point there.',
}
export const answer = (result: SaveResult) =>
  result.ok ? ok(result.post) : problem(PROBLEMS[result.why], result.why === 'missing' ? 404 : 409)
