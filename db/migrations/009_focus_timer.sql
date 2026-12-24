-- The focus timer runs in the database, not in a browser: closing the app does not stop it.

-- While it counts down, the moment it will be over. Empty while it is paused and after it has ended; then
-- focused_seconds says how far it got.
alter table focus_session add column ends_at timestamptz;
alter table focus_session add constraint focus_session_counting check (ends_at is null or status = 'running');
create index focus_session_ends on focus_session (ends_at) where ends_at is not null;
