export type SuggestedApp = {
  name: string
  description: string
  href: string
  icon: string
}

export type SuggestedCategory = {
  name: string
  description: string
  apps: SuggestedApp[]
}

/**
 * Apps a business can add later. Time keeping and the former default groups
 * (CRM, accounting, files, projects, HR) are suggestions, not dashboard tiles.
 * Login addresses were checked against each vendor's sign-in page.
 */
export const suggestedApps: SuggestedCategory[] = [
  {
    name: 'Email',
    description: 'Read and send company mail.',
    apps: [
      { name: 'Outlook', description: 'Company email in Microsoft 365.', href: 'https://outlook.office.com/mail/', icon: 'mail' },
      { name: 'Gmail', description: 'Google email.', href: 'https://mail.google.com/', icon: 'mail' },
    ],
  },
  {
    name: 'Calendar',
    description: 'See the day and book time.',
    apps: [
      { name: 'Outlook Calendar', description: 'Microsoft 365 calendar.', href: 'https://outlook.office.com/calendar/', icon: 'calendar' },
      { name: 'Google Calendar', description: 'Shared Google calendar.', href: 'https://calendar.google.com/', icon: 'calendar' },
    ],
  },
  {
    name: 'Chat',
    description: 'Talk with the team.',
    apps: [
      { name: 'Microsoft Teams', description: 'Chat and meetings.', href: 'https://teams.microsoft.com/', icon: 'chat' },
      { name: 'Slack', description: 'Team channels and direct messages.', href: 'https://slack.com/signin', icon: 'chat' },
      { name: 'Zoom', description: 'Video meetings.', href: 'https://zoom.us/signin', icon: 'chat' },
    ],
  },
  {
    name: 'Time keeping',
    description: 'Clock in, schedules, and payroll time.',
    apps: [
      { name: 'ADP Workforce Now', description: 'ADP time, pay, and HR.', href: 'https://workforcenow.adp.com/', icon: 'badge' },
      { name: 'ADP RUN', description: 'ADP payroll for smaller teams.', href: 'https://runpayroll.adp.com/', icon: 'badge' },
      { name: 'Workday', description: 'Time and attendance. Each company has its own sign-in.', href: 'https://www.workday.com/en-us/signin.html', icon: 'badge' },
      { name: 'Paychex Flex', description: 'Paychex time and payroll.', href: 'https://login.flex.paychex.com/login_static/index.html', icon: 'badge' },
      { name: 'Paycom', description: 'Paycom time and employee self-service.', href: 'https://www.paycomonline.net/v4/ee/web.php/app/login', icon: 'badge' },
      { name: 'UKG', description: 'UKG timekeeping. Sign-in asks for a company code.', href: 'https://welcome.ukg.net/ui/', icon: 'badge' },
      { name: 'QuickBooks Time', description: 'Clock in and review timesheets.', href: 'https://tsheets.intuit.com/', icon: 'calculator' },
      { name: 'Homebase', description: 'Schedules and time clocks.', href: 'https://app.joinhomebase.com/accounts/sign-in', icon: 'calendar' },
      { name: 'Clockify', description: 'Track time on projects.', href: 'https://app.clockify.me/login', icon: 'calculator' },
      { name: 'Gusto', description: 'Payroll, benefits, and time off.', href: 'https://app.gusto.com/', icon: 'badge' },
    ],
  },
  {
    name: 'CRM',
    description: 'Customers, leads, and follow-ups.',
    apps: [
      { name: 'HubSpot', description: 'Contacts, deals, and follow-ups.', href: 'https://app.hubspot.com/', icon: 'building' },
      { name: 'Salesforce', description: 'Customer records and pipeline.', href: 'https://login.salesforce.com/', icon: 'building' },
    ],
  },
  {
    name: 'Accounting',
    description: 'Invoices, bills, and the books.',
    apps: [
      { name: 'QuickBooks', description: 'Invoices, expenses, and reports.', href: 'https://qbo.intuit.com/', icon: 'calculator' },
    ],
  },
  {
    name: 'File storage',
    description: 'Shared documents and photos.',
    apps: [
      { name: 'OneDrive', description: 'Microsoft files for the business.', href: 'https://www.microsoft365.com/onedrive', icon: 'folder' },
      { name: 'Google Drive', description: 'Shared Google files.', href: 'https://drive.google.com/', icon: 'folder' },
    ],
  },
  {
    name: 'Project tools',
    description: 'Tasks and work in progress.',
    apps: [
      { name: 'Trello', description: 'Boards for jobs in progress.', href: 'https://trello.com/login', icon: 'kanban' },
      { name: 'Asana', description: 'Tasks and project timelines.', href: 'https://app.asana.com/', icon: 'kanban' },
    ],
  },
  {
    name: 'HR',
    description: 'People, pay, and time off.',
    apps: [
      { name: 'Gusto', description: 'Payroll, benefits, and time off.', href: 'https://app.gusto.com/', icon: 'badge' },
    ],
  },
]
