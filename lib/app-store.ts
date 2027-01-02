export type StoreCategory = 'Business' | 'Training and Simulations' | 'Health' | 'Learning' | 'Money'

export type StoreTopic = 'Business' | 'Training & Sims' | 'Health & Style' | 'Learning' | 'Money'

export type StoreTab = 'Home' | StoreTopic

export type StoreIconName =
  | 'grid'
  | 'mark'
  | 'briefcase'
  | 'video'
  | 'phone'
  | 'building'
  | 'wrench'
  | 'people'
  | 'chat'
  | 'heart'
  | 'chart'

export type StoreApp = {
  slug: string
  name: string
  tagline: string | null
  category: StoreCategory
  topic: StoreTopic
  href: string
  color: string
  icon: StoreIconName
  description?: string
  whatItDoes?: string[]
  note?: string
  featured?: boolean
  screenshots: string[]
  clip: string
  previewPoster: string
  previewClip?: string
}

export const APP_STORE_TITLE = 'ALLAYABODE AI App Store'
export const WORKDAY_SIM_URL = 'https://allay-datacenter-sim.vercel.app'
export const STUDY_PAGE_PATH = '/apps/study'
export const MARKETS_URL = 'https://allay-markets.vercel.app'
export const STORE_APPEARANCE_PATH = '/apps/appearance'
export const STORE_THEME_KEY = 'allayabode-store-theme'
export const STORE_FAVORITES_KEY = 'allayabode-store-favorites'
export const STORE_RECENT_KEY = 'allayabode-store-recent'
export const STORE_COUNT_LINE = 'Ten free apps from Allay Abode LLC'

export const MARKETS_WHAT_IT_DOES = [
  'Ten AI agents, each with its own strategy',
  'Live market prices, practice money only',
  'Agent rankings and a full trade log',
  'Showcase mode at 200x speed',
] as const

