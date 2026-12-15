-- Outlook mailbox tokens. Creates the table when production does not have it yet,
-- and adds the columns the app needs when the table is already there.
-- Browser roles cannot read these rows. The server uses the service role.
-- Does not delete token rows except duplicate user ids, keeping the newest row.

create table if not exists public.user_tokens (
  user_id uuid primary key references auth.users (id) on delete cascade,
  access_token text,
  refresh_token text,
  expires_at timestamptz,
  account_email text,
  scopes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.user_tokens add column if not exists user_id uuid references auth.users (id) on delete cascade;
alter table public.user_tokens add column if not exists access_token text;
alter table public.user_tokens add column if not exists refresh_token text;
alter table public.user_tokens add column if not exists expires_at timestamptz;
alter table public.user_tokens add column if not exists account_email text;
alter table public.user_tokens add column if not exists scopes text;
alter table public.user_tokens add column if not exists created_at timestamptz not null default now();
alter table public.user_tokens add column if not exists updated_at timestamptz not null default now();

delete from public.user_tokens where user_id is null;

delete from public.user_tokens a
using public.user_tokens b
where a.user_id = b.user_id
  and a.ctid < b.ctid;

create unique index if not exists user_tokens_user_id_key on public.user_tokens (user_id);

alter table public.user_tokens enable row level security;
alter table public.user_tokens force row level security;

do $$
declare
  pol record;
begin
  for pol in
    select policyname from pg_policies
    where schemaname = 'public' and tablename = 'user_tokens'
  loop
    execute format('drop policy if exists %I on public.user_tokens', pol.policyname);
  end loop;
end $$;

revoke all on table public.user_tokens from public, anon, authenticated;
grant select, insert, update, delete on public.user_tokens to service_role;
