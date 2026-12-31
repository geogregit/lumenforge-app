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
export const PRIVATE_STORE_URL = 'https://vivy.apps.grok.bot'
export const SIGN_IN_REQUIRED_NOTE = 'Sign in required'

export const STORE_APPS: StoreApp[] = [
  {
    name: 'Allay Business Dashboard',
    tagline: "Your team's command center, powered by Allay",
    category: 'Business',
    href: 'https://www.allayabode.com',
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
    name: 'Allay Monitor',
    tagline: 'Warehouse predictive maintenance',
    category: 'Business',
    href: 'https://allay-monitor.vercel.app',
    color: '#f59e0b',
    icon: 'mark',
  },
  {
    name: 'Allay Talk',
    tagline: 'Talk with Allay',
    category: 'Personal',
    href: 'https://allay-talk.vercel.app',
    color: '#ec4899',
    icon: 'mark',
  },
  {
    name: 'Allay Fitness Trainer',
    tagline: 'Your personal AI trainer',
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
    href: PRIVATE_STORE_URL,
    color: '#818cf8',
    icon: 'briefcase',
    note: SIGN_IN_REQUIRED_NOTE,
  },
  {
    name: 'AI Study Video Generator',
    tagline: 'Narrated study lessons',
    description: 'Turn any topic, certification, or interview prep goal into a structured AI study plan with narrated visual lessons.',
    category: 'Learning',
    href: PRIVATE_STORE_URL,
    color: '#c084fc',
    icon: 'video',
    note: SIGN_IN_REQUIRED_NOTE,
  },
]

export const STORE_CATEGORIES: StoreCategory[] = ['Business', 'Personal', 'Learning']
