import { defineModule, section, t } from '@/content/authoring';

export default defineModule({
  slug: 'behavioural',
  title: 'Behavioural',
  summary: 'Prepare five real stories in STAR form and reuse them. Vague answers here undo a strong technical round.',
  track: 'foundation',
  badge: 'BH',
  sections: [
    section('Method', [
      t(
        'star-method',
        'STAR method',
        'Situation, Task, Action, Result. Two sentences of context, then most of your time on what you personally did, closing with a measurable outcome and what you learned. "We" hides your contribution.',
        { minutes: 20 },
      ),
    ]),
    section('Stories to prepare', [
      t(
        'challenge',
        'Tell me about a challenge',
        'Pick a technical problem with a real constraint. Show the diagnosis, not just the fix: what you measured, what you ruled out, and the number that moved.',
      ),
      t(
        'failure',
        'Tell me about a failure',
        'Own it without theatre. What broke, what it cost, what you did in the moment, and the specific practice you changed afterwards so it cannot recur.',
      ),
      t(
        'team-conflict',
        'Team conflict',
        'Disagreement over a technical decision works well. Show that you sought their reasoning, argued from data or a prototype, and committed to the outcome even when it was not yours.',
      ),
      t(
        'deadline-pressure',
        'Deadline pressure',
        'Demonstrate scope negotiation, not heroics. What you cut, what you shipped, what you communicated early, and what you paid back afterwards.',
      ),
      t(
        'leadership',
        'Leadership example',
        'Leadership without a title: unblocking someone, taking on the ambiguous piece, writing the doc nobody wanted to write, mentoring a newer contributor.',
      ),
      t(
        'learning-quickly',
        'Learning something quickly',
        'Name the thing, the deadline, and your method: docs first, small spike, then real usage. End with what you shipped with it.',
      ),
      t(
        'biggest-achievement',
        'Biggest achievement',
        'Choose impact over difficulty and quantify it: users, latency, revenue, hours saved. Explain why it was hard and what part was yours.',
      ),
    ]),
  ],
});
