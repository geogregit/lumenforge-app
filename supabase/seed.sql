-- Local demo only. Do not run this file on the production Supabase project.
-- It creates three demo sign-ins and sample apps for the Allay Abode workspace.
-- Passwords are for the local demo, not for production:
--   george@allayabode.test / allay-demo-owner
--   admin@allayabode.test  / allay-demo-admin
--   member@allayabode.test / allay-demo-member

create extension if not exists pgcrypto;

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, email_change, email_change_token_new, recovery_token
)
values
  (
    '00000000-0000-0000-0000-000000000000',
    '11111111-1111-4111-8111-111111111111',
    'authenticated', 'authenticated', 'george@allayabode.test',
    crypt('allay-demo-owner', gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}',
    '{"full_name":"George Green"}', now(), now(), '', '', '', ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '22222222-2222-4222-8222-222222222222',
    'authenticated', 'authenticated', 'admin@allayabode.test',
    crypt('allay-demo-admin', gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}',
    '{"full_name":"Avery Admin"}', now(), now(), '', '', '', ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '33333333-3333-4333-8333-333333333333',
    'authenticated', 'authenticated', 'member@allayabode.test',
    crypt('allay-demo-member', gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}',
    '{"full_name":"Morgan Member"}', now(), now(), '', '', '', ''
  )
on conflict (id) do nothing;

insert into auth.identities (
  id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at
)
values
  (
    '11111111-1111-4111-8111-111111111111',
    '11111111-1111-4111-8111-111111111111',
    '{"sub":"11111111-1111-4111-8111-111111111111","email":"george@allayabode.test","email_verified":true}',
    'email', '11111111-1111-4111-8111-111111111111', now(), now(), now()
  ),
  (
    '22222222-2222-4222-8222-222222222222',
    '22222222-2222-4222-8222-222222222222',
    '{"sub":"22222222-2222-4222-8222-222222222222","email":"admin@allayabode.test","email_verified":true}',
    'email', '22222222-2222-4222-8222-222222222222', now(), now(), now()
  ),
  (
    '33333333-3333-4333-8333-333333333333',
    '33333333-3333-4333-8333-333333333333',
    '{"sub":"33333333-3333-4333-8333-333333333333","email":"member@allayabode.test","email_verified":true}',
    'email', '33333333-3333-4333-8333-333333333333', now(), now(), now()
  )
on conflict do nothing;

update public.profiles
set is_platform_owner = true, full_name = 'George Green', email = 'george@allayabode.test'
where id = '11111111-1111-4111-8111-111111111111';

insert into public.workspace_members (workspace_id, user_id, role)
select w.id, u.user_id, u.role
from public.workspaces w
cross join (values
  ('11111111-1111-4111-8111-111111111111'::uuid, 'admin'),
  ('22222222-2222-4222-8222-222222222222'::uuid, 'admin'),
  ('33333333-3333-4333-8333-333333333333'::uuid, 'member')
) as u(user_id, role)
where w.slug = 'allay-abode'
on conflict do nothing;

insert into public.app_categories (id, workspace_id, name, description, sort_order)
select c.id, w.id, c.name, c.description, c.sort_order
from public.workspaces w
cross join (values
  ('a1000000-0000-4000-8000-000000000001'::uuid, 'Email', 'Read and send company mail.', 1),
  ('a1000000-0000-4000-8000-000000000002'::uuid, 'Calendar', 'See the day and book time.', 2),
  ('a1000000-0000-4000-8000-000000000003'::uuid, 'Chat', 'Talk with the team.', 3),
  ('a1000000-0000-4000-8000-000000000004'::uuid, 'In this workspace', 'Tools turned on for this business.', 0)
) as c(id, name, description, sort_order)
where w.slug = 'allay-abode'
  and not exists (select 1 from public.app_categories existing where existing.workspace_id = w.id);

insert into public.workspace_apps (
  id, workspace_id, category_id, name, description, href, icon, kind, webhook_url, sort_order
)
select a.id, w.id, a.category_id, a.name, a.description, a.href, a.icon, a.kind, a.webhook_url, a.sort_order
from public.workspaces w
cross join (values
  ('b1000000-0000-4000-8000-000000000001'::uuid, 'a1000000-0000-4000-8000-000000000004'::uuid, 'Schedule appointment', 'Book a visit and check the day.', '/book', 'calendar', 'link', null, 0),
  ('b1000000-0000-4000-8000-000000000002'::uuid, 'a1000000-0000-4000-8000-000000000004'::uuid, 'Clients', 'Check on your clients and their details.', '/clients', 'users', 'link', null, 1),
  ('b1000000-0000-4000-8000-000000000003'::uuid, 'a1000000-0000-4000-8000-000000000001'::uuid, 'Outlook', 'Company email in Microsoft 365.', 'https://outlook.office.com/mail/', 'mail', 'link', null, 0),
  ('b1000000-0000-4000-8000-000000000004'::uuid, 'a1000000-0000-4000-8000-000000000001'::uuid, 'Gmail', 'Google email.', 'https://mail.google.com/', 'mail', 'link', null, 1),
  ('b1000000-0000-4000-8000-000000000005'::uuid, 'a1000000-0000-4000-8000-000000000002'::uuid, 'Google Calendar', 'Shared Google calendar.', 'https://calendar.google.com/', 'calendar', 'link', null, 0),
  ('b1000000-0000-4000-8000-000000000006'::uuid, 'a1000000-0000-4000-8000-000000000003'::uuid, 'Microsoft Teams', 'Chat and meetings.', 'https://teams.microsoft.com/', 'chat', 'link', null, 0),
  ('b1000000-0000-4000-8000-000000000007'::uuid, 'a1000000-0000-4000-8000-000000000003'::uuid, 'Send a test notice', 'Runs a workspace automation and shows whether it succeeded.', '', 'bell', 'action', 'http://127.0.0.1:3000/api/webhook-test', 1)
) as a(id, category_id, name, description, href, icon, kind, webhook_url, sort_order)
where w.slug = 'allay-abode'
  and not exists (select 1 from public.workspace_apps existing where existing.workspace_id = w.id);
