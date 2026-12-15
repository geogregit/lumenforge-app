import { NextResponse } from 'next/server'
import { adminClientOr503, manageWorkspace } from '@/lib/access'

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}))
  const workspaceId = String(body.workspaceId || '')
  const name = String(body.name || '').trim()
  const access = await manageWorkspace(workspaceId)
  if (!access.ok) return NextResponse.json({ error: access.message }, { status: access.status })
  if (!name) return NextResponse.json({ error: 'Give the group a name.' }, { status: 400 })
  const { admin, response } = adminClientOr503()
  if (!admin) return response
  const { data, error } = await admin
    .from('app_categories')
    .insert({ workspace_id: workspaceId, name, description: String(body.description || ''), sort_order: 50 })
    .select('id')
    .single()
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ id: data.id })
}
