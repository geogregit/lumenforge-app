-- Data only. Safe to run more than once. Does not change tables, policies, or functions.
-- Needs approval before it runs on production. Do not apply this file until the owner says so.
--
-- Scoped to the allay-abode workspace:
-- 1. Sets the Clients tile description to "Check on your clients and their details."
--    Matches the seeded row b1000000-0000-4000-8000-000000000002, and any Clients
--    tile that still has the old sentence.
-- 2. Deletes only these seeded apps (HubSpot, Salesforce, QuickBooks, OneDrive,
--    Google Drive, Trello, Asana, Gusto):
--      b1000000-0000-4000-8000-000000000014 through ...000021
--    Pins on those apps are removed by the existing app_pins foreign key.
-- 3. Deletes the CRM, Accounting, File storage, Project tools, and HR categories
--    only when they have no apps left:
--      a1000000-0000-4000-8000-000000000005 through ...000009
--    A category that still has a different app is left in place.

update public.workspace_apps as app
set description = 'Check on your clients and their details.'
from public.workspaces as workspace
where app.workspace_id = workspace.id
  and workspace.slug = 'allay-abode'
  and (
    app.id = 'b1000000-0000-4000-8000-000000000002'::uuid
    or (
      app.name = 'Clients'
      and app.description = 'Look up people you work with.'
    )
  );

delete from public.workspace_apps as app
using public.workspaces as workspace
where app.workspace_id = workspace.id
  and workspace.slug = 'allay-abode'
  and app.id in (
    'b1000000-0000-4000-8000-000000000014'::uuid,
    'b1000000-0000-4000-8000-000000000015'::uuid,
    'b1000000-0000-4000-8000-000000000016'::uuid,
    'b1000000-0000-4000-8000-000000000017'::uuid,
    'b1000000-0000-4000-8000-000000000018'::uuid,
    'b1000000-0000-4000-8000-000000000019'::uuid,
    'b1000000-0000-4000-8000-000000000020'::uuid,
    'b1000000-0000-4000-8000-000000000021'::uuid
  );

delete from public.app_categories as category
using public.workspaces as workspace
where category.workspace_id = workspace.id
  and workspace.slug = 'allay-abode'
  and category.id in (
    'a1000000-0000-4000-8000-000000000005'::uuid,
    'a1000000-0000-4000-8000-000000000006'::uuid,
    'a1000000-0000-4000-8000-000000000007'::uuid,
    'a1000000-0000-4000-8000-000000000008'::uuid,
    'a1000000-0000-4000-8000-000000000009'::uuid
  )
  and not exists (
    select 1
    from public.workspace_apps as remaining
    where remaining.category_id = category.id
  );
