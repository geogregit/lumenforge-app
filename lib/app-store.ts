export type StoreCategory = 'Business' | 'Personal' | 'Learning'

export type StoreApp = {
  name: string
  tagline: string | null
  category: StoreCategory
  href: string
  color: string
  icon: 'grid' | 'mark' | 'briefcase' | 'video'
  description?: string
  note?: string
}

export const APP_STORE_TITLE = 'ALLAYABODE AI App Store'
export const WORKDAY_SIM_URL = 'https://allay-datacenter-sim.vercel.app'
export const STUDY_PAGE_PATH = '/apps/study'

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
    tagline: 'Warehouse predictive maintenance',
    description: 'One AI assistant for every department. Allay warns you before machines break down, tracks inventory and drafts reorders when stock runs low, lets employees clock in and out and request time off, tracks vacation and PTO, keeps policies and safety procedures signed off, and keeps health and 401(k) info up to date.',
    category: 'Business',
    href: 'https://allay-monitor.vercel.app',
    color: '#f59e0b',
    icon: 'mark',
  },
  {
    name: 'Allay Talk',
    tagline: 'Talk with Allay',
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
]

export const STORE_CATEGORIES: StoreCategory[] = ['Business', 'Personal', 'Learning']
