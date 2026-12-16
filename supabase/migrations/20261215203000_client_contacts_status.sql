-- Honest record of whether a message was sent, failed, or only opened on the person's own device.
-- Existing rows were opened in a mail or messages app, so they are marked opened.
-- Does not delete contact rows.

alter table public.client_contacts add column if not exists status text;

update public.client_contacts
set status = 'opened'
where status is null;

alter table public.client_contacts alter column status set default 'opened';

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and table_name = 'client_contacts'
      and column_name = 'status'
      and is_nullable = 'YES'
  ) then
    alter table public.client_contacts alter column status set not null;
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'client_contacts_status_check'
      and conrelid = 'public.client_contacts'::regclass
  ) then
    alter table public.client_contacts
      add constraint client_contacts_status_check
      check (status in ('sent', 'failed', 'opened'));
  end if;
end $$;
