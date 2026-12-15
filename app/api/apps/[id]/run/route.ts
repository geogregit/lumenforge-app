import { NextResponse } from 'next/server'
import { adminClientOr503, currentUser } from '@/lib/access'

function allowedWebhook(value: string) {
  try {
    const url = new URL(value)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return false
    if (url.hostname === '169.254.169.254' || url.hostname.endsWith('.internal')) return false
    return true
  } catch {
    return false
  }
}

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const { supabase, user } = await currentUser()
  if (!user) return NextResponse.json({ error: 'Sign in to continue.' }, { status: 401 })

  const { data: visible } = await supabase.from('workspace_apps_public').select('id, name, kind').eq('id', id).maybeSingle()
  if (!visible || visible.kind !== 'action') {
    return NextResponse.json({ error: 'That action is not available in this business.' }, { status: 404 })
  }

  const { admin, response } = adminClientOr503()
  if (!admin) return response
  const { data: secret } = await admin.from('workspace_apps').select('webhook_url').eq('id', id).maybeSingle()
  const webhook = secret?.webhook_url || ''
  if (!allowedWebhook(webhook)) {
    return NextResponse.json({ error: 'This action does not have a valid automation address yet. An admin needs to add one.' }, { status: 400 })
  }

  try {
    const result = await fetch(webhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        appId: id,
        appName: visible.name,
        userId: user.id,
        triggeredAt: new Date().toISOString(),
      }),
      signal: AbortSignal.timeout(15000),
    })
    if (!result.ok) {
      return NextResponse.json({ error: `The automation replied with status ${result.status}. Nothing else was changed.` }, { status: 502 })
    }
    return NextResponse.json({ ok: true, message: `${visible.name} finished successfully.` })
  } catch {
    return NextResponse.json({ error: 'The automation did not respond. Try again in a moment.' }, { status: 502 })
  }
}
