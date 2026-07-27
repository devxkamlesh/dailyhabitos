import type { ModuleSeed, SectionSeed, TopicSeed } from '@/types/content';

type TopicExtras = Partial<Omit<TopicSeed, 'slug' | 'title' | 'answer'>>;

/**
 * Authoring helper for a topic. Keeps content files readable:
 *
 *   t('closure', 'Closure', 'A function that keeps access to ...')
 */
export function t(
  slug: string,
  title: string,
  answer?: string,
  extras?: TopicExtras,
): TopicSeed {
  return { slug, title, ...(answer ? { answer } : {}), ...extras };
}

export function section(title: string, topics: TopicSeed[]): SectionSeed {
  return { title, topics };
}

/** Identity function that pins the seed type at author time. */
export function defineModule(seed: ModuleSeed): ModuleSeed {
  return seed;
}
