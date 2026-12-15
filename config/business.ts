/**
 * Customize ALLAYABODE for a business by editing this file only.
 *
 * - Links that start with http open in a new browser tab.
 * - Links that start with / stay inside this app.
 * - logo.onDark is the mark on dark backgrounds (the sidebar). logo.onLight is the mark on light backgrounds (sign-in).
 * - Leave a logo path empty to show the business name as a text wordmark.
 * - If a logo image fails to load, the wordmark is shown instead.
 * - icon is one of: mail, calendar, chat, users, folder, calculator, kanban,
 *   badge, building, bell, settings, map, table, home.
 * - Do not put passwords or API keys in this file. Those belong in .env.local.
 */

export type BusinessApp = {
  name: string
  description: string
  href: string
  category: string
  icon: string
  /** Optional image URL or site path, such as "/logo.png". */
  logo?: string
}

export type BusinessCategory = {
  id: string
  name: string
  description: string
}

export const business = {
  name: 'ALLAYABODE',
  shortName: 'AA',
  legalName: 'Allay Abode LLC',
  tagline: 'The work apps your team uses, in one place.',
  logo: {
    onDark: '/logo-on-dark.png',
    onLight: '/logo-on-light.png',
    alt: 'ALLAYABODE',
  },
  colors: {
    brand: '#1F4B3A',
    brandForeground: '#F8F5F0',
    accent: '#C4A574',
    canvas: '#F4F1EB',
    ink: '#1C1917',
  },
  categories: [
    {
      id: 'workspace',
      name: 'In this workspace',
      description: 'Scheduling, clients, routes, and account tools that live in this app.',
    },
    {
      id: 'email',
      name: 'Email',
      description: 'Read and send company mail.',
    },
    {
      id: 'calendar',
      name: 'Calendar',
      description: 'See the day and book time.',
    },
    {
      id: 'chat',
      name: 'Chat',
      description: 'Talk with the team.',
    },
    {
      id: 'crm',
      name: 'CRM',
      description: 'Customers, leads, and follow-ups.',
    },
    {
      id: 'accounting',
      name: 'Accounting',
      description: 'Invoices, bills, and the books.',
    },
    {
      id: 'files',
      name: 'File storage',
      description: 'Shared documents and photos.',
    },
    {
      id: 'projects',
      name: 'Project tools',
      description: 'Tasks and work in progress.',
    },
    {
      id: 'hr',
      name: 'HR',
      description: 'People, pay, and time off.',
    },
  ] satisfies BusinessCategory[],
  apps: [
    {
      name: 'Schedule appointment',
      description: 'Book a visit and check the day.',
      href: '/book',
      category: 'workspace',
      icon: 'calendar',
    },
    {
      name: 'Clients',
      description: 'Look up people you work with.',
      href: '/clients',
      category: 'workspace',
      icon: 'users',
    },
    {
      name: 'Import spreadsheet',
      description: 'Bring in a client list from a file.',
      href: '/clients/import',
      category: 'workspace',
      icon: 'table',
    },
    {
      name: 'Routes',
      description: 'Plan the order of visits.',
      href: '/routes',
      category: 'workspace',
      icon: 'map',
    },
    {
      name: 'Notifications',
      description: 'Updates and requests.',
      href: '/notifications',
      category: 'workspace',
      icon: 'bell',
    },
    {
      name: 'Settings',
      description: 'Account, sign-in, and connected apps.',
      href: '/settings',
      category: 'workspace',
      icon: 'settings',
    },
    {
      name: 'Outlook',
      description: 'Company email in Microsoft 365.',
      href: 'https://outlook.office.com/mail/',
      category: 'email',
      icon: 'mail',
    },
    {
      name: 'Gmail',
      description: 'Google email.',
      href: 'https://mail.google.com/',
      category: 'email',
      icon: 'mail',
    },
    {
      name: 'Outlook Calendar',
      description: 'Microsoft 365 calendar.',
      href: 'https://outlook.office.com/calendar/',
      category: 'calendar',
      icon: 'calendar',
    },
    {
      name: 'Google Calendar',
      description: 'Shared Google calendar.',
      href: 'https://calendar.google.com/',
      category: 'calendar',
      icon: 'calendar',
    },
    {
      name: 'Microsoft Teams',
      description: 'Chat and meetings.',
      href: 'https://teams.microsoft.com/',
      category: 'chat',
      icon: 'chat',
    },
    {
      name: 'Slack',
      description: 'Team channels and direct messages.',
      href: 'https://slack.com/signin',
      category: 'chat',
      icon: 'chat',
    },
    {
      name: 'HubSpot',
      description: 'Contacts, deals, and follow-ups.',
      href: 'https://app.hubspot.com/',
      category: 'crm',
      icon: 'building',
    },
    {
      name: 'Salesforce',
      description: 'Customer records and pipeline.',
      href: 'https://login.salesforce.com/',
      category: 'crm',
      icon: 'building',
    },
    {
      name: 'QuickBooks',
      description: 'Invoices, expenses, and reports.',
      href: 'https://qbo.intuit.com/',
      category: 'accounting',
      icon: 'calculator',
    },
    {
      name: 'OneDrive',
      description: 'Microsoft files for the business.',
      href: 'https://www.microsoft365.com/onedrive',
      category: 'files',
      icon: 'folder',
    },
    {
      name: 'Google Drive',
      description: 'Shared Google files.',
      href: 'https://drive.google.com/',
      category: 'files',
      icon: 'folder',
    },
    {
      name: 'Trello',
      description: 'Boards for jobs in progress.',
      href: 'https://trello.com/',
      category: 'projects',
      icon: 'kanban',
    },
    {
      name: 'Asana',
      description: 'Tasks and project timelines.',
      href: 'https://app.asana.com/',
      category: 'projects',
      icon: 'kanban',
    },
    {
      name: 'Gusto',
      description: 'Payroll, benefits, and time off.',
      href: 'https://app.gusto.com/',
      category: 'hr',
      icon: 'badge',
    },
  ] satisfies BusinessApp[],
}

export function isExternalLink(href: string) {
  return /^https?:\/\//i.test(href)
}
