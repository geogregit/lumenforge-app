import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const domain = new URL(request.url).searchParams.get('domain') || ''
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(domain) || domain.includes('localhost') || domain.endsWith('.local')) {
    return new NextResponse(null, { status: 404 })
  }
  try {
    const response = await fetch(`https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`, {
      signal: AbortSignal.timeout(4000),
    })
    if (!response.ok) return new NextResponse(null, { status: 404 })
    const bytes = await response.arrayBuffer()
    return new NextResponse(bytes, {
      headers: {
        'Content-Type': response.headers.get('content-type') || 'image/png',
        'Cache-Control': 'public, max-age=86400',
      },
    })
  } catch {
    return new NextResponse(null, { status: 404 })
  }
}
