'use client'

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'

export type WorkspaceInfo = {
  id: string
  name: string
  slug: string
  tagline: string
  logo_on_dark: string | null
  logo_on_light: string | null
  color_brand: string
  color_brand_foreground: string
  color_accent: string
  color_canvas: string
  color_ink: string
  role: 'admin' | 'member'
  modules: string[]
}

export type WorkspaceApp = {
  id: string
  workspace_id: string
  category_id: string | null
  name: string
  description: string
  href: string
  icon: string
  logo_url: string | null
  kind: 'link' | 'action'
  sort_order: number
  has_webhook?: boolean
}

export type WorkspaceCategory = {
  id: string
  name: string
  description: string
  sort_order: number
}

type WorkspaceState = {
  loading: boolean
  email: string
  name: string
  isPlatformOwner: boolean
  workspace: WorkspaceInfo | null
  workspaces: { id: string; name: string; slug: string; role: string }[]
  apps: WorkspaceApp[]
  categories: WorkspaceCategory[]
  pins: string[]
  refresh: () => Promise<void>
}

const WorkspaceContext = createContext<WorkspaceState | null>(null)

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Omit<WorkspaceState, 'refresh'>>({
    loading: true,
    email: '',
    name: '',
    isPlatformOwner: false,
    workspace: null,
    workspaces: [],
    apps: [],
    categories: [],
    pins: [],
  })

  const refresh = useCallback(async () => {
    const response = await fetch('/api/me')
    const data = await response.json()
    const workspace = data.workspace as WorkspaceInfo | null
    if (workspace) {
      const root = document.documentElement
      root.style.setProperty('--brand', '#22d3ee')
      root.style.setProperty('--brand-foreground', '#040811')
      root.style.setProperty('--accent', '#7dd3fc')
      root.style.setProperty('--canvas', '#040811')
      root.style.setProperty('--ink', '#e6f4ff')
    }
    setState({
      loading: false,
      email: data.user?.email || '',
      name: data.user?.name || '',
      isPlatformOwner: Boolean(data.isPlatformOwner),
      workspace,
      workspaces: data.workspaces || [],
      apps: data.apps || [],
      categories: data.categories || [],
      pins: data.pins || [],
    })
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  return <WorkspaceContext.Provider value={{ ...state, refresh }}>{children}</WorkspaceContext.Provider>
}

export function useWorkspace() {
  const value = useContext(WorkspaceContext)
  if (!value) throw new Error('WorkspaceProvider is missing')
  return value
}
