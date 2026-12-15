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
      root.style.setProperty('--brand', workspace.color_brand)
      root.style.setProperty('--brand-foreground', workspace.color_brand_foreground)
      root.style.setProperty('--accent', workspace.color_accent)
      root.style.setProperty('--canvas', workspace.color_canvas)
      root.style.setProperty('--ink', workspace.color_ink)
    }
    setState({
      loading: false,
      email: data.user?.email || '',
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
