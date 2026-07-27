import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getModule, roadmap } from '@/content'
import { ModuleTopicsClient } from '@/components/features/interview-prep'

type Params = Promise<{ module: string }>

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { module: slug } = await params
  const mod = getModule(slug)
  if (!mod) return { title: 'Module not found' }

  return {
    title: `${mod.title} · My Roadmap`,
    description: `${mod.summary} ${mod.topicCount} interview topics with written answers.`,
  }
}

/**
 * Module titles and summaries come from static content, so they are resolved on
 * the server. Only the per-user status and cards are fetched client-side.
 */
export default async function InterviewPrepModulePage({ params }: { params: Params }) {
  const { module: slug } = await params
  const mod = getModule(slug)
  if (!mod) notFound()

  return <ModuleTopicsClient slug={mod.slug} title={mod.title} summary={mod.summary} />
}

/** Known at build time, and there are only 22 of them. */
export function generateStaticParams() {
  return roadmap.map((mod) => ({ module: mod.slug }))
}
