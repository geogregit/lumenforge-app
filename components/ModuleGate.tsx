'use client'

import type { ReactNode } from 'react'
import { useWorkspace } from '@/components/WorkspaceProvider'

export default function ModuleGate({ moduleKey, title, children }: { moduleKey: string; title: string; children: ReactNode }) {
  const { loading, workspace } = useWorkspace()
  if (loading) return <p className="p-8 text-[#8ba7c7]">Loading…</p>
  if (!workspace?.modules.includes(moduleKey)) {
    return (
      <div className="mx-auto max-w-lg p-8">
        <h1 className="font-sans text-3xl text-ink">{title} is turned off</h1>
        <p className="mt-3 text-[#8ba7c7]">This tool is optional. The business owner or an admin can turn it on for this workspace.</p>
      </div>
    )
  }
  return children
}
