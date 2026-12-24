export interface HelpAnswer {
  q: string
  /** Links are written as [text](/path). */
  a: string
  /** Other words people might search for. */
  also?: string
}

export const HELP: { id: string; title: string; items: HelpAnswer[] }[] = [
  {
    id: 'start',
    title: 'Getting started',
    items: [
      { q: 'How do I add my first habit?', a: 'Log in, open Habits and press New. Give it a name, choose an icon and a colour, and pick the days it is due. It appears on your Dashboard on those days.', also: 'create new make' },
      { q: 'How many habits should I track?', a: 'Two or three to begin with. Add another once those feel easy. The [daily guide](/blog/daily-habit-tracker-guide) has more on choosing them.', also: 'number limit' },
      { q: 'Does it work on my phone?', a: 'Yes. Open dailyhabitos.online in your phone browser and log in. There is nothing to download from an app store.', also: 'app ios android iphone install' },
      { q: 'What does it cost?', a: 'Nothing. Every feature is free and there are no adverts.', also: 'price free paid premium subscription' },
    ],
  },
  {
    id: 'habits',
    title: 'Habits',
    items: [
      { q: 'What is the difference between the two kinds of habit?', a: 'A yes-or-no habit is done when you tick it. A numeric habit has a target and a unit, such as 8 glasses or 10 pages, and is done when you reach the target.', also: 'type boolean count water' },
      { q: 'Can a habit be due only on some days?', a: 'Yes. Choose daily, weekdays, weekends, or custom and pick the days. On the other days the habit is resting and is not counted.', also: 'schedule custom rest frequency' },
      { q: 'I ticked something by mistake. Can I undo it?', a: 'Yes. Press Undo on the habit, any time on the same day.', also: 'untick wrong' },
      { q: 'I forgot to tick yesterday. Can I fix it?', a: 'Not yet. Only today can be changed for now. Fixing yesterday is on the [roadmap](/roadmap).', also: 'past day edit previous' },
      { q: 'Where can I see a whole month?', a: 'The monthly view shows one row for each habit and one square for each day, with your totals underneath.', also: 'calendar month grid' },
    ],
  },
  {
    id: 'streaks',
    title: 'Streaks and badges',
    items: [
      { q: 'How is a streak counted?', a: 'A streak is the number of due days in a row on which you did the habit. Today only counts once it is done, so an unfinished today does not end it.', also: 'days row current longest' },
      { q: 'What happens when I miss a day?', a: 'The current streak starts again. Your longest streak, your badges and everything you have already done stay as they are.', also: 'lost reset zero skip' },
      { q: 'Do rest days break a streak?', a: 'No. Days on which the habit is not due are skipped. They do not add to the streak and they do not end it.', also: 'weekend holiday' },
      { q: 'How do I earn a badge?', a: 'There are six, for streaks of 7, 14, 30, 60, 100 and 365 days. You keep a badge once you have earned it.', also: 'achievement award trophy' },
    ],
  },
  {
    id: 'focus',
    title: 'Focus timer',
    items: [
      { q: 'How do I start a session?', a: 'Open Focus, choose 15, 25, 45 or 60 minutes and press play. You can pause, or start again from the full time.', also: 'pomodoro timer minutes' },
      { q: 'Can a session count towards a habit?', a: 'Yes. Pick a habit before you start and the session belongs to it. Habits measured in minutes work well for this.', also: 'link connect' },
      { q: 'Can I use the timer without a habit?', a: 'Yes. Choose free focus. The minutes still show up in your focus history.', also: 'free session' },
    ],
  },
  {
    id: 'journal',
    title: 'Journal',
    items: [
      { q: 'What do I write in the journal?', a: 'Whatever helps. There is a mood to pick, and boxes for how the day went, what you are grateful for, what went well and what was hard. You can leave any of them empty.', also: 'diary mood gratitude wins challenges entry' },
      { q: 'Can anyone else read my entries?', a: 'They are not shown to other users. What we store, and why, is on the [privacy page](/privacy).', also: 'private public secret' },
    ],
  },
  {
    id: 'account',
    title: 'Account and data',
    items: [
      { q: 'I forgot my password', a: 'Use [the reset page](/forgot-password). The link we send works for 30 minutes. If it does not arrive, look in spam.', also: 'login sign in reset email locked' },
      { q: 'How do I turn on two-step login?', a: 'Open Settings, then Security. Scan the code with an authenticator app on your phone and type in the number it shows. Save the backup codes: they let you in if you lose your phone.', also: '2fa two factor authenticator security' },
      { q: 'How do I change my time zone?', a: 'We take it from your browser when you sign up. To change it, open Settings, then Profile & account. When you travel, the app asks whether to switch.', also: 'timezone clock travel midnight day' },
      { q: 'How do I download my data?', a: 'Open Settings, then Data & privacy. Take everything as one JSON file, or your habits and journal as CSV for a spreadsheet.', also: 'export backup csv json' },
      { q: 'How do I delete my account?', a: 'Open Settings, then Data & privacy, then Delete my account. You have 7 days to change your mind, and then everything is removed.', also: 'remove close gdpr' },
      { q: 'How do I change to dark mode?', a: 'Use the theme button at the top of any page, or Settings, then Appearance. You can also let it follow your device.', also: 'theme light colour appearance' },
      { q: 'Does Habitos connect to Google Calendar?', a: 'No. You can log in with Google, but your habits are not copied to your calendar.', also: 'sync integration' },
    ],
  },
]
