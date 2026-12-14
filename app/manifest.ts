import type { MetadataRoute } from 'next'
import { business } from '@/config/business'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: business.name,
    short_name: business.name,
    description: business.tagline,
    start_url: '/',
    background_color: business.colors.canvas,
    theme_color: business.colors.brand,
    icons: [
      {
        src: '/favicon.ico',
        sizes: 'any',
        type: 'image/x-icon',
      },
    ],
  }
}
