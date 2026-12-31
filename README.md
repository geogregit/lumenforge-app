# ALLAYABODE

ALLAYABODE is a homepage for a business. After people sign in, they see the apps and automations that business uses. George Green can create a separate workspace for each business, invite its first admin, and turn tools on or off. One business cannot see another business’s apps, clients, or settings.

Scheduling, clients, spreadsheet import, routes, and notifications are optional tools. They stay on for the Allay Abode workspace.

## Run it locally

Install dependencies and start the local database. This does not touch the production Supabase project.

```bash
npm install
npx supabase start
```

`supabase start` prints a local API URL, an anon key, and a service role key. Copy them into `.env.local` (this file stays on your machine):

```bash
cp .env.example .env.local
```

```
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key from supabase start>
SUPABASE_SERVICE_ROLE_KEY=<service role key from supabase start>
```

The service role key must stay on the server. Do not put it in the browser or in `config/business.ts`.

Allay voice needs `OPENAI_API_KEY` on the server. The key is never sent to the browser. Without it, Allay still shows text help and `/api/health` reports `openaiVoice: false`.

Apply the database and the local demo data:

```bash
npx supabase db reset
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Local demo sign-ins (only after `db reset`, never use these in production):

| Who | Email | Password |
| --- | --- | --- |
| Platform owner | george@allayabode.test | allay-demo-owner |
| Business admin | admin@allayabode.test | allay-demo-admin |
| Member | member@allayabode.test | allay-demo-member |

To check a production build: `npm run build` then `npm start`.

## How George sets up a business

1. Sign in as the platform owner.
2. Open **Settings**, then **Platform tools**. The sidebar does not list this page.
3. Enter the business name and the email of its first admin, then add the workspace.
4. Copy the invite link and send it to that person. They sign in with that same email and accept the invite.
5. Open the business, then use **Edit apps** at `/apps/edit` and **Branding** to tailor it, or turn Scheduling, Clients, Import, Routes, and Notifications on or off from Platform tools. The public App Store is `/apps`.
6. An action tile runs an automation address stored only on the server. Admins paste that address when they create the tile. People using the tile see success or failure, not the address.

## Going live on Supabase and Vercel

The production project is separate. Do not run `supabase/seed.sql` there. The migration does not delete existing accounts or client rows.

1. Unpause the Supabase project if it is paused. A paused project is why sign-up can fail before any code runs.
2. In the Supabase SQL editor, run `supabase/migrations/20261215120000_workspaces.sql` once. It adds workspaces and locks each table so a business only sees its own rows. Existing logins stay. Existing client rows are attached to the Allay Abode workspace.
3. Make George the platform owner. In the SQL editor:

```sql
update public.profiles
set is_platform_owner = true
where lower(email) = 'green.george@live.com';
```

If that updates no row, sign in once so the profile exists, then run it again. Then add that account as an admin of Allay Abode:

```sql
insert into public.workspace_members (workspace_id, user_id, role)
select w.id, p.id, 'admin'
from public.workspaces w
join public.profiles p on lower(p.email) = 'green.george@live.com'
where w.slug = 'allay-abode'
on conflict do nothing;
```

4. On Vercel, set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` from the Supabase API settings. The service role key is server-only.
5. Redeploy. Sign in, open Settings, then Platform tools, and add the next business from there.

`config/business.ts` is only the fallback name, colors, and logo when a workspace has not loaded. Day-to-day apps and branding are edited in the app, not in that file.
