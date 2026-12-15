'use client'
import ModuleGate from '@/components/ModuleGate'

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ModuleGate moduleKey="routes" title="Routes">{children}</ModuleGate>
}
