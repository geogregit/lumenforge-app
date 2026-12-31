export const ALLAY_GREETING_SESSION_KEY = 'aa_allay_greeting_seen'

export type TourFeature = {
  id: string
  title: string
  caption: string
  target: string
}

type TourInput = {
  modules?: string[]
  apps?: { name: string; href: string; category_id?: string | null }[]
  categories?: { id: string; name: string }[]
}

function categoryName(input: TourInput, categoryId: string | null | undefined) {
  return input.categories?.find((item) => item.id === categoryId)?.name.toLowerCase() || ''
}

function hasApp(input: TourInput, test: (app: { name: string; href: string; category: string }) => boolean) {
  return (input.apps || []).some((app) => test({
    name: app.name.toLowerCase(),
    href: app.href.toLowerCase(),
    category: categoryName(input, app.category_id),
  }))
}

export function greetingText(name?: string | null) {
  const first = (name || '').trim().split(/\s+/)[0] || ''
  const safe = /^[\p{L}][\p{L}'’-]{0,39}$/u.test(first) ? first : ''
  return safe
    ? `Hi ${safe}, I'm Allay. I can walk you through this dashboard.`
    : `Hi, I'm Allay. I can walk you through this dashboard.`
}

export function hasSeenGreeting(storage: Pick<Storage, 'getItem'> | null | undefined) {
  return storage?.getItem(ALLAY_GREETING_SESSION_KEY) === '1'
}

export function markGreetingSeen(storage: Pick<Storage, 'setItem'> | null | undefined) {
  storage?.setItem(ALLAY_GREETING_SESSION_KEY, '1')
}

export function clearGreetingSeen(storage: Pick<Storage, 'removeItem'> | null | undefined) {
  storage?.removeItem(ALLAY_GREETING_SESSION_KEY)
}

export function buildTourSteps(input: TourInput): TourFeature[] {
  const modules = new Set(input.modules || [])
  const steps: TourFeature[] = [
    {
      id: 'dashboard',
      title: 'Dashboard',
      caption: 'This dashboard puts the work apps your team uses in one place. Allay, the built-in AI, sits alongside those apps so employees can do more without jumping between tools.',
      target: 'dashboard',
    },
  ]

  if (hasApp(input, (app) => app.category === 'email' || /outlook|gmail|mail/.test(app.name))) {
    steps.push({
      id: 'email',
      title: 'Email',
      caption: 'Email tiles open the company mailbox. Allay helps you find the right place to read and send mail, so that work stays next to the rest of the dashboard.',
      target: 'email',
    })
  }

  if (modules.has('booking') || hasApp(input, (app) => app.category === 'calendar' || /calendar|schedule/.test(app.name) || app.href === '/book')) {
    steps.push({
      id: 'calendar',
      title: 'Calendar and scheduling',
      caption: 'Scheduling and calendar tools live here. Allay can point you to booking a visit or checking the day, which keeps that work in the same dashboard.',
      target: modules.has('booking') ? 'scheduling' : 'calendar',
    })
  }

  if (modules.has('clients') || hasApp(input, (app) => app.href.startsWith('/clients') || app.name === 'clients')) {
    steps.push({
      id: 'clients',
      title: 'Clients',
      caption: 'Clients holds the people this business checks on. Allay can explain where to look someone up, add a person, or import a list, without leaving the dashboard.',
      target: 'clients',
    })
  }

  if (hasApp(input, (app) => app.category === 'chat' || /teams|slack|chat/.test(app.name))) {
    steps.push({
      id: 'chat',
      title: 'Chat',
      caption: 'Chat tiles open the team conversation tools already on this dashboard. Allay keeps those shortcuts beside scheduling and clients.',
      target: 'chat',
    })
  }

  if (modules.has('routes')) {
    steps.push({
      id: 'routes',
      title: 'Routes',
      caption: 'Routes plans the order of visits. Allay can show where that lives so the day stays organized from the same place.',
      target: 'routes',
    })
  }

  if (modules.has('notifications')) {
    steps.push({
      id: 'notifications',
      title: 'Notifications',
      caption: 'Notifications collects updates and requests. Allay can point you there when something needs a look.',
      target: 'notifications',
    })
  }

  steps.push({
    id: 'allay',
    title: 'Allay',
    caption: 'I am Allay, the built-in AI on this dashboard. I help with the pages and the work already here, so employees get more functionality in one place.',
    target: 'allay',
  })

  return steps
}
