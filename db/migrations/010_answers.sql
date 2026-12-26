-- What was written back to somebody, and by whom.
alter table message add column answer text check (length(answer) <= 50000);
alter table message add column answered_by uuid references account on delete set null;
create index message_answered_by on message (answered_by) where answered_by is not null;
