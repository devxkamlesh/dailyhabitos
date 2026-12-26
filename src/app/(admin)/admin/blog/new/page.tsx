import { PostEditor } from '@/components/admin/PostEditor'
import { adminPage } from '@/lib/admin/page'
import { categories } from '@/lib/admin/posts'

export const metadata = { title: 'New post' }

export default async function NewPostPage() {
  await adminPage('blog')
  return <PostEditor categories={await categories()} />
}
