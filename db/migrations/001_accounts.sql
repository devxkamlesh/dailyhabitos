-- Accounts, signing in, and settings.

-- Ids that sort by the time they were made, so new rows go to the end of an index instead of all over it.
create function new_id() returns uuid language sql volatile parallel safe as $$
  select encode(
    set_bit(set_bit(
      overlay(uuid_send(gen_random_uuid())
        placing substring(int8send((extract(epoch from clock_timestamp()) * 1000)::bigint) from 3) from 1 for 6),
      52, 1), 53, 1), 'hex')::uuid
$$;

create function touch_updated_at() returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

create table account (
  id                uuid primary key default new_id(),
  email             text not null unique check (email = lower(btrim(email)) and email like '%_@_%' and length(email) <= 254),
  password_hash     text,
  -- Google's own id for the person. Never match on email alone: an address can be given to someone else.
  google_id         text unique,
  email_verified_at timestamptz,
  failed_logins     smallint not null default 0 check (failed_logins >= 0),
  locked_until      timestamptz,
  last_login_at     timestamptz,
  banned_at         timestamptz,
  ban_reason        text,
  -- Set when someone asks to delete their account: everything goes at this time unless they change their mind.
  delete_at         timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint account_can_sign_in check (password_hash is not null or google_id is not null)
);
create index account_delete_at on account (delete_at) where delete_at is not null;
create index account_created_at on account (created_at desc);

create table profile (
  account_id     uuid primary key references account on delete cascade,
  name           text not null check (length(btrim(name)) between 1 and 80),
  avatar         text,
  time_zone      text not null default 'UTC' check (length(time_zone) between 1 and 64),
  theme          text not null default 'system' check (theme in ('light', 'dark', 'system')),
  -- 0 is Monday.
  week_starts_on smallint not null default 0 check (week_starts_on between 0 and 6),
  focus_minutes  smallint not null default 25 check (focus_minutes between 1 and 180),
  sound          boolean not null default true,
  push_reminders boolean not null default true,
  weekly_email   boolean not null default false,
  quiet_from     time,
  quiet_until    time,
  onboarded_at   timestamptz,
  updated_at     timestamptz not null default now(),
  constraint profile_quiet_hours check ((quiet_from is null) = (quiet_until is null))
);

-- The browser holds a random token. Only its hash is stored, so a copy of this table signs nobody in.
create table session (
  id           text primary key,
  account_id   uuid not null references account on delete cascade,
  created_at   timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at   timestamptz not null,
  user_agent   text check (length(user_agent) <= 300),
  ip           text check (length(ip) <= 60)
);
create index session_account on session (account_id, last_seen_at desc);
create index session_expires_at on session (expires_at);

-- Links sent by email. Hashed as above, and each works once.
create table email_link (
  id         text primary key,
  account_id uuid not null references account on delete cascade,
  purpose    text not null check (purpose in ('verify_email', 'reset_password')),
  expires_at timestamptz not null,
  used_at    timestamptz,
  created_at timestamptz not null default now()
);
create index email_link_account on email_link (account_id, purpose);
create index email_link_expires_at on email_link (expires_at);

create table two_step_login (
  account_id       uuid primary key references account on delete cascade,
  -- Encrypted by the app before it gets here.
  secret           text not null,
  backup_codes     text[] not null default '{}',
  -- Empty until the first code has been entered correctly.
  enabled_at       timestamptz,
  -- The time step of the last accepted code, so a code cannot be used twice.
  last_step        bigint,
  created_at       timestamptz not null default now()
);

-- Counts attempts, such as logins from one address. Fine to lose in a crash, so it skips the write-ahead log.
create unlogged table rate_limit (
  key       text primary key,
  hits      integer not null default 1 check (hits >= 0),
  resets_at timestamptz not null
);
create index rate_limit_resets_at on rate_limit (resets_at);

create trigger account_touch before update on account for each row execute function touch_updated_at();
create trigger profile_touch before update on profile for each row execute function touch_updated_at();
