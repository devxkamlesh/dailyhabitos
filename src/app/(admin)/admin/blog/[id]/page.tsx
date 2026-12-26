import { notFound } from 'next/navigation'
import { PostEditor } from '@/components/admin/PostEditor'
import { adminPage } from '@/lib/admin/page'
import { categories, getPost } from '@/lib/admin/posts'

export const metadata = { title: 'Post' }

export default async function PostPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  await adminPage('blog')
  const [post, names, { saved }] = await Promise.all([params.then(({ id }) => getPost(id)), categories(), searchParams])
  if (!post) notFound()
  return <PostEditor post={post} categories={names} saved={saved === '1'} />
}
