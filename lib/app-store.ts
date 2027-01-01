export type StoreCategory = 'Business' | 'Training and Simulations' | 'Health' | 'Learning'

export type StoreApp = {
  slug: string
  name: string
  tagline: string | null
  category: StoreCategory
  href: string
  color: string
  icon: 'grid' | 'mark' | 'briefcase' | 'video'
  description?: string
  note?: string
  featured?: boolean
  screenshots: string[]
  clip: string
}

export const APP_STORE_TITLE = 'ALLAYABODE AI App Store'
export const WORKDAY_SIM_URL = 'https://allay-datacenter-sim.vercel.app'
export const STUDY_PAGE_PATH = '/apps/study'
export const STORE_APPEARANCE_PATH = '/apps/appearance'
export const STORE_THEME_KEY = 'allayabode-store-theme'
export const STORE_FAVORITES_KEY = 'allayabode-store-favorites'
export const STORE_RECENT_KEY = 'allayabode-store-recent'

export const STORE_APPS: StoreApp[] = [
  {
    slug: 'business-dashboard',
    name: 'Allay Business Dashboard',
    tagline: "Your team's command center, powered by Allay",
    category: 'Business',
    href: '/dashboard/demo',
    color: '#22d3ee',
    icon: 'grid',
    screenshots: ['/store/business-dashboard-1.png', '/store/business-dashboard-2.png'],
    clip: '/store/business-dashboard.gif',
  },
  {
    slug: 'receptionist',
    name: 'Allay Receptionist',
    tagline: 'A live receptionist demo for service businesses.',
    category: 'Business',
    href: 'https://allay-receptionist.vercel.app',
    color: '#f97316',
    icon: 'mark',
    screenshots: ['/store/receptionist-1.png', '/store/receptionist-2.png'],
    clip: '/store/receptionist.gif',
  },
  {
    slug: 'property',
    name: 'Allay Property',
    tagline: 'AI receptionist for property managers',
    category: 'Business',
    href: 'https://allay-property.vercel.app',
    color: '#22c55e',
    icon: 'mark',
    screenshots: ['/store/property-1.png', '/store/property-2.png'],
    clip: '/store/property.gif',
  },
  {
    slug: 'auto-service',
    name: 'Allay Auto Service',
    tagline: 'AI service desk for auto shops',
    category: 'Business',
    href: 'https://allay-auto-service.vercel.app',
    color: '#ef4444',
    icon: 'mark',
    screenshots: ['/store/auto-service-1.png', '/store/auto-service-2.png'],
    clip: '/store/auto-service.gif',
  },
  {
    slug: 'workforce',
    name: 'Allay Workforce',
    tagline: 'Run your entire workforce with Allay',
    description: 'Time clocks, scheduling, time off, PTO, benefits, policies, inventory and equipment maintenance in one place, with Allay handling the busywork. She catches problems before they cost you, drafts what needs approving, and answers your team\'s questions.',
    category: 'Business',
    href: 'https://allay-monitor.vercel.app',
    color: '#f59e0b',
    icon: 'mark',
    featured: true,
    screenshots: ['/store/workforce-1.png', '/store/workforce-2.png'],
    clip: '/store/workforce.gif',
  },
  {
    slug: 'talk',
    name: 'Allay Talk',
    tagline: 'Learn a language with Allay',
    description: 'Learn a new language by talking with Allay. Pick your language and level, follow short lessons on everyday topics, and practice out loud while Allay listens, corrects your pronunciation and tracks your progress.',
    category: 'Learning',
    href: 'https://allay-talk.vercel.app',
    color: '#ec4899',
    icon: 'mark',
    screenshots: ['/store/talk-1.png', '/store/talk-2.png'],
    clip: '/store/talk.gif',
  },
  {
    slug: 'fitness',
    name: 'Allay Fitness Trainer',
    tagline: 'Your personal AI trainer',
    description: 'Your personal AI trainer and meal planner. Allay builds your workouts with exercise clips, plans meals around how you really eat (takeout and work meals included), makes your grocery list, and checks in to keep you on track.',
    category: 'Health',
    href: 'https://allay-fitness-coach.vercel.app',
    color: '#84cc16',
    icon: 'mark',
    screenshots: ['/store/fitness-1.png', '/store/fitness-2.png'],
    clip: '/store/fitness.gif',
  },
  {
    slug: 'workday',
    name: 'Workday Simulation',
    tagline: 'A day in the workplace',
    description: 'Interactive live-action "day in the workplace" shift simulator where you walk through a role\'s workday, make on-the-job decisions, and see the outcomes.',
    category: 'Training and Simulations',
    href: WORKDAY_SIM_URL,
    color: '#818cf8',
    icon: 'briefcase',
    screenshots: ['/store/workday-1.png', '/store/workday-2.png'],
    clip: '/store/workday.gif',
  },
  {
    slug: 'study',
    name: 'AI Study Video Generator',
    tagline: 'Narrated study lessons',
    description: 'Turn any topic, certification, or interview prep goal into a structured AI study plan with narrated visual lessons.',
    category: 'Learning',
    href: STUDY_PAGE_PATH,
    color: '#c084fc',
    icon: 'video',
    screenshots: ['/store/study-1.png', '/store/study-2.png'],
    clip: '/store/study.gif',
  },
]

export const STORE_CATEGORIES: StoreCategory[] = ['Business', 'Training and Simulations', 'Health', 'Learning']
export const STORE_TABS = ['All', ...STORE_CATEGORIES] as const
export type StoreTab = (typeof STORE_TABS)[number]

export function storeAppBySlug(slug: string) {
  return STORE_APPS.find((app) => app.slug === slug) ?? null
}

export function storeDetailPath(slug: string) {
  return `/apps/app/${slug}`
}

export function storeAppBlurb(app: StoreApp) {
  return app.description || app.tagline || ''
}
