import { defineModule, section, t } from '@/content/authoring';

export default defineModule({
  slug: 'self-introduction',
  title: 'Self Introduction',
  summary: 'The first four minutes decide the tone of the whole interview. Rehearse until it is boring to you.',
  track: 'foundation',
  badge: 'ME',
  sections: [
    section('Opening', [
      t(
        'tell-me-about-yourself',
        'Tell me about yourself',
        'Present, past, future in about 90 seconds. What you do now and the stack, one or two proof points with numbers, then why this role is the logical next step. No life story, no childhood.',
        { minutes: 30 },
      ),
      t(
        'walk-through-resume',
        'Walk me through your resume',
        'Chronological, most recent first, 30 to 45 seconds per entry. For each: the problem, what you owned, the technical decision you made, and the outcome. Skip anything you cannot defend under follow-up questions.',
        { minutes: 25 },
      ),
      t(
        'why-hire-you',
        'Why should we hire you?',
        'Map two or three requirements from their job description to specific things you have already shipped. Close on the gap you would fill on day one, not on generic enthusiasm.',
      ),
    ]),
    section('Projects and depth', [
      t(
        'tell-me-about-projects',
        'Tell me about your projects',
        'Pick one project and go deep rather than listing five. Structure: what it does, who uses it, architecture in three sentences, the hardest technical decision, what you would change now.',
        { minutes: 30 },
      ),
      t(
        'challenges-solved',
        'What challenges have you solved?',
        'Use a concrete failure with numbers: the symptom, how you isolated it, the fix, and the measured improvement. "It was slow, then I optimised it" is not an answer.',
        { difficulty: 'intermediate' },
      ),
      t(
        'technologies-you-know',
        'What technologies do you know?',
        'Tier your answer honestly: shipped to production, used in side projects, currently learning. Interviewers probe the top tier hard, so never inflate it.',
      ),
    ]),
    section('Fit', [
      t(
        'strengths',
        'What are your strengths?',
        'Choose a strength the role actually needs, then prove it with one story. Ownership end-to-end, debugging under pressure, or shipping without hand-holding all land well for juniors.',
      ),
      t(
        'weaknesses',
        'What are your weaknesses?',
        'A real one, plus the mechanism you built to contain it. Avoid humble-brags and avoid anything core to the job. Show the correction, not the confession.',
      ),
      t(
        'five-year-plan',
        'Where do you see yourself in five years?',
        'Direction over titles: deeper systems ownership, mentoring, architecture. Tie it to a path that plausibly exists inside their company.',
      ),
      t(
        'why-this-company',
        'Why do you want to join our company?',
        'Two specifics they cannot hear from another candidate: something about their product, engineering blog, open source, or scale. Then connect it to the work you want to do.',
      ),
    ]),
  ],
});
