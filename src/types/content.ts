/**
 * Content types for the roadmap.
 *
 * Two shapes exist on purpose:
 *  - `*Seed` types are what content authors write in `src/content/modules/*.ts`.
 *  - The resolved types (`RoadmapModule`, `Topic`) are what the app consumes,
 *    with ids, ordering, and defaults filled in by the loader.
 *
 * Topic ids are `${moduleSlug}/${topicSlug}` and are treated as stable forever:
 * progress rows in IndexedDB (and later Postgres) reference them, so renaming a
 * slug is a data migration, not a content edit.
 */

export const TOPIC_DIFFICULTIES = ['core', 'intermediate', 'advanced'] as const;
export type TopicDifficulty = (typeof TOPIC_DIFFICULTIES)[number];

export const MODULE_TRACKS = [
  'foundation',
  'frontend',
  'backend',
  'data',
  'platform',
  'ai',
  'cs',
  'practice',
] as const;
export type ModuleTrack = (typeof MODULE_TRACKS)[number];

export interface TopicSeed {
  slug: string;
  title: string;
  /** Interview phrasing. Falls back to a generated prompt when omitted. */
  prompt?: string;
  /** Curated answer, markdown-ish. Optional so topics can ship before answers. */
  answer?: string;
  difficulty?: TopicDifficulty;
  /** Rough study budget in minutes, used by the focus timer suggestions. */
  minutes?: number;
  tags?: string[];
}

export interface SectionSeed {
  title: string;
  topics: TopicSeed[];
}

export interface ModuleSeed {
  slug: string;
  title: string;
  /** One line on why this module matters in an interview. */
  summary: string;
  track: ModuleTrack;
  /** Two or three character badge shown in the UI. */
  badge: string;
  sections: SectionSeed[];
}

export interface Topic {
  id: string;
  slug: string;
  title: string;
  prompt: string;
  answer?: string;
  difficulty: TopicDifficulty;
  minutes: number;
  tags: string[];
  moduleSlug: string;
  moduleTitle: string;
  moduleBadge: string;
  sectionTitle: string;
  /** Position within the module. */
  order: number;
}

export interface RoadmapSection {
  title: string;
  topics: Topic[];
}

export interface RoadmapModule {
  slug: string;
  title: string;
  summary: string;
  track: ModuleTrack;
  badge: string;
  /** 1-based position in the roadmap. */
  order: number;
  sections: RoadmapSection[];
  topics: Topic[];
  topicCount: number;
  answeredCount: number;
  minutes: number;
}
