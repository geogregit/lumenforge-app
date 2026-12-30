/**
 * Customize ALLAYABODE for a business by editing this file only.
 *
 * - Links that start with http open in a new browser tab.
 * - Links that start with / stay inside this app.
 * - logo.mark is George's white Allay mark. logo.onDark and logo.onLight use that same mark.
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
  siteUrl: 'https://www.allayabode.com',
  contactEmail: 'contact@allayabode.com',
  contactPhone: '+1 (833) 805-3665',
  contactPhoneTel: '+18338053665',
  tagline: 'The work apps your team uses, in one place.',
  logo: {
    mark: '/allay-logo-white-48.png',
    onDark: '/allay-logo-white.png',
    onLight: '/allay-logo-white.png',
    alt: 'ALLAYABODE',
  },
  colors: {
    brand: '#22d3ee',
    brandForeground: '#040811',
    accent: '#7dd3fc',
    canvas: '#040811',
    ink: '#e6f4ff',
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
      description: 'Check on your clients and their details.',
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
  ] satisfies BusinessApp[],
}

export function isExternalLink(href: string) {
  return /^https?:\/\//i.test(href)
}
