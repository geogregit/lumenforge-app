# ALLAYABODE

ALLAYABODE is a sign-in dashboard for a business. After people sign in, they get a page of quick links to the web apps they use for work: email, calendar, chat, CRM, accounting, files, projects, and HR. The same app still includes scheduling, clients, routes, notifications, and settings.

The copy shipped here is set up for Allay Abode LLC. Another business can rebrand it by editing one file.

## Run it

Install dependencies, then add secrets locally:

```bash
npm install
cp .env.example .env.local
```

Open `.env.local` and fill in the Supabase URL and anon key. The other values are only needed for Microsoft sign-in and drive-time estimates. Do not commit `.env.local`.

Start the app:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Sign in, and the home page is the app dashboard.

To check a production build:

```bash
npm run build
npm start
```

## Customize it for another business

Edit `config/business.ts` only. You do not need to change the page components.

- `name`, `shortName`, `legalName`, and `tagline` are the words people see.
- `colors` set the sidebar, buttons, and page background.
- `logo.onDark` is used on dark backgrounds, such as the sidebar. `logo.onLight` is used on light backgrounds, such as the sign-in page. Leave a path empty to show the business name as text. If an image is missing, the name is shown instead.
- `categories` are the groups on the dashboard.
- `apps` are the tiles. A link that starts with `http` opens in a new tab. A link that starts with `/` stays inside this app (scheduling, clients, and the other built-in pages).
- `icon` picks a simple built-in symbol. The names are listed at the top of the file. `logo` on an app is an optional image; if it fails, the icon is shown.

Do not put passwords or API keys in `config/business.ts`.

## What stays in the menu

The side menu still reaches Dashboard, Schedule Appointment, Clients, Import Spreadsheet, Routes, Notifications, and Settings. Sign-in and sign-out are unchanged.
