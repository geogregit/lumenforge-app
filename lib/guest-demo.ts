export const GUEST_DEMO_STORAGE_KEY = 'allay_guest_demo_v1'
export const GUEST_DEMO_BUSINESS = 'Cedar & Pine Home Visits'
export const OWNER_ONLY_NOTE = 'Available on your own dashboard'
export const PREVIEW_ONLY_NOTE = 'preview only'

export type DemoVisit = {
  id: string
  client: string
  when: string
  service: string
  status: 'scheduled' | 'rescheduled' | 'done'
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
  read?: boolean
}

export type DemoCalendarItem = {
  id: string
  title: string
  when: string
}

export type DemoTask = {
  id: string
  title: string
  done: boolean
}

export type DemoInvoice = {
  id: string
  client: string
  amount: string
  status: 'due' | 'paid'
}

export type GuestDemoState = {
  visits: DemoVisit[]
  clients: DemoClient[]
  team: DemoMember[]
  inbox: DemoInboxItem[]
  calendar: DemoCalendarItem[]
  tasks: DemoTask[]
  invoices: DemoInvoice[]
  favorites: string[]
  recent: string[]
}

export const GUEST_DEMO_SEED: GuestDemoState = {
  visits: [
    { id: 'v1', client: 'Sample Client A', when: 'Today, 9:00 AM', service: 'Wellness check', status: 'scheduled' },
    { id: 'v2', client: 'Sample Client B', when: 'Today, 11:30 AM', service: 'Follow-up visit', status: 'scheduled' },
    { id: 'v3', client: 'Sample Client C', when: 'Tomorrow, 2:00 PM', service: 'New client visit', status: 'scheduled' },
  ],
  clients: [
    { id: 'c1', name: 'Sample Client A', area: 'North loop' },
    { id: 'c2', name: 'Sample Client B', area: 'River road' },
    { id: 'c3', name: 'Sample Client C', area: 'West park' },
  ],
  team: [
    { name: 'Demo Team Member A', role: 'Admin' },
    { name: 'Demo Team Member B', role: 'Scheduler' },
    { name: 'Demo Team Member C', role: 'Field lead' },
    { name: 'Demo Team Member D', role: 'Visit coordinator' },
  ],
  inbox: [
    { id: 'm1', from: 'Demo Team Member B', subject: 'Tomorrow’s route is ready to review' },
    { id: 'm2', from: 'Sample inbox', subject: 'Sample Client A asked to move a visit' },
    { id: 'm3', from: 'Sample Client C', subject: 'Thanks for the welcome visit' },
  ],
  calendar: [
    { id: 'k1', title: 'Team huddle', when: 'Today, 8:15 AM' },
    { id: 'k2', title: 'Sample Client B visit', when: 'Today, 11:30 AM' },
    { id: 'k3', title: 'Sample Client C visit', when: 'Tomorrow, 2:00 PM' },
  ],
  tasks: [
    { id: 't1', title: 'Confirm Sample Client A’s 9:00 AM visit', done: false },
    { id: 't2', title: 'Review tomorrow’s route', done: false },
    { id: 't3', title: 'Send Sample Client C a welcome note (preview only)', done: false },
  ],
  invoices: [
    { id: 'i1', client: 'Sample Client A', amount: '$45.00', status: 'due' },
    { id: 'i2', client: 'Sample Client B', amount: '$60.00', status: 'paid' },
    { id: 'i3', client: 'Sample Client C', amount: '$45.00', status: 'due' },
  ],
  favorites: ['clients', 'schedule'],
  recent: [],
}

/** Older sample names that earlier versions of the demo saved in this browser. */
const LEGACY_NAMES: Record<string, string> = {
  [['Maren', 'Holt'].join(' ')]: 'Sample Client A',
  [['Luis', 'Ortega'].join(' ')]: 'Sample Client B',
  [['Priya', 'Shah'].join(' ')]: 'Sample Client C',
  'Jane Demo': 'Sample Client B',
  [['Avery', 'Chen'].join(' ')]: 'Demo Team Member B',
  'Jonah Blake': 'Demo Team Member C',
  'Samira Cole': 'Demo Team Member D',
  'Demo Tech A': 'Demo Team Member B',
  'Demo Tech B': 'Demo Team Member C',
  'Demo Tech C': 'Demo Team Member D',
}

function renameLegacy(text: string) {
  let next = text
  for (const [from, to] of Object.entries(LEGACY_NAMES)) next = next.split(from).join(to)
  // The earlier "Sample Client" had no letter, so only rename it when no letter follows.
  return next.replace(/Sample Client(?! [A-Z]\b)/g, 'Sample Client A')
}

