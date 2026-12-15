'use client'
import ModuleGate from '@/components/ModuleGate'

export default function Layout({ children }: { children: React.ReactNode }) {
  return <ModuleGate moduleKey="notifications" title="Notifications">{children}</ModuleGate>
}
