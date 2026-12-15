-- Workspaces for ALLAYABODE.
-- Safe for an existing project: this file does not delete auth users, profiles, or client rows.
-- It adds tables and columns, then attaches any existing client rows to the Allay Abode workspace.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  office_address text,
  email text,
  is_platform_owner boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.profiles add column if not exists full_name text;
alter table public.profiles add column if not exists office_address text;
alter table public.profiles add column if not exists email text;
alter table public.profiles add column if not exists is_platform_owner boolean not null default false;
alter table public.profiles add column if not exists created_at timestamptz not null default now();

create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  tagline text not null default 'The work apps your team uses, in one place.',
  logo_on_dark text,
  logo_on_light text,
  color_brand text not null default '#1F4B3A',
  color_brand_foreground text not null default '#F8F5F0',
  color_accent text not null default '#C4A574',
  color_canvas text not null default '#F4F1EB',
  color_ink text not null default '#1C1917',
  created_at timestamptz not null default now()
);

create table if not exists public.workspace_members (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('admin', 'member')),
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create table if not exists public.workspace_modules (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  module_key text not null check (module_key in ('booking', 'clients', 'import', 'routes', 'notifications')),
  enabled boolean not null default false,
  primary key (workspace_id, module_key)
);

create table if not exists public.app_categories (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name text not null,
  description text not null default '',
  sort_order integer not null default 0
);

create table if not exists public.workspace_apps (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  category_id uuid references public.app_categories (id) on delete set null,
  name text not null,
  description text not null default '',
  href text not null default '',
  icon text not null default 'home',
  logo_url text,
  kind text not null default 'link' check (kind in ('link', 'action')),
  webhook_url text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.app_pins (
  user_id uuid not null references auth.users (id) on delete cascade,
  app_id uuid not null references public.workspace_apps (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, app_id)
);

create table if not exists public.workspace_invites (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  email text not null,
  role text not null check (role in ('admin', 'member')),
  token text not null unique default encode(gen_random_bytes(16), 'hex'),
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

-- Keep the existing client list. Create it only on a brand-new database.
do $$
begin
  if not exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'Clients'
  ) then
    create table public."Clients" (
      "ID" uuid primary key default gen_random_uuid(),
      name text,
      email text,
      phone text,
      address text,
      "user_ID" uuid,
      workspace_id uuid references public.workspaces (id) on delete set null,
      created_at timestamptz not null default now()
    );
  else
    alter table public."Clients"
      add column if not exists workspace_id uuid references public.workspaces (id) on delete set null;
  end if;
end $$;

create or replace function public.is_platform_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select is_platform_owner from public.profiles where id = auth.uid()), false);
$$;

create or replace function public.workspace_role(target uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.workspace_members
  where workspace_id = target and user_id = auth.uid();
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', '')
  )
  on conflict (id) do update
    set email = excluded.email;

  insert into public.workspace_members (workspace_id, user_id, role)
  select i.workspace_id, new.id, i.role
  from public.workspace_invites i
  where lower(i.email) = lower(coalesce(new.email, ''))
    and i.accepted_at is null
  on conflict do nothing;

  update public.workspace_invites
  set accepted_at = now()
  where lower(email) = lower(coalesce(new.email, ''))
    and accepted_at is null;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Apps the browser may read. The webhook address is not included.
create or replace view public.workspace_apps_public as
select
  a.id,
  a.workspace_id,
  a.category_id,
  a.name,
  a.description,
  a.href,
  a.icon,
  a.logo_url,
  a.kind,
  a.sort_order,
  a.created_at,
  (coalesce(a.webhook_url, '') <> '') as has_webhook
from public.workspace_apps a
where public.is_platform_owner()
   or exists (
     select 1 from public.workspace_members m
     where m.workspace_id = a.workspace_id and m.user_id = auth.uid()
   );

insert into public.workspaces (
  name, slug, tagline, logo_on_dark, logo_on_light
)
select
  'Allay Abode',
  'allay-abode',
  'The work apps your team uses, in one place.',
  '/logo-on-dark.png',
  '/logo-on-light.png'
where not exists (select 1 from public.workspaces where slug = 'allay-abode');

insert into public.workspace_modules (workspace_id, module_key, enabled)
select w.id, key, true
from public.workspaces w
cross join (values ('booking'), ('clients'), ('import'), ('routes'), ('notifications')) as mods(key)
where w.slug = 'allay-abode'
on conflict do nothing;

update public."Clients"
set workspace_id = (select id from public.workspaces where slug = 'allay-abode')
where workspace_id is null;

update public.profiles
set is_platform_owner = true
where lower(email) = 'green.george@live.com';

insert into public.workspace_members (workspace_id, user_id, role)
select w.id, p.id, 'admin'
from public.workspaces w
join public.profiles p on lower(p.email) = 'green.george@live.com'
where w.slug = 'allay-abode'
on conflict do nothing;

alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.workspace_modules enable row level security;
alter table public.app_categories enable row level security;
alter table public.workspace_apps enable row level security;
alter table public.app_pins enable row level security;
alter table public.workspace_invites enable row level security;
alter table public."Clients" enable row level security;

do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'user_tokens'
  ) then
    execute 'alter table public.user_tokens enable row level security';
  end if;
end $$;

grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on function public.is_platform_owner() to authenticated, service_role;
grant execute on function public.workspace_role(uuid) to authenticated, service_role;

grant select, insert, update on public.profiles to authenticated;
grant select on public.workspaces to authenticated;
grant select, insert, update, delete on public.workspace_members to authenticated;
grant select, insert, update, delete on public.workspace_modules to authenticated;
grant select, insert, update, delete on public.app_categories to authenticated;
grant select on public.workspace_apps_public to authenticated;
revoke all on public.workspace_apps from anon, authenticated;
grant select, insert, delete on public.app_pins to authenticated;
grant select, insert, update, delete on public.workspace_invites to authenticated;
grant select, insert, update, delete on public."Clients" to authenticated;

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_platform_owner());

drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create or replace function public.protect_platform_owner_flag()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.is_platform_owner is distinct from old.is_platform_owner
     and auth.uid() is not null
     and not public.is_platform_owner() then
    new.is_platform_owner := old.is_platform_owner;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_platform_owner_flag on public.profiles;
create trigger protect_platform_owner_flag
  before update on public.profiles
  for each row execute function public.protect_platform_owner_flag();

drop policy if exists profiles_insert on public.profiles;
create policy profiles_insert on public.profiles
  for insert to authenticated
  with check (id = auth.uid() and is_platform_owner = false);

drop policy if exists workspaces_select on public.workspaces;
create policy workspaces_select on public.workspaces
  for select to authenticated
  using (
    public.is_platform_owner()
    or exists (
      select 1 from public.workspace_members m
      where m.workspace_id = id and m.user_id = auth.uid()
    )
  );

drop policy if exists workspaces_update on public.workspaces;
create policy workspaces_update on public.workspaces
  for update to authenticated
  using (public.is_platform_owner() or public.workspace_role(id) = 'admin')
  with check (public.is_platform_owner() or public.workspace_role(id) = 'admin');

drop policy if exists members_select on public.workspace_members;
create policy members_select on public.workspace_members
  for select to authenticated
  using (public.is_platform_owner() or public.workspace_role(workspace_id) is not null);

drop policy if exists members_write on public.workspace_members;
create policy members_write on public.workspace_members
  for all to authenticated
  using (public.is_platform_owner() or public.workspace_role(workspace_id) = 'admin')
  with check (public.is_platform_owner() or public.workspace_role(workspace_id) = 'admin');

drop policy if exists modules_select on public.workspace_modules;
create policy modules_select on public.workspace_modules
  for select to authenticated
  using (public.is_platform_owner() or public.workspace_role(workspace_id) is not null);

drop policy if exists modules_write on public.workspace_modules;
create policy modules_write on public.workspace_modules
  for all to authenticated
  using (public.is_platform_owner() or public.workspace_role(workspace_id) = 'admin')
  with check (public.is_platform_owner() or public.workspace_role(workspace_id) = 'admin');

drop policy if exists categories_select on public.app_categories;
create policy categories_select on public.app_categories
  for select to authenticated
  using (public.is_platform_owner() or public.workspace_role(workspace_id) is not null);

drop policy if exists categories_write on public.app_categories;
create policy categories_write on public.app_categories
  for all to authenticated
  using (public.is_platform_owner() or public.workspace_role(workspace_id) = 'admin')
  with check (public.is_platform_owner() or public.workspace_role(workspace_id) = 'admin');

drop policy if exists pins_own on public.app_pins;
create policy pins_own on public.app_pins
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists invites_select on public.workspace_invites;
create policy invites_select on public.workspace_invites
  for select to authenticated
  using (
    public.is_platform_owner()
    or public.workspace_role(workspace_id) = 'admin'
    or lower(email) = lower(coalesce((select email from public.profiles where id = auth.uid()), ''))
  );

drop policy if exists invites_write on public.workspace_invites;
create policy invites_write on public.workspace_invites
  for all to authenticated
  using (public.is_platform_owner() or public.workspace_role(workspace_id) = 'admin')
  with check (public.is_platform_owner() or public.workspace_role(workspace_id) = 'admin');

drop policy if exists clients_access on public."Clients";
create policy clients_access on public."Clients"
  for all to authenticated
  using (
    public.is_platform_owner()
    or public.workspace_role(workspace_id) is not null
  )
  with check (
    public.is_platform_owner()
    or public.workspace_role(workspace_id) is not null
  );

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'user_tokens' and column_name = 'user_id'
  ) then
    execute 'drop policy if exists user_tokens_own on public.user_tokens';
    execute $policy$
      create policy user_tokens_own on public.user_tokens
      for all to authenticated
      using (user_id = auth.uid() or public.is_platform_owner())
      with check (user_id = auth.uid() or public.is_platform_owner())
    $policy$;
  end if;
end $$;
