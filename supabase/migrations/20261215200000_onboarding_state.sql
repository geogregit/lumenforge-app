-- Per-person first-run tour, get-started guide, and document choice.
-- Does not delete users, clients, or apps.
-- Run this before the welcome tour can be remembered.

create table if not exists public.onboarding_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  tour_status text not null default 'unseen' check (tour_status in ('unseen', 'completed', 'skipped')),
  guide_status text not null default 'unseen' check (guide_status in ('unseen', 'completed', 'skipped')),
  document_choice text check (document_choice in ('app', 'own')),
  quick_link_label text,
  quick_link_url text,
  app_id uuid references public.workspace_apps (id) on delete set null,
  updated_at timestamptz not null default now()
);

alter table public.onboarding_state add column if not exists tour_status text not null default 'unseen';
alter table public.onboarding_state add column if not exists guide_status text not null default 'unseen';
alter table public.onboarding_state add column if not exists document_choice text;
alter table public.onboarding_state add column if not exists quick_link_label text;
alter table public.onboarding_state add column if not exists quick_link_url text;
alter table public.onboarding_state add column if not exists app_id uuid references public.workspace_apps (id) on delete set null;
alter table public.onboarding_state add column if not exists updated_at timestamptz not null default now();

alter table public.onboarding_state enable row level security;

revoke all on public.onboarding_state from anon;
grant select, insert, update on public.onboarding_state to authenticated;
grant all on public.onboarding_state to service_role;

drop policy if exists onboarding_select on public.onboarding_state;
create policy onboarding_select on public.onboarding_state
  for select to authenticated
  using (
    user_id = (select auth.uid())
    and (
      (select public.is_platform_owner())
      or exists (
        select 1 from public.workspace_members m
        where m.user_id = (select auth.uid())
      )
    )
  );

drop policy if exists onboarding_insert on public.onboarding_state;
create policy onboarding_insert on public.onboarding_state
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (
      (select public.is_platform_owner())
      or exists (
        select 1 from public.workspace_members m
        where m.user_id = (select auth.uid())
      )
    )
  );

drop policy if exists onboarding_update on public.onboarding_state;
create policy onboarding_update on public.onboarding_state
  for update to authenticated
  using (
    user_id = (select auth.uid())
    and (
      (select public.is_platform_owner())
      or exists (
        select 1 from public.workspace_members m
        where m.user_id = (select auth.uid())
      )
    )
  )
  with check (
    user_id = (select auth.uid())
    and (
      (select public.is_platform_owner())
      or exists (
        select 1 from public.workspace_members m
        where m.user_id = (select auth.uid())
      )
    )
  );
