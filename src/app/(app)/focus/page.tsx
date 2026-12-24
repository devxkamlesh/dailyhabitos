import { FocusPage } from '@/components/features/focus/FocusPage'

export const metadata = { title: 'Focus timer' }

export default async function Page({ searchParams }: { searchParams: Promise<{ habit?: string | string[] }> }) {
  const { habit } = await searchParams
  return <FocusPage habitFromLink={typeof habit === 'string' ? habit : null} />
}
