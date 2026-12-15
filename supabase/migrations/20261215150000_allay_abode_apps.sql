-- Fill the Allay Abode homepage when it has no apps yet.
-- The first workspace migration created the business but did not copy the app list.
-- Safe to run more than once: it does nothing if that workspace already has apps.
-- Does not delete users, clients, or apps that are already there.

insert into public.app_categories (id, workspace_id, name, description, sort_order)
select c.id, w.id, c.name, c.description, c.sort_order
from public.workspaces w
cross join (values
  ('a1000000-0000-4000-8000-000000000004'::uuid, 'In this workspace', 'Scheduling, clients, routes, and account tools.', 0),
  ('a1000000-0000-4000-8000-000000000001'::uuid, 'Email', 'Read and send company mail.', 1),
  ('a1000000-0000-4000-8000-000000000002'::uuid, 'Calendar', 'See the day and book time.', 2),
  ('a1000000-0000-4000-8000-000000000003'::uuid, 'Chat', 'Talk with the team.', 3),
  ('a1000000-0000-4000-8000-000000000005'::uuid, 'CRM', 'Customers, leads, and follow-ups.', 4),
  ('a1000000-0000-4000-8000-000000000006'::uuid, 'Accounting', 'Invoices, bills, and the books.', 5),
  ('a1000000-0000-4000-8000-000000000007'::uuid, 'File storage', 'Shared documents and photos.', 6),
  ('a1000000-0000-4000-8000-000000000008'::uuid, 'Project tools', 'Tasks and work in progress.', 7),
  ('a1000000-0000-4000-8000-000000000009'::uuid, 'HR', 'People, pay, and time off.', 8)
) as c(id, name, description, sort_order)
where w.slug = 'allay-abode'
  and not exists (select 1 from public.workspace_apps existing where existing.workspace_id = w.id)
on conflict (id) do nothing;

insert into public.workspace_apps (id, workspace_id, category_id, name, description, href, icon, kind, sort_order)
select a.id, w.id, a.category_id, a.name, a.description, a.href, a.icon, 'link', a.sort_order
from public.workspaces w
cross join (values
  ('b1000000-0000-4000-8000-000000000001'::uuid, 'a1000000-0000-4000-8000-000000000004'::uuid, 'Schedule appointment', 'Book a visit and check the day.', '/book', 'calendar', 0),
  ('b1000000-0000-4000-8000-000000000002'::uuid, 'a1000000-0000-4000-8000-000000000004'::uuid, 'Clients', 'Look up people you work with.', '/clients', 'users', 1),
  ('b1000000-0000-4000-8000-000000000008'::uuid, 'a1000000-0000-4000-8000-000000000004'::uuid, 'Import spreadsheet', 'Bring in a client list from a file.', '/clients/import', 'table', 2),
  ('b1000000-0000-4000-8000-000000000009'::uuid, 'a1000000-0000-4000-8000-000000000004'::uuid, 'Routes', 'Plan the order of visits.', '/routes', 'map', 3),
  ('b1000000-0000-4000-8000-000000000010'::uuid, 'a1000000-0000-4000-8000-000000000004'::uuid, 'Notifications', 'Updates and requests.', '/notifications', 'bell', 4),
  ('b1000000-0000-4000-8000-000000000011'::uuid, 'a1000000-0000-4000-8000-000000000004'::uuid, 'Settings', 'Account, sign-in, and connected apps.', '/settings', 'settings', 5),
  ('b1000000-0000-4000-8000-000000000003'::uuid, 'a1000000-0000-4000-8000-000000000001'::uuid, 'Outlook', 'Company email in Microsoft 365.', 'https://outlook.office.com/mail/', 'mail', 0),
  ('b1000000-0000-4000-8000-000000000004'::uuid, 'a1000000-0000-4000-8000-000000000001'::uuid, 'Gmail', 'Google email.', 'https://mail.google.com/', 'mail', 1),
  ('b1000000-0000-4000-8000-000000000012'::uuid, 'a1000000-0000-4000-8000-000000000002'::uuid, 'Outlook Calendar', 'Microsoft 365 calendar.', 'https://outlook.office.com/calendar/', 'calendar', 0),
  ('b1000000-0000-4000-8000-000000000005'::uuid, 'a1000000-0000-4000-8000-000000000002'::uuid, 'Google Calendar', 'Shared Google calendar.', 'https://calendar.google.com/', 'calendar', 1),
  ('b1000000-0000-4000-8000-000000000006'::uuid, 'a1000000-0000-4000-8000-000000000003'::uuid, 'Microsoft Teams', 'Chat and meetings.', 'https://teams.microsoft.com/', 'chat', 0),
  ('b1000000-0000-4000-8000-000000000013'::uuid, 'a1000000-0000-4000-8000-000000000003'::uuid, 'Slack', 'Team channels and direct messages.', 'https://slack.com/signin', 'chat', 1),
  ('b1000000-0000-4000-8000-000000000014'::uuid, 'a1000000-0000-4000-8000-000000000005'::uuid, 'HubSpot', 'Contacts, deals, and follow-ups.', 'https://app.hubspot.com/', 'building', 0),
  ('b1000000-0000-4000-8000-000000000015'::uuid, 'a1000000-0000-4000-8000-000000000005'::uuid, 'Salesforce', 'Customer records and pipeline.', 'https://login.salesforce.com/', 'building', 1),
  ('b1000000-0000-4000-8000-000000000016'::uuid, 'a1000000-0000-4000-8000-000000000006'::uuid, 'QuickBooks', 'Invoices, expenses, and reports.', 'https://qbo.intuit.com/', 'calculator', 0),
  ('b1000000-0000-4000-8000-000000000017'::uuid, 'a1000000-0000-4000-8000-000000000007'::uuid, 'OneDrive', 'Microsoft files for the business.', 'https://www.microsoft365.com/onedrive', 'folder', 0),
  ('b1000000-0000-4000-8000-000000000018'::uuid, 'a1000000-0000-4000-8000-000000000007'::uuid, 'Google Drive', 'Shared Google files.', 'https://drive.google.com/', 'folder', 1),
  ('b1000000-0000-4000-8000-000000000019'::uuid, 'a1000000-0000-4000-8000-000000000008'::uuid, 'Trello', 'Boards for jobs in progress.', 'https://trello.com/', 'kanban', 0),
  ('b1000000-0000-4000-8000-000000000020'::uuid, 'a1000000-0000-4000-8000-000000000008'::uuid, 'Asana', 'Tasks and project timelines.', 'https://app.asana.com/', 'kanban', 1),
  ('b1000000-0000-4000-8000-000000000021'::uuid, 'a1000000-0000-4000-8000-000000000009'::uuid, 'Gusto', 'Payroll, benefits, and time off.', 'https://app.gusto.com/', 'badge', 0)
) as a(id, category_id, name, description, href, icon, sort_order)
where w.slug = 'allay-abode'
  and not exists (select 1 from public.workspace_apps existing where existing.workspace_id = w.id);

update public.workspace_apps
set href = '/clients/import'
where name = 'Import spreadsheet' and href = '/clients';

update public.workspace_apps
set href = '/clients'
where name = 'Clients' and href = '/clients/list';
