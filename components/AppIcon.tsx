const paths: Record<string, string | string[]> = {
  mail: 'M4 6h16v12H4V6zm0 0l8 7 8-7',
  calendar: 'M8 3v4M16 3v4M4 8h16M5 5h14a1 1 0 011 1v13a1 1 0 01-1 1H5a1 1 0 01-1-1V6a1 1 0 011-1z',
  chat: 'M5 6h14v9H8l-3 3V6z',
  users: 'M16 19v-1a3 3 0 00-3-3H7a3 3 0 00-3 3v1M10 12a3 3 0 100-6 3 3 0 000 6zM20 19v-1a3 3 0 00-2.2-2.9M16 6.1a3 3 0 010 5.8',
  folder: 'M3 7h6l2 2h10v9a1 1 0 01-1 1H4a1 1 0 01-1-1V7z',
  calculator: 'M6 3h12v18H6V3zm3 4h6M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01',
  kanban: 'M5 4h4v16H5V4zm5 0h4v10h-4V4zm5 0h4v13h-4V4z',
  badge: 'M12 3l2.2 1.2 2.5-.2 1.2 2.2 2.2 1.2-.2 2.5L21 12l-1.1 2.1.2 2.5-2.2 1.2-1.2 2.2-2.5-.2L12 21l-2.2-1.2-2.5.2-1.2-2.2-2.2-1.2.2-2.5L3 12l1.1-2.1-.2-2.5 2.2-1.2L7.3 4l2.5.2L12 3zM9 12l2 2 4-4',
  building: 'M4 20V6l8-3 8 3v14M9 20v-4h6v4M9 9h.01M12 9h.01M15 9h.01M9 13h.01M12 13h.01M15 13h.01',
  bell: 'M6 16V11a6 6 0 1112 0v5l1 2H5l1-2zM10 18a2 2 0 004 0',
  settings: [
    'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z',
    'M15 12a3 3 0 11-6 0 3 3 0 016 0z',
  ],
  map: 'M9 18l-5-2V5l5 2 6-2 5 2v11l-5-2-6 2zM9 7v11M15 5v11',
  table: 'M4 5h16v14H4V5zm0 4h16M4 13h16M10 9v10',
  home: 'M4 11l8-7 8 7v9a1 1 0 01-1 1h-5v-6H10v6H5a1 1 0 01-1-1v-9z',
}

export const APP_ICONS = Object.keys(paths)

export default function AppIcon({ name, className = 'h-6 w-6' }: { name: string; className?: string }) {
  const d = paths[name] ?? paths.home
  const parts = Array.isArray(d) ? d : [d]
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {parts.map((part) => (
        <path key={part.slice(0, 12)} d={part} />
      ))}
    </svg>
  )
}
