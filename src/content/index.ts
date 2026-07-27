import selfIntroduction from './modules/self-introduction';
import html from './modules/html';
import css from './modules/css';
import javascript from './modules/javascript';
import typescript from './modules/typescript';
import react from './modules/react';
import nextjs from './modules/nextjs';
import nodejs from './modules/nodejs';
import expressjs from './modules/expressjs';
import database from './modules/database';
import orm from './modules/orm';
import authentication from './modules/authentication';
import api from './modules/api';
import git from './modules/git';
import docker from './modules/docker';
import deployment from './modules/deployment';
import aiDevelopment from './modules/ai-development';
import systemDesign from './modules/system-design';
import dsa from './modules/dsa';
import behavioural from './modules/behavioural';
import codingQuestions from './modules/coding-questions';
import aiCodingQuestions from './modules/ai-coding-questions';

import type { ModuleSeed, RoadmapModule, Topic, TopicSeed } from '@/types/content';

/**
 * Roadmap order. This is the recommended study order and also the display order,
 * so it deliberately mirrors how an interview loop is usually sequenced.
 */
const SEEDS: ModuleSeed[] = [
  selfIntroduction,
  html,
  css,
  javascript,
  typescript,
  react,
  nextjs,
  nodejs,
  expressjs,
  database,
  orm,
  authentication,
  api,
  git,
  docker,
  deployment,
  aiDevelopment,
  systemDesign,
  dsa,
  behavioural,
  codingQuestions,
  aiCodingQuestions,
];

export const DEFAULT_TOPIC_MINUTES = 15;

const QUESTION_STARTERS =
  /^(what|why|how|when|where|which|who|tell|walk|explain|describe|do|does|is|are|can|should|would)\b/i;

/**
 * Content authors mostly write a title, not a question. Derive a usable
 * interview prompt so review mode always has something to ask.
 */
export function derivePrompt(seed: TopicSeed): string {
  if (seed.prompt) return seed.prompt;
  const title = seed.title.trim();
  // Titles that already read as a question are used verbatim.
  if (title.endsWith('?') || QUESTION_STARTERS.test(title)) return title;
  return `Explain ${title}.`;
}

function resolveModule(seed: ModuleSeed, index: number): RoadmapModule {
  let order = 0;
  const sections = seed.sections.map((sec) => ({
    title: sec.title,
    topics: sec.topics.map<Topic>((topic) => ({
      id: `${seed.slug}/${topic.slug}`,
      slug: topic.slug,
      title: topic.title,
      prompt: derivePrompt(topic),
      answer: topic.answer,
      difficulty: topic.difficulty ?? 'core',
      minutes: topic.minutes ?? DEFAULT_TOPIC_MINUTES,
      tags: topic.tags ?? [],
      moduleSlug: seed.slug,
      moduleTitle: seed.title,
      moduleBadge: seed.badge,
      sectionTitle: sec.title,
      order: order++,
    })),
  }));

  const topics = sections.flatMap((sec) => sec.topics);

  return {
    slug: seed.slug,
    title: seed.title,
    summary: seed.summary,
    track: seed.track,
    badge: seed.badge,
    order: index + 1,
    sections,
    topics,
    topicCount: topics.length,
    answeredCount: topics.filter((topic) => Boolean(topic.answer)).length,
    minutes: topics.reduce((sum, topic) => sum + topic.minutes, 0),
  };
}

export const roadmap: RoadmapModule[] = SEEDS.map(resolveModule);

export const allTopics: Topic[] = roadmap.flatMap((mod) => mod.topics);

const moduleBySlug = new Map(roadmap.map((mod) => [mod.slug, mod]));
const topicById = new Map(allTopics.map((topic) => [topic.id, topic]));

export function getModule(slug: string): RoadmapModule | undefined {
  return moduleBySlug.get(slug);
}

export function getTopic(id: string): Topic | undefined {
  return topicById.get(id);
}

export function getTopics(ids: Iterable<string>): Topic[] {
  const result: Topic[] = [];
  for (const id of ids) {
    const topic = topicById.get(id);
    if (topic) result.push(topic);
  }
  return result;
}

export const roadmapStats = {
  moduleCount: roadmap.length,
  topicCount: allTopics.length,
  answeredCount: allTopics.filter((topic) => Boolean(topic.answer)).length,
  totalMinutes: allTopics.reduce((sum, topic) => sum + topic.minutes, 0),
} as const;

/** Raw seeds, exported for schema validation in tests. */
export const roadmapSeeds = SEEDS;

export type { RoadmapModule, RoadmapSection, Topic, TopicDifficulty, ModuleTrack } from '@/types/content';
