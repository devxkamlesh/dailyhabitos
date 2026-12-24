-- Reminders on phones.

-- A device belongs to the login it was added from, so logging out, also from another device, stops its
-- reminders. Nothing could be sent before this, so there are no devices to keep.
delete from device;
alter table device add column session_id text not null references session on delete cascade;
create index device_session on device (session_id);

-- The next moment after `since` at which clocks in `zone` show `clock`. Summer time is taken care of.
create function next_time(clock time, zone text, since timestamptz) returns timestamptz language sql stable as $$
  select min(moment)
    from (select ((since at time zone zone)::date + n + clock) at time zone zone as moment from generate_series(0, 2) n) days
   where moment > since
$$;
