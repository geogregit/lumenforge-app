-- Visit notes for a client. Same access idea as client documents:
-- a workspace member must have unlocked the profile.
-- Does not delete clients or documents.

create table if not exists public.visit_notes (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  client_id uuid not null references public."Clients" ("ID") on delete cascade,
  author_id uuid not null references auth.users (id) on delete cascade,
  appointment_id uuid references public.appointments (id) on delete set null,
  visit_date date not null,
  raw_text text not null,
  final_text text not null,
  ai_used boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.visit_notes add column if not exists workspace_id uuid references public.workspaces (id) on delete cascade;
alter table public.visit_notes add column if not exists client_id uuid references public."Clients" ("ID") on delete cascade;
alter table public.visit_notes add column if not exists author_id uuid references auth.users (id) on delete cascade;
alter table public.visit_notes add column if not exists appointment_id uuid references public.appointments (id) on delete set null;
alter table public.visit_notes add column if not exists visit_date date;
alter table public.visit_notes add column if not exists raw_text text;
alter table public.visit_notes add column if not exists final_text text;
alter table public.visit_notes add column if not exists ai_used boolean not null default false;
alter table public.visit_notes add column if not exists created_at timestamptz not null default now();
alter table public.visit_notes add column if not exists updated_at timestamptz not null default now();

create index if not exists visit_notes_client_id_idx on public.visit_notes (client_id, visit_date desc);
create index if not exists visit_notes_author_id_idx on public.visit_notes (author_id, created_at desc);
create index if not exists visit_notes_workspace_id_idx on public.visit_notes (workspace_id);

alter table public.visit_notes enable row level security;

revoke all on public.visit_notes from anon;
grant select, insert, update, delete on public.visit_notes to authenticated;
grant all on public.visit_notes to service_role;

drop policy if exists visit_notes_insert on public.visit_notes;
create policy visit_notes_insert on public.visit_notes
  for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and public.has_profile_unlock()
    and (public.is_platform_owner() or public.workspace_role(workspace_id) is not null)
  );

drop policy if exists visit_notes_read on public.visit_notes;
create policy visit_notes_read on public.visit_notes
  for select to authenticated
  using (
    public.has_profile_unlock()
    and (public.is_platform_owner() or public.workspace_role(workspace_id) is not null)
  );

drop policy if exists visit_notes_update on public.visit_notes;
create policy visit_notes_update on public.visit_notes
  for update to authenticated
  using (
    author_id = (select auth.uid())
    and public.has_profile_unlock()
    and (public.is_platform_owner() or public.workspace_role(workspace_id) is not null)
  )
  with check (
    author_id = (select auth.uid())
    and public.has_profile_unlock()
    and (public.is_platform_owner() or public.workspace_role(workspace_id) is not null)
  );

drop policy if exists visit_notes_delete on public.visit_notes;
create policy visit_notes_delete on public.visit_notes
  for delete to authenticated
  using (
    author_id = (select auth.uid())
    and public.has_profile_unlock()
    and (public.is_platform_owner() or public.workspace_role(workspace_id) is not null)
  );
