create table focus_session (
  id              uuid primary key default new_id(),
  account_id      uuid not null references account on delete cascade,
  habit_id        uuid,
  -- The person's own date when it started.
  day             date not null,
  planned_minutes smallint not null check (planned_minutes between 1 and 180),
  focused_seconds integer not null default 0 check (focused_seconds between 0 and 86400),
  status          text not null default 'running' check (status in ('running', 'done', 'stopped')),
  started_at      timestamptz not null default now(),
  ended_at        timestamptz,
  constraint focus_session_ended check ((status = 'running') = (ended_at is null)),
  -- Deleting a habit keeps the minutes.
  foreign key (account_id, habit_id) references habit (account_id, id) on delete set null (habit_id)
);
create unique index focus_session_one_running on focus_session (account_id) where status = 'running';
create index focus_session_day on focus_session (account_id, day);
create index focus_session_habit on focus_session (account_id, habit_id) where habit_id is not null;

create table journal_entry (
  account_id  uuid not null references account on delete cascade,
  day         date not null check (day between '2000-01-01' and '2199-12-31'),
  -- 5 is great, 1 is terrible.
  mood        smallint check (mood between 1 and 5),
  reflection  text check (length(reflection) <= 10000),
  gratitude   text check (length(gratitude) <= 10000),
  wins        text check (length(wins) <= 10000),
  challenges  text check (length(challenges) <= 10000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  primary key (account_id, day),
  constraint journal_entry_not_empty check (num_nonnulls(mood, reflection, gratitude, wins, challenges) > 0)
);

create trigger journal_entry_touch before update on journal_entry for each row execute function touch_updated_at();
