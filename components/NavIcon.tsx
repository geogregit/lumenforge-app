const paths: Record<string, string | string[]> = {
  home: 'M4 11l8-7 8 7v9a1 1 0 01-1 1h-5v-6H10v6H5a1 1 0 01-1-1v-9z',
  calendar: ['M8 3v3M16 3v3M4 9h16', 'M5 5h14a1 1 0 011 1v13a1 1 0 01-1 1H5a1 1 0 01-1-1V6a1 1 0 011-1z'],
  users: 'M16 19v-1a3 3 0 00-3-3H8a3 3 0 00-3 3v1M10.5 12a3 3 0 100-6 3 3 0 000 6zM19 19v-1a3 3 0 00-2.2-2.9M16 6.1a3 3 0 010 5.8',
  file: 'M7 3h7l5 5v13a1 1 0 01-1 1H7a1 1 0 01-1-1V4a1 1 0 011-1zM14 3v6h6',
  map: 'M9 18l-5-2V5l5 2 6-2 5 2v11l-5-2-6 2zM9 7v11M15 5v11',
  bell: 'M6 16V11a6 6 0 1112 0v5l1.5 2h-15L6 16zM10 18a2 2 0 004 0',
  spark: 'M4 7h16M4 12h16M4 17h10',
  owner: 'M12 3l7 3v6c0 4.2-2.8 7.4-7 9-4.2-1.6-7-4.8-7-9V6l7-3z',
  palette: 'M12 4a8 8 0 100 16h1.2a2 2 0 000-4H12a2 2 0 01-2-2 8 8 0 012-10zM8 10h.01M10 7h.01M14 7h.01M16 10h.01',
  settings: [
    'M12 15.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7z',
    'M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z',
  ],
  door: 'M5 21V4a1 1 0 011-1h8a1 1 0 011 1v17M5 21h12M15 12h.01',
  help: 'M12 18h.01M9.1 9a3 3 0 115.8 1c0 2-3 2-3 4',
}

export default function NavIcon({ name }: { name: keyof typeof paths | string }) {
  const d = paths[name] ?? paths.home
  const parts = Array.isArray(d) ? d : [d]
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {parts.map((part) => <path key={part.slice(0, 16)} d={part} />)}
    </svg>
  )
}
