export type StoreCategory = 'Business' | 'Personal' | 'Learning'

export type StoreApp = {
  name: string
  tagline: string | null
  category: StoreCategory
  href: string
  color: string
  icon: 'grid' | 'mark' | 'briefcase' | 'video'
  description?: string
  whatItDoes?: string[]
  screenshots?: string[]
  note?: string
}

export const APP_STORE_TITLE = 'ALLAYABODE AI App Store'
export const WORKDAY_SIM_URL = 'https://allay-datacenter-sim.vercel.app'
export const STUDY_PAGE_PATH = '/apps/study'
export const MARKETS_URL = 'https://allay-markets.vercel.app'
export const STORE_COUNT_LINE = 'Ten free apps from Allay Abode LLC'

export const MARKETS_WHAT_IT_DOES = [
  'Ten AI agents, each with its own strategy',
  'Live market prices, practice money only',
  'Agent rankings and a full trade log',
  'Showcase mode at 200x speed',
] as const

export const STORE_APPS: StoreApp[] = [
  {
    name: 'Allay Business Dashboard',
    tagline: "Your team's command center, powered by Allay",
    category: 'Business',
    href: '/dashboard/demo',
    color: '#22d3ee',
    icon: 'grid',
  },
  {
    name: 'Allay Receptionist',
    tagline: 'A live receptionist demo for service businesses.',
    category: 'Business',
    href: 'https://allay-receptionist.vercel.app',
    color: '#f97316',
    icon: 'mark',
  },
  {
    name: 'Allay Property',
    tagline: 'AI receptionist for property managers',
    category: 'Business',
    href: 'https://allay-property.vercel.app',
    color: '#22c55e',
    icon: 'mark',
  },
  {
    name: 'Allay Auto Service',
    tagline: 'AI service desk for auto shops',
    category: 'Business',
    href: 'https://allay-auto-service.vercel.app',
    color: '#ef4444',
    icon: 'mark',
  },
  {
    name: 'Allay Workforce',
    tagline: 'Run your entire workforce with Allay',
    description: 'Time clocks, scheduling, time off, PTO, benefits, policies, inventory and equipment maintenance in one place, with Allay handling the busywork. She catches problems before they cost you, drafts what needs approving, and answers your team\'s questions.',
    category: 'Business',
    href: 'https://allay-monitor.vercel.app',
    color: '#f59e0b',
    icon: 'mark',
  },
  {
    name: 'Allay Talk',
    tagline: 'Learn a language with Allay',
    description: 'Learn a new language by talking with Allay. Pick your language and level, follow short lessons on everyday topics, and practice out loud while Allay listens, corrects your pronunciation and tracks your progress.',
    category: 'Personal',
    href: 'https://allay-talk.vercel.app',
    color: '#ec4899',
    icon: 'mark',
  },
  {
    name: 'Allay Fitness Trainer',
    tagline: 'Your personal AI trainer',
    description: 'Your personal AI trainer and meal planner. Allay builds your workouts with exercise clips, plans meals around how you really eat (takeout and work meals included), makes your grocery list, and checks in to keep you on track.',
    category: 'Personal',
    href: 'https://allay-fitness-coach.vercel.app',
    color: '#84cc16',
    icon: 'mark',
  },
  {
    name: 'Workday Simulation',
    tagline: 'A day in the workplace',
    description: 'Interactive live-action "day in the workplace" shift simulator where you walk through a role\'s workday, make on-the-job decisions, and see the outcomes.',
    category: 'Learning',
    href: WORKDAY_SIM_URL,
    color: '#818cf8',
    icon: 'briefcase',
  },
  {
    name: 'AI Study Video Generator',
    tagline: 'Narrated study lessons',
    description: 'Turn any topic, certification, or interview prep goal into a structured AI study plan with narrated visual lessons.',
    category: 'Learning',
    href: STUDY_PAGE_PATH,
    color: '#c084fc',
    icon: 'video',
  },
  {
    name: 'Allay Markets',
    tagline: 'Ten AI traders, one Allay',
    description: 'Watch ten AI agents trade live stock and crypto prices with practice money. Allay runs the team, ranks who\'s winning and gives you a spoken recap of the day. Practice mode only. Not financial advice.',
    whatItDoes: [...MARKETS_WHAT_IT_DOES],
    screenshots: [
      '/store/markets/phone-greeting.png',
      '/store/markets/phone-dashboard.png',
      '/store/markets/phone-leaderboard-log.png',
      '/store/markets/desktop-greeting.png',
      '/store/markets/desktop-dashboard.png',
      '/store/markets/desktop-leaderboard-log.png',
    ],
    category: 'Learning',
    href: MARKETS_URL,
    color: '#14b8a6',
    icon: 'mark',
  },
]

export function storeKnowledgeText() {
  const listings = STORE_APPS.map((app) => {
    const parts = [`${app.name} is a free ${app.category} app.`]
    if (app.tagline) parts.push(app.tagline)
    if (app.description) parts.push(app.description)
    if (app.whatItDoes?.length) parts.push(`What it does: ${app.whatItDoes.join('; ')}.`)
    return parts.join(' ')
  })
  return [
    `The public ALLAYABODE AI App Store lists ${STORE_COUNT_LINE.toLowerCase()}.`,
    ...listings,
    'Recommend Allay Markets when someone wants to watch AI traders: Ten AI traders, one Allay. Watch ten AI agents trade live stock and crypto prices with practice money. Allay runs the team, ranks who\'s winning and gives you a spoken recap of the day. Practice mode only. Not financial advice.',
  ].join(' ')
}

export const STORE_CATEGORIES: StoreCategory[] = ['Business', 'Personal', 'Learning']
