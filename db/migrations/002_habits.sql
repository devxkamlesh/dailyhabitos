-- Habits and ticks. Streaks, scores and totals are worked out from these and never stored:
-- see src/lib/habits/rules.ts.

create table habit (
  id          uuid primary key default new_id(),
  account_id  uuid not null references account on delete cascade,
  name        text not null check (length(btrim(name)) between 1 and 100),
  note        text check (length(note) <= 500),
  icon        text check (length(icon) <= 50),
  color       text check (color ~ '^#[0-9a-f]{6}$'),
  -- One simple group, such as Morning or Health.
  group_name  text check (length(btrim(group_name)) between 1 and 40),
  kind        text not null default 'yes_no' check (kind in ('yes_no', 'number')),
  unit        text check (length(unit) <= 30),
  position    integer not null default 0,
  archived_at timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  -- Lets the tables below prove that a habit belongs to the account they name.
  constraint habit_owner unique (account_id, id)
);
create index habit_list on habit (account_id, position) where archived_at is null;

-- Which days a habit is due, and how much counts as done. A change adds a row that starts on that day, so
-- the past keeps the rules it was lived under. A paused habit is one that is due on no days.
create table habit_schedule (
  account_id uuid not null,
  habit_id   uuid not null,
  starts_on  date not null check (starts_on between '2000-01-01' and '2199-12-31'),
  -- One bit for each weekday: Monday is 1, Tuesday 2, Wednesday 4, up to Sunday 64. Every day is 127.
  weekdays   smallint not null check (weekdays between 0 and 127),
  target     integer not null default 1 check (target between 1 and 1000000),
  primary key (account_id, habit_id, starts_on),
  foreign key (account_id, habit_id) references habit (account_id, id) on delete cascade
);

-- One row for each habit and day. The key starts with the account, so one person's ticks are found without
-- reading anyone else's, and the table can be split by account if it ever gets too big for one piece.
create table tick (
  account_id uuid not null,
  habit_id   uuid not null,
  day        date not null check (day between '2000-01-01' and '2199-12-31'),
  -- 1 for a yes-or-no habit. Undoing a tick sets this to 0 and keeps the row, so an older change that
  -- arrives late from a phone without internet cannot bring the tick back.
  amount     integer not null check (amount between 0 and 1000000),
  note       text check (length(note) <= 1000),
  -- When the person made the change, by their device. The latest change wins.
  changed_at timestamptz not null default now(),
  primary key (account_id, habit_id, day),
  foreign key (account_id, habit_id) references habit (account_id, id) on delete cascade
) with (fillfactor = 90);
create index tick_day on tick (account_id, day);

-- Kept for good once earned, even if a later edit shortens the streak.
create table badge (
  account_id uuid not null references account on delete cascade,
  days       smallint not null check (days in (7, 14, 30, 60, 100, 365)),
  earned_on  date not null,
  primary key (account_id, days)
);

create trigger habit_touch before update on habit for each row execute function touch_updated_at();
