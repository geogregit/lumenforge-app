import { NextResponse } from 'next/server'
import { currentUser } from '@/lib/access'
import { disconnectOutlook, outlookStatus } from '@/lib/outlook-mailbox'

export async function GET() {
  const { user } = await currentUser()
  if (!user) return NextResponse.json({ error: 'Sign in to continue.' }, { status: 401 })
  const status = await outlookStatus(user.id)
  return NextResponse.json({ connected: status.connected, email: status.email })
}

export async function DELETE() {
  const { user } = await currentUser()
  if (!user) return NextResponse.json({ error: 'Sign in to continue.' }, { status: 401 })
  const result = await disconnectOutlook(user.id)
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 503 })
  return NextResponse.json({ connected: false, email: null })
}
