import { describe, expect, it } from '@jest/globals';
import { allTopics, derivePrompt, getModule, getTopic, roadmap, roadmapSeeds, roadmapStats } from '@/content';
import { roadmapSeedSchema } from '@/schemas/content';

describe('roadmap content', () => {
  it('passes the seed schema, including unique slugs and topic ids', () => {
    const result = roadmapSeedSchema.safeParse(roadmapSeeds);
    // Surface the failing path on assertion failure: with 300+ topics, "false is
    // not true" is not enough to find the offending module.
    if (!result.success) {
      throw new Error(`content schema failed: ${JSON.stringify(result.error.issues, null, 2)}`);
    }
    expect(result.success).toBe(true);
  });

  it('covers every module in the interview roadmap', () => {
    expect(roadmap).toHaveLength(22);
    expect(roadmap.map((mod) => mod.slug)).toEqual([
      'self-introduction',
      'html',
      'css',
      'javascript',
      'typescript',
      'react',
      'nextjs',
      'nodejs',
      'expressjs',
      'database',
      'orm',
      'authentication',
      'api',
      'git',
      'docker',
      'deployment',
      'ai-development',
      'system-design',
      'dsa',
      'behavioural',
      'coding-questions',
      'ai-coding-questions',
    ]);
  });

  it('has a substantial topic set', () => {
    expect(roadmapStats.topicCount).toBeGreaterThanOrEqual(200);
    expect(allTopics).toHaveLength(roadmapStats.topicCount);
  });

  it('gives every topic a stable id, a prompt, and sane defaults', () => {
    for (const topic of allTopics) {
      expect(topic.id).toBe(`${topic.moduleSlug}/${topic.slug}`);
      expect(topic.prompt.length).toBeGreaterThan(0);
      expect(topic.minutes).toBeGreaterThan(0);
      expect(topic.sectionTitle.length).toBeGreaterThan(0);
    }
  });

  it('keeps module topic counts in sync with their sections', () => {
    for (const mod of roadmap) {
      const fromSections = mod.sections.reduce((sum, sec) => sum + sec.topics.length, 0);
      expect(mod.topicCount).toBe(fromSections);
      expect(mod.topics.map((topic) => topic.order)).toEqual(
        Array.from({ length: mod.topicCount }, (_, i) => i),
      );
    }
  });

  it('looks modules and topics up by slug and id', () => {
    expect(getModule('javascript')?.title).toBe('JavaScript');
    expect(getTopic('javascript/closure')?.title).toBe('Closure');
    expect(getModule('nope')).toBeUndefined();
    expect(getTopic('javascript/nope')).toBeUndefined();
  });

  it('derives prompts only when an author did not write one', () => {
    expect(derivePrompt({ slug: 'a', title: 'Closure' })).toBe('Explain Closure.');
    expect(derivePrompt({ slug: 'b', title: 'What is HTML?' })).toBe('What is HTML?');
    expect(derivePrompt({ slug: 'c', title: 'Tell me about yourself' })).toBe(
      'Tell me about yourself',
    );
    expect(derivePrompt({ slug: 'd', title: 'Closure', prompt: 'Custom?' })).toBe('Custom?');
  });
});
