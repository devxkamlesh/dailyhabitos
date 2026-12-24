-- A pause keeps the days and the target next to it, so that starting again brings back what was chosen.
-- This replaces "due on no days" as the way to write a pause.
alter table habit_schedule add column paused boolean not null default false;
update habit_schedule set paused = true, weekdays = 127 where weekdays = 0;
alter table habit_schedule add constraint habit_schedule_some_day check (weekdays > 0);
