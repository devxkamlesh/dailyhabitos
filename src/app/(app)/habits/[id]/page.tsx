import { HabitPage } from '@/components/features/habits/HabitPage'

export const metadata = { title: 'Habit' }

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <HabitPage id={(await params).id} />
}