export const STORE_APPS: StoreApp[] = [
  {
    slug: 'business-dashboard',
    name: 'Allay Business Dashboard',
    tagline: "Your team's command center, powered by Allay",
    category: 'Business',
    topic: 'Business',
    href: '/dashboard/demo',
    color: '#22d3ee',
    icon: 'grid',
    screenshots: ['/store/business-dashboard-1.png', '/store/business-dashboard-2.png'],
    clip: '/store/business-dashboard-1.png',
    previewPoster: '/store/business/business.jpg',
    previewClip: '/store/business/business.mp4',
  },
  {
    slug: 'receptionist',
    name: 'Allay Receptionist',
    tagline: 'A live receptionist demo for service businesses.',
    category: 'Business',
    topic: 'Business',
    href: 'https://allay-receptionist.vercel.app',
    color: '#f97316',
    icon: 'phone',
    screenshots: ['/store/receptionist-1.png', '/store/receptionist-2.png'],
    clip: '/store/receptionist-1.png',
    previewPoster: '/store/receptionist/receptionist.jpg',
    previewClip: '/store/receptionist/receptionist.mp4',
  },
  {
    slug: 'property',
    name: 'Allay Property',
    tagline: 'All residential needs, one easy tap',
    category: 'Business',
    topic: 'Business',
    href: 'https://allay-property.vercel.app',
    color: '#22c55e',
    icon: 'building',
    screenshots: ['/store/property-1.png', '/store/property-2.png'],
    clip: '/store/property-1.png',
    previewPoster: '/store/property/property.jpg',
    previewClip: '/store/property/property.mp4',
  },
  {
    slug: 'auto-service',
    name: 'Allay Auto Service',
    tagline: 'AI service desk for auto shops',
    category: 'Business',
    topic: 'Business',
    href: 'https://allay-auto-service.vercel.app',
    color: '#ef4444',
    icon: 'wrench',
    screenshots: ['/store/auto-service-1.png', '/store/auto-service-2.png'],
    clip: '/store/auto-service-1.png',
    previewPoster: '/store/auto-service/auto-service.jpg',
    previewClip: '/store/auto-service/auto-service.mp4',
  },
  {
    slug: 'workforce',
    name: 'Allay Workforce',
    tagline: 'Run your entire workforce with Allay',
    description: 'Time clocks, scheduling, time off, PTO, benefits, policies, inventory and equipment maintenance in one place, with Allay handling the busywork. She catches problems before they cost you, drafts what needs approving, and answers your team\'s questions.',
    whatItDoes: [
      'AI HR: time clock, schedules, time off, PTO, benefits and policies in one place',
      'AI Logistics: inventory tracking with drafted reorders',
      'AI Predictive Maintenance: warns before equipment breaks down',
    ],
    category: 'Business',
    topic: 'Business',
    href: 'https://allay-monitor.vercel.app',
    color: '#f59e0b',
    icon: 'people',
    featured: true,
    screenshots: ['/store/workforce-1.png', '/store/workforce-2.png'],
    clip: '/store/workforce-1.png',
    previewPoster: '/store/workforce/workforce.jpg',
    previewClip: '/store/workforce/workforce.mp4',
  },
  {
    slug: 'talk',
    name: 'Allay Talk',
    tagline: 'Learn a language with Allay',
    description: 'Learn a new language by talking with Allay. Pick your language and level, follow short lessons on everyday topics, and practice out loud while Allay listens, corrects your pronunciation and tracks your progress.',
    category: 'Learning',
    topic: 'Learning',
    href: 'https://allay-talk.vercel.app',
    color: '#ec4899',
    icon: 'chat',
    screenshots: ['/store/talk-1.png', '/store/talk-2.png'],
    clip: '/store/talk-1.png',
    previewPoster: '/store/talk/talk.jpg',
    previewClip: '/store/talk/talk.mp4',
  },
  {
    slug: 'fitness',
    name: 'Allay Fitness Trainer',
    tagline: 'Your personal AI trainer',
    description: 'Your personal AI trainer and meal planner. Allay builds your workouts with exercise clips, plans meals around how you really eat (takeout and work meals included), makes your grocery list, and checks in to keep you on track.',
    category: 'Health',
    topic: 'Health & Style',
    href: 'https://allay-fitness-coach.vercel.app',
    color: '#84cc16',
    icon: 'heart',
    screenshots: ['/store/fitness-1.png', '/store/fitness-2.png'],
    clip: '/store/fitness-1.png',
    previewPoster: '/store/fitness/fitness.jpg',
    previewClip: '/store/fitness/fitness.mp4',
  },
  {
    slug: 'workday',
    name: 'Workday Simulation',
    tagline: 'A day in the workplace',
    description: 'Interactive live-action "day in the workplace" shift simulator where you walk through a role\'s workday, make on-the-job decisions, and see the outcomes.',
    category: 'Training and Simulations',
    topic: 'Training & Sims',
    href: WORKDAY_SIM_URL,
    color: '#818cf8',
    icon: 'briefcase',
    screenshots: ['/store/workday-1.png', '/store/workday-2.png'],
    clip: '/store/workday-1.png',
    previewPoster: '/store/workday/workday.jpg',
    previewClip: '/store/workday/workday.mp4',
  },
  {
    slug: 'study',
    name: 'AI Study Video Generator',
    tagline: 'Narrated study lessons',
    description: 'Turn any topic, certification, or interview prep goal into a structured AI study plan with narrated visual lessons.',
    category: 'Learning',
    topic: 'Learning',
    href: STUDY_PAGE_PATH,
    color: '#c084fc',
    icon: 'video',
    screenshots: ['/store/study-1.png', '/store/study-2.png'],
    clip: '/store/study-1.png',
    previewPoster: '/store/study-1.png',
  },
  {
    slug: 'markets',
    name: 'Allay Markets',
    tagline: 'Ten AI traders, one Allay',
    description: 'Watch ten AI agents trade live stock and crypto prices with practice money. Allay runs the team, ranks who\'s winning and gives you a spoken recap of the day. Practice mode only. Not financial advice.',
    whatItDoes: [...MARKETS_WHAT_IT_DOES],
    category: 'Money',
    topic: 'Money',
    href: MARKETS_URL,
    color: '#14b8a6',
    icon: 'chart',
    screenshots: [
      '/store/markets/phone-greeting.png',
      '/store/markets/phone-dashboard.png',
      '/store/markets/phone-leaderboard-log.png',
      '/store/markets/desktop-greeting.png',
      '/store/markets/desktop-dashboard.png',
      '/store/markets/desktop-leaderboard-log.png',
    ],
    clip: '/store/markets/phone-dashboard.png',
    previewPoster: '/store/markets/markets.jpg',
    previewClip: '/store/markets/markets.mp4',
  },
]

export const STORE_CATEGORIES: StoreCategory[] = ['Business', 'Training and Simulations', 'Health', 'Learning', 'Money']
export const STORE_TOPICS: StoreTopic[] = ['Business', 'Training & Sims', 'Health & Style', 'Learning', 'Money']
export const STORE_TABS: StoreTab[] = ['Home', ...STORE_TOPICS]

export const STORE_TAB_META: Record<StoreTab, { color: string; icon: StoreIconName | 'home' }> = {
  Home: { color: '#ff4f8b', icon: 'home' },
  Business: { color: '#f97316', icon: 'briefcase' },
  'Training & Sims': { color: '#818cf8', icon: 'video' },
  'Health & Style': { color: '#84cc16', icon: 'heart' },
  Learning: { color: '#ec4899', icon: 'chat' },
  Money: { color: '#14b8a6', icon: 'chart' },
}

export function storeAppBySlug(slug: string) {
  return STORE_APPS.find((app) => app.slug === slug) ?? null
}

export function storeDetailPath(slug: string) {
  return `/apps/app/${slug}`
}

export function storeAppBlurb(app: StoreApp) {
  return app.description || app.tagline || ''
}

export function appsForTopic(topic: StoreTopic, apps: StoreApp[] = STORE_APPS) {
  return apps.filter((app) => app.topic === topic)
}

export function storeKnowledgeText() {
  const listings = STORE_APPS.map((app) => {
    const parts = [`${app.name} is a free ${app.topic} app.`]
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
