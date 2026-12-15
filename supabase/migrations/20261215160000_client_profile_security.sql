-- Client profile lock, appointments, private documents, and a contact log.
-- Does not delete clients or logins.
-- Run this before using the locked client profile, document uploads, or visit history.

create table if not exists public.profile_unlocks (
  user_id uuid primary key references auth.users (id) on delete cascade,
  expires_at timestamptz not null
);

create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  client_id uuid not null references public."Clients" ("ID") on delete cascade,
  visit_date date not null,
  visit_time text,
  created_at timestamptz not null default now()
);

create table if not exists public.client_documents (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  client_id uuid not null references public."Clients" ("ID") on delete cascade,
  file_name text not null,
  storage_path text not null unique,
  uploaded_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.client_contacts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  client_id uuid not null references public."Clients" ("ID") on delete cascade,
  user_id uuid references auth.users (id) on delete set null,
  channel text not null check (channel in ('email', 'sms')),
  created_at timestamptz not null default now()
);

create or replace function public.has_profile_unlock()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profile_unlocks
    where user_id = auth.uid() and expires_at > now()
  );
$$;

alter table public.profile_unlocks enable row level security;
alter table public.appointments enable row level security;
alter table public.client_documents enable row level security;
alter table public.client_contacts enable row level security;

grant all on public.profile_unlocks, public.appointments, public.client_documents, public.client_contacts to service_role;
grant select on public.profile_unlocks to authenticated;
grant select, insert on public.appointments to authenticated;
grant select, insert, delete on public.client_documents to authenticated;
grant select, insert on public.client_contacts to authenticated;
grant execute on function public.has_profile_unlock() to authenticated, service_role;

drop policy if exists unlocks_read on public.profile_unlocks;
create policy unlocks_read on public.profile_unlocks
  for select to authenticated
  using (user_id = auth.uid());

drop policy if exists appointments_insert on public.appointments;
create policy appointments_insert on public.appointments
  for insert to authenticated
  with check (public.is_platform_owner() or public.workspace_role(workspace_id) is not null);

drop policy if exists appointments_read on public.appointments;
create policy appointments_read on public.appointments
  for select to authenticated
  using (
    public.has_profile_unlock()
    and (public.is_platform_owner() or public.workspace_role(workspace_id) is not null)
  );

drop policy if exists documents_write on public.client_documents;
create policy documents_write on public.client_documents
  for insert to authenticated
  with check (
    public.has_profile_unlock()
    and (public.is_platform_owner() or public.workspace_role(workspace_id) is not null)
  );

drop policy if exists documents_read on public.client_documents;
create policy documents_read on public.client_documents
  for select to authenticated
  using (
    public.has_profile_unlock()
    and (public.is_platform_owner() or public.workspace_role(workspace_id) is not null)
  );

drop policy if exists documents_delete on public.client_documents;
create policy documents_delete on public.client_documents
  for delete to authenticated
  using (
    public.has_profile_unlock()
    and (public.is_platform_owner() or public.workspace_role(workspace_id) is not null)
  );

drop policy if exists contacts_write on public.client_contacts;
create policy contacts_write on public.client_contacts
  for insert to authenticated
  with check (
    public.has_profile_unlock()
    and (public.is_platform_owner() or public.workspace_role(workspace_id) is not null)
  );

drop policy if exists contacts_read on public.client_contacts;
create policy contacts_read on public.client_contacts
  for select to authenticated
  using (
    public.has_profile_unlock()
    and (public.is_platform_owner() or public.workspace_role(workspace_id) is not null)
  );

do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'storage' and table_name = 'buckets'
  ) then
    insert into storage.buckets (id, name, public)
    values ('client-documents', 'client-documents', false)
    on conflict (id) do nothing;
  end if;
end $$;
