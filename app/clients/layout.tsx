'use client'
import { usePathname } from 'next/navigation'
import ModuleGate from '@/components/ModuleGate'

export default function Layout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const importing = pathname.startsWith('/clients/import')
  return (
    <ModuleGate moduleKey={importing ? 'import' : 'clients'} title={importing ? 'Import clients' : 'Clients'}>
      {children}
    </ModuleGate>
  )
}
