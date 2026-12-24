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
      { q: 'How do I add my first habit?', a: 'The first time you log in, pick from a few common habits or type your own, choose the days and tick the first one. Later, open Habits and press New.', also: 'create new make' },
      { q: 'How many habits should I track?', a: 'Two or three to begin with. Add another once those feel easy. The [daily guide](/blog/daily-habit-tracker-guide) has more on choosing them.', also: 'number limit' },
      { q: 'Does it work on my phone?', a: 'Yes. Open dailyhabitos.online in your phone browser and log in. There is nothing to download from an app store, and you can put it on your home screen.', also: 'app ios android iphone install' },
      { q: 'What does it cost?', a: 'Nothing. Every feature is free and there are no adverts.', also: 'price free paid premium subscription' },
    ],
  },
  {
    id: 'habits',
    title: 'Habits',
    items: [
      { q: 'What is the difference between the two kinds of habit?', a: 'A yes-or-no habit is done when you tick it. A numeric habit has a target and a unit, such as 8 glasses or 10 pages, and is done when you reach the target.', also: 'type boolean count water' },
      { q: 'Can a habit be due only on some days?', a: 'Yes. Pick any days of the week, or choose every day, weekdays or weekends. On the other days the habit is resting and is not counted.', also: 'schedule custom rest frequency' },
      { q: 'I ticked something by mistake. Can I undo it?', a: 'Yes. Tap the tick again and it is gone.', also: 'untick wrong' },
      { q: 'I forgot to tick yesterday. Can I fix it?', a: 'Yes. On your Dashboard, press the arrow next to Today to go back a day. In the month view you can tap any past day. Your streak is counted again at once.', also: 'past day edit previous' },
      { q: 'Can I stop a habit for a while?', a: 'Yes. Open Habits, press the three dots and choose Pause. It rests until you start it again, and its streak waits. Deleting a habit also deletes its ticks.', also: 'pause holiday sick break archive delete remove' },
      { q: 'What happens when I change the days of a habit?', a: 'The new days count from now on. The days behind you keep the rules they had, so an old streak does not change.', also: 'edit schedule target' },
      { q: 'I used paper before. Can I add older days?', a: 'Yes. Edit the habit, set its first day to an earlier date, and tick the days since then in the month view.', also: 'import past backfill start date' },
      { q: 'Where can I see a whole month?', a: 'The monthly view shows one row for each habit and one square for each day, with your totals underneath.', also: 'calendar month grid' },
    ],
  },
  {
    id: 'phone',
    title: 'Phone and reminders',
    items: [
      { q: 'How do I put Habitos on my home screen?', a: 'Log in on your phone, then open Settings, then Phone & reminders. It shows the steps for your phone. On an iPhone, use Safari: tap Share, then Add to Home Screen, and log in once more in the new app.', also: 'install app icon android iphone ios add' },
      { q: 'Does it work without internet?', a: 'Yes, once you have opened it with internet on that device. You see your habits and can tick them. The ticks are kept on the device and sent when you are back online. Adding or changing habits needs internet.', also: 'offline airplane mode connection sync' },
      { q: 'I ticked on two devices, and one was offline. Which one counts?', a: 'The newest change to that habit on that day.', also: 'conflict sync double' },
      { q: 'How do I get a reminder?', a: 'Edit a habit and add up to five times. Then turn reminders on for each phone or computer that should show them, there or in Settings, then Phone & reminders. You get one only on days when the habit is due, and not once it is done.', also: 'notification push alert alarm time' },
      { q: 'Why does my iPhone not show reminders?', a: 'Apple allows them only for apps on the home screen. Add Habitos to your home screen, open it from there and turn reminders on. You need iOS 16.4 or newer.', also: 'ios notification not working safari' },
      { q: 'Can I keep the night quiet?', a: 'Yes. Open Settings, then Phone & reminders, and set your quiet hours. You can also stop all reminders for a while and keep the times.', also: 'do not disturb sleep mute holiday' },
    ],
  },
  {
    id: 'streaks',
    title: 'Streaks and badges',
    items: [
      { q: 'How is a streak counted?', a: 'A habit has its own streak: the due days in a row on which you did it. The streak on your Dashboard counts the days on which you did everything that was due. Today only counts once it is done, so an unfinished today does not end a streak.', also: 'days row current longest' },
      { q: 'What happens when I miss a day?', a: 'The current streak starts again. Your longest streak, your badges and everything you have already done stay as they are.', also: 'lost reset zero skip' },
      { q: 'Do rest days break a streak?', a: 'No. Days on which the habit is not due are skipped. They do not add to the streak and they do not end it.', also: 'weekend holiday' },
      { q: 'What is the consistency score?', a: 'Out of everything that was due, the part you did. Rest days do not count, and today only counts once it is done. Insights shows it for 30 days, 12 weeks or 12 months, and for each weekday, habit and group.', also: 'percent insights analytics progress statistics best day' },
      { q: 'How do I earn a badge?', a: 'There are six, for 7, 14, 30, 60, 100 and 365 days in a row on which everything due was done. You keep a badge once you have earned it. They are at the bottom of Insights.', also: 'achievement award trophy' },
    ],
  },
  {
    id: 'focus',
    title: 'Focus timer',
    items: [
      { q: 'How do I start a session?', a: 'Open Focus, choose 15, 25, 45 or 60 minutes and press play. You can pause and go on later, or stop early: the whole minutes until then are kept.', also: 'pomodoro timer minutes pause stop' },
      { q: 'Does the timer stop when I close the app?', a: 'No. It goes on, and is the same on all your devices. If you turned on [reminders on your phone](/help#phone), you get a notification when it is over.', also: 'background closed locked screen notification' },
      { q: 'Can a session count towards a habit?', a: 'Yes. Pick a habit before you start. A habit measured in minutes gets the minutes added, and a yes-or-no habit is ticked when the time is over.', also: 'link connect' },
      { q: 'Can I use the timer without a habit?', a: 'Yes. Choose free focus. The minutes still show under Recent and in your Insights.', also: 'free session' },
    ],
  },
  {
    id: 'journal',
    title: 'Journal',
    items: [
      { q: 'What do I write in the journal?', a: 'Whatever helps. There is a mood to pick, and boxes for how the day went, what you are grateful for, what went well and what was hard. You can leave any of them empty.', also: 'diary mood gratitude wins challenges entry' },
      { q: 'Can I change an old entry?', a: 'Yes. Go to the day with the arrows or the calendar, or open it under Past entries, and write. It saves while you type.', also: 'edit past yesterday save delete' },
      { q: 'How do I find something I wrote?', a: 'Use the search box under Past entries, at the bottom of the journal. You can also show only the days with one mood.', also: 'search look find word' },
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
