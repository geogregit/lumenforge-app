export const GUEST_DEMO_STORAGE_KEY = 'allay_guest_demo_v1'
export const GUEST_DEMO_BUSINESS = 'Cedar & Pine Home Visits'
export const OWNER_ONLY_NOTE = 'Available on your own dashboard'
export const PREVIEW_ONLY_NOTE = 'preview only'

export type DemoVisit = {
  id: string
  client: string
  when: string
  service: string
  status: 'scheduled' | 'rescheduled'
}

export type DemoClient = {
  id: string
  name: string
  area: string
}

export type DemoMember = {
  name: string
  role: string
}

export type DemoInboxItem = {
  id: string
  from: string
  subject: string
}

export type DemoCalendarItem = {
  id: string
  title: string
  when: string
}

export type GuestDemoState = {
  visits: DemoVisit[]
  clients: DemoClient[]
  team: DemoMember[]
  inbox: DemoInboxItem[]
  calendar: DemoCalendarItem[]
}

export const GUEST_DEMO_SEED: GuestDemoState = {
  visits: [
    { id: 'v1', client: 'Sample Client', when: 'Today, 9:00 AM', service: 'Wellness check', status: 'scheduled' },
    { id: 'v2', client: 'Jane Demo', when: 'Today, 11:30 AM', service: 'Follow-up visit', status: 'scheduled' },
    { id: 'v3', client: 'Demo Client C', when: 'Tomorrow, 2:00 PM', service: 'New client visit', status: 'scheduled' },
  ],
  clients: [
    { id: 'c1', name: 'Sample Client', area: 'North loop' },
    { id: 'c2', name: 'Jane Demo', area: 'River road' },
    { id: 'c3', name: 'Demo Client C', area: 'West park' },
  ],
  team: [
    { name: 'Demo Tech A', role: 'Scheduler' },
    { name: 'Demo Tech B', role: 'Field lead' },
    { name: 'Demo Tech C', role: 'Visit coordinator' },
  ],
  inbox: [
    { id: 'm1', from: 'Demo Tech A', subject: 'Tomorrow’s route is ready to review' },
    { id: 'm2', from: 'Sample inbox', subject: 'Sample Client asked to move a visit' },
  ],
  calendar: [
    { id: 'k1', title: 'Team huddle', when: 'Today, 8:15 AM' },
    { id: 'k2', title: 'Jane Demo visit', when: 'Today, 11:30 AM' },
  ],
}

export function loadGuestDemoState(storage: Pick<Storage, 'getItem'> | null = typeof localStorage === 'undefined' ? null : localStorage): GuestDemoState {
  if (!storage) return structuredClone(GUEST_DEMO_SEED)
  try {
    const raw = storage.getItem(GUEST_DEMO_STORAGE_KEY)
    if (!raw) return structuredClone(GUEST_DEMO_SEED)
    const parsed = JSON.parse(raw) as GuestDemoState
    if (!Array.isArray(parsed.visits) || !Array.isArray(parsed.clients)) return structuredClone(GUEST_DEMO_SEED)
    return parsed
  } catch {
    return structuredClone(GUEST_DEMO_SEED)
  }
}

export function saveGuestDemoState(state: GuestDemoState, storage: Pick<Storage, 'setItem'> | null = typeof localStorage === 'undefined' ? null : localStorage) {
  storage?.setItem(GUEST_DEMO_STORAGE_KEY, JSON.stringify(state))
}

export function rescheduleDemoVisit(state: GuestDemoState, visitId: string, when: string): GuestDemoState {
  return {
    ...state,
    visits: state.visits.map((visit) => visit.id === visitId ? { ...visit, when, status: 'rescheduled' } : visit),
  }
}