function normalize(parsed: Partial<GuestDemoState>): GuestDemoState {
  const seed = structuredClone(GUEST_DEMO_SEED)
  const visits = (parsed.visits ?? seed.visits).map((visit) => ({ ...visit, client: renameLegacy(visit.client) }))
  const clients = (parsed.clients ?? seed.clients).map((client) => ({ ...client, name: renameLegacy(client.name) }))
  const team = (parsed.team ?? seed.team).map((member) => ({ ...member, name: renameLegacy(member.name) }))
  const inbox = (parsed.inbox ?? seed.inbox).map((item) => ({ ...item, from: renameLegacy(item.from), subject: renameLegacy(item.subject) }))
  const calendar = (parsed.calendar ?? seed.calendar).map((item) => ({ ...item, title: renameLegacy(item.title) }))
  return {
    visits,
    clients,
    team,
    inbox,
    calendar,
    tasks: Array.isArray(parsed.tasks) ? parsed.tasks : seed.tasks,
    invoices: Array.isArray(parsed.invoices) ? parsed.invoices.map((item) => ({ ...item, client: renameLegacy(item.client) })) : seed.invoices,
    favorites: Array.isArray(parsed.favorites) ? parsed.favorites : seed.favorites,
    recent: Array.isArray(parsed.recent) ? parsed.recent : [],
  }
}

export function loadGuestDemoState(storage: Pick<Storage, 'getItem'> | null = typeof localStorage === 'undefined' ? null : localStorage): GuestDemoState {
  if (!storage) return structuredClone(GUEST_DEMO_SEED)
  try {
    const raw = storage.getItem(GUEST_DEMO_STORAGE_KEY)
    if (!raw) return structuredClone(GUEST_DEMO_SEED)
    const parsed = JSON.parse(raw) as Partial<GuestDemoState>
    if (!Array.isArray(parsed.visits) || !Array.isArray(parsed.clients)) return structuredClone(GUEST_DEMO_SEED)
    return normalize(parsed)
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

function nextId(prefix: string, ids: string[]) {
  let n = ids.length + 1
  while (ids.includes(prefix + n)) n += 1
  return prefix + n
}

/** Adds a sample client in this browser only. Nothing is sent anywhere. */
export function addDemoClient(state: GuestDemoState, name: string, area: string): GuestDemoState {
  const clean = name.trim().slice(0, 60)
  if (!clean) return state
  const id = nextId('c', state.clients.map((client) => client.id))
  return {
    ...state,
    clients: [...state.clients, { id, name: clean, area: area.trim().slice(0, 60) || 'No area yet' }],
    inbox: [{ id: nextId('m', state.inbox.map((item) => item.id)), from: 'Guest demo', subject: `${clean} was added to your sample clients`, read: false }, ...state.inbox],
  }
}

/** Books a sample visit and puts it on the sample calendar. Nothing is sent anywhere. */
export function bookDemoVisit(state: GuestDemoState, client: string, when: string, service: string): GuestDemoState {
  const clean = client.trim().slice(0, 60)
  if (!clean || !when.trim()) return state
  const visit: DemoVisit = {
    id: nextId('v', state.visits.map((item) => item.id)),
    client: clean,
    when: when.trim().slice(0, 60),
    service: service.trim().slice(0, 60) || 'Visit',
    status: 'scheduled',
  }
  return {
    ...state,
    visits: [...state.visits, visit],
    calendar: [...state.calendar, { id: nextId('k', state.calendar.map((item) => item.id)), title: `${clean} visit`, when: visit.when }],
  }
}

export function completeDemoVisit(state: GuestDemoState, visitId: string): GuestDemoState {
  return { ...state, visits: state.visits.map((visit) => visit.id === visitId ? { ...visit, status: 'done' } : visit) }
}

export function toggleDemoTask(state: GuestDemoState, taskId: string): GuestDemoState {
  return { ...state, tasks: state.tasks.map((task) => task.id === taskId ? { ...task, done: !task.done } : task) }
}

export function markDemoInvoicePaid(state: GuestDemoState, invoiceId: string): GuestDemoState {
  return { ...state, invoices: state.invoices.map((invoice) => invoice.id === invoiceId ? { ...invoice, status: 'paid' } : invoice) }
}

export function toggleDemoFavorite(state: GuestDemoState, toolId: string): GuestDemoState {
  const has = state.favorites.includes(toolId)
  return { ...state, favorites: has ? state.favorites.filter((id) => id !== toolId) : [...state.favorites, toolId] }
}

export function noteDemoRecent(state: GuestDemoState, toolId: string): GuestDemoState {
  return { ...state, recent: [toolId, ...state.recent.filter((id) => id !== toolId)].slice(0, 5) }
}
