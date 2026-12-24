-- The public website: blog, contact form and newsletter.
create table blog_category (
  id       uuid primary key default new_id(),
  slug     text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name     text not null check (length(btrim(name)) between 1 and 60),
  position integer not null default 0
);

create table blog_post (
  id               uuid primary key default new_id(),
  slug             text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title            text not null check (length(btrim(title)) between 1 and 200),
  excerpt          text check (length(excerpt) <= 500),
  -- Markdown.
  content          text not null default '',
  cover_image      text,
  cover_alt        text,
  meta_title       text,
  meta_description text,
  category_id      uuid references blog_category on delete set null,
  author_id        uuid references account on delete set null,
  author_name      text,
  -- Empty for a draft. A time in the future is a scheduled post, which then appears by itself.
  published_at     timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index blog_post_published on blog_post (published_at desc) where published_at is not null;
create index blog_post_category on blog_post (category_id, published_at desc);
create index blog_post_author on blog_post (author_id) where author_id is not null;

-- The contact form, and feedback from inside the app.
create table message (
  id          uuid primary key default new_id(),
  account_id  uuid references account on delete set null,
  kind        text not null default 'general' check (length(kind) between 1 and 40),
  name        text check (length(name) <= 100),
  email       text check (length(email) <= 254),
  body        text not null check (length(btrim(body)) between 1 and 10000),
  answered_at timestamptz,
  admin_note  text,
  created_at  timestamptz not null default now()
);
create index message_open on message (created_at desc) where answered_at is null;
create index message_created_at on message (created_at desc);
create index message_account on message (account_id) where account_id is not null;

create table newsletter_subscriber (
  id              uuid primary key default new_id(),
  email           text not null unique check (email = lower(btrim(email)) and email like '%_@_%' and length(email) <= 254),
  source          text check (length(source) <= 50),
  -- Empty until the link in the first email is opened.
  confirmed_at    timestamptz,
  unsubscribed_at timestamptz,
  created_at      timestamptz not null default now()
);

create trigger blog_post_touch before update on blog_post for each row execute function touch_updated_at();
