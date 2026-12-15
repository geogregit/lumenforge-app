import { NextResponse } from 'next/server'
import { adminClientOr503, manageWorkspace } from '@/lib/access'

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}))
  const workspaceId = String(body.workspaceId || '')
  const access = await manageWorkspace(workspaceId)
  if (!access.ok) return NextResponse.json({ error: access.message }, { status: access.status })
  const { admin, response } = adminClientOr503()
  if (!admin) return response

  const kind = body.kind === 'action' ? 'action' : 'link'
  const record: Record<string, unknown> = {
    workspace_id: workspaceId,
    category_id: body.categoryId || null,
    name: String(body.name || '').trim(),
    description: String(body.description || '').trim(),
    href: String(body.href || '').trim(),
    icon: String(body.icon || 'home'),
    logo_url: String(body.logoUrl || '').trim() || null,
    kind,
    sort_order: Number(body.sortOrder || 0),
  }
  if (!record.name) return NextResponse.json({ error: 'Give the app a name.' }, { status: 400 })
  if (kind === 'action') {
    const webhook = String(body.webhookUrl || '').trim()
    if (webhook) record.webhook_url = webhook
  } else {
    record.webhook_url = null
  }

  if (body.id) {
    const { error } = await admin.from('workspace_apps').update(record).eq('id', body.id).eq('workspace_id', workspaceId)
    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    return NextResponse.json({ ok: true })
  }

  const { data, error } = await admin.from('workspace_apps').insert(record).select('id').single()
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ id: data.id })
}

export async function PUT(request: Request) {
  const body = await request.json().catch(() => ({}))
  const workspaceId = String(body.workspaceId || '')
  const ids = Array.isArray(body.ids) ? body.ids.map(String) : []
  const access = await manageWorkspace(workspaceId)
  if (!access.ok) return NextResponse.json({ error: access.message }, { status: access.status })
  const { admin, response } = adminClientOr503()
  if (!admin) return response
  for (let index = 0; index < ids.length; index += 1) {
    const { error } = await admin.from('workspace_apps').update({ sort_order: index }).eq('id', ids[index]).eq('workspace_id', workspaceId)
    if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  }
  return NextResponse.json({ ok: true })
}
