-- A phone or browser that agreed to notifications.
create table device (
  id           uuid primary key default new_id(),
  account_id   uuid not null references account on delete cascade,
  endpoint     text not null unique check (endpoint like 'https://%' and length(endpoint) <= 2000),
  p256dh       text not null,
  auth         text not null,
  user_agent   text check (length(user_agent) <= 300),
  -- Counts sends that failed in a row, so dead devices can be dropped.
  failures     smallint not null default 0 check (failures >= 0),
  last_sent_at timestamptz,
  created_at   timestamptz not null default now()
);
create index device_account on device (account_id);

create table reminder (
  account_id uuid not null,
  habit_id   uuid not null,
  -- The time on the person's own clock.
  at         time not null,
  -- The same time as a moment in the world. Sending looks only at this column, so it reads the few
  -- reminders that are due and never the whole table. Empty while the reminder is off.
  next_at    timestamptz,
  primary key (account_id, habit_id, at),
  foreign key (account_id, habit_id) references habit (account_id, id) on delete cascade
);
create index reminder_next_at on reminder (next_at) where next_at is not null;
