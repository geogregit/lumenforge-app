import { NextResponse } from 'next/server'
import { currentUser } from '@/lib/access'
import { smsCredentials } from '@/lib/sms'

export async function GET() {
  const { user } = await currentUser()
  if (!user) return NextResponse.json({ error: 'Sign in to continue.' }, { status: 401 })
  return NextResponse.json({ configured: smsCredentials().configured })
}
