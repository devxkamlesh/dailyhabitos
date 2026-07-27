import { z } from 'zod';
import { MODULE_TRACKS, TOPIC_DIFFICULTIES } from '@/types/content';

const slug = z
  .string()
  .min(1)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'slug must be lowercase kebab-case');

export const topicSeedSchema = z.object({
  slug,
  title: z.string().min(1),
  prompt: z.string().min(1).optional(),
  answer: z.string().min(1).optional(),
  difficulty: z.enum(TOPIC_DIFFICULTIES).optional(),
  minutes: z.number().int().min(1).max(240).optional(),
  tags: z.array(z.string().min(1)).optional(),
});

export const sectionSeedSchema = z.object({
  title: z.string().min(1),
  topics: z.array(topicSeedSchema).min(1),
});

export const moduleSeedSchema = z.object({
  slug,
  title: z.string().min(1),
  summary: z.string().min(1),
  track: z.enum(MODULE_TRACKS),
  badge: z.string().min(1).max(3),
  sections: z.array(sectionSeedSchema).min(1),
});

/**
 * Validates the whole roadmap, including the invariants a per-object schema
 * cannot see: unique module slugs and globally unique topic ids.
 */
export const roadmapSeedSchema = z
  .array(moduleSeedSchema)
  .min(1)
  .superRefine((modules, ctx) => {
    const seenModules = new Set<string>();
    const seenTopics = new Set<string>();

    modules.forEach((mod, moduleIndex) => {
      if (seenModules.has(mod.slug)) {
        ctx.addIssue({
          code: 'custom',
          message: `duplicate module slug "${mod.slug}"`,
          path: [moduleIndex, 'slug'],
        });
      }
      seenModules.add(mod.slug);

      mod.sections.forEach((sec, sectionIndex) => {
        sec.topics.forEach((topic, topicIndex) => {
          const id = `${mod.slug}/${topic.slug}`;
          if (seenTopics.has(id)) {
            ctx.addIssue({
              code: 'custom',
              message: `duplicate topic id "${id}"`,
              path: [moduleIndex, 'sections', sectionIndex, 'topics', topicIndex, 'slug'],
            });
          }
          seenTopics.add(id);
        });
      });
    });
  });
