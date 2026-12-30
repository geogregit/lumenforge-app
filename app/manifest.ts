import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'ALLAYABODE',
    short_name: 'ALLAYABODE',
    description: 'The work apps your team uses, in one place.',
    start_url: '/',
    display: 'standalone',
    background_color: '#040811',
    theme_color: '#040811',
    icons: [
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
    ],
  }
}
