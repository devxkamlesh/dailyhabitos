create table admin (
  account_id uuid primary key references account on delete cascade,
  role       text not null check (role in ('owner', 'editor', 'support')),
  added_by   uuid references account on delete set null,
  added_at   timestamptz not null default now()
);
create index admin_added_by on admin (added_by) where added_by is not null;

-- What admins did. Rows can be added but not changed. When an admin's account goes, the entry stays without the name.
create table admin_log (
  id         bigint generated always as identity primary key,
  admin_id   uuid references account on delete set null,
  action     text not null check (length(action) between 1 and 100),
  target     text,
  detail     jsonb not null default '{}',
  ip         text check (length(ip) <= 60),
  created_at timestamptz not null default now()
);
create index admin_log_admin on admin_log (admin_id, created_at desc);
create index admin_log_created_at on admin_log (created_at desc);

create function admin_log_is_final() returns trigger language plpgsql as $$
begin
  if to_jsonb(new) - 'admin_id' = to_jsonb(old) - 'admin_id' and new.admin_id is null then
    return new;
  end if;
  raise exception 'admin_log entries cannot be changed';
end $$;
create trigger admin_log_final before update on admin_log for each row execute function admin_log_is_final();
