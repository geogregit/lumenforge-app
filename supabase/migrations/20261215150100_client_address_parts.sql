-- Split client addresses into street, city, state, and ZIP.
-- The original address text is kept, so older records still display.
-- Run this before using the new Add Client form. Adding a client will fail until these columns exist.

alter table public."Clients" add column if not exists street text;
alter table public."Clients" add column if not exists city text;
alter table public."Clients" add column if not exists state text;
alter table public."Clients" add column if not exists zip text;
