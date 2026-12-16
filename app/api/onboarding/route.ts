import { NextResponse } from 'next/server'
import { currentUser } from '@/lib/access'

const TOUR = new Set(['unseen', 'completed', 'skipped'])
const GUIDE = new Set(['unseen', 'completed', 'skipped'])
const DOCUMENTS = new Set(['app', 'own'])

function schemaMissing(error: { code?: string; message?: string } | null) {
  if (!error) return false
  const message = error.message || ''
  return error.code === '42P01' || error.code === 'PGRST205' || /schema cache|does not exist/i.test(message)
}

function httpUrl(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:'
  } catch {
    return false
  }
}

export async function GET() {
  const { supabase, user } = await currentUser()
  if (!user) return NextResponse.json({ error: 'Sign in to continue.' }, { status: 401 })
  const { data: profile } = await supabase.from('profiles').select('is_platform_owner').eq('id', user.id).maybeSingle()
  const { data: memberships } = await supabase.from('workspace_members').select('workspace_id').eq('user_id', user.id).limit(1)
  if (!profile?.is_platform_owner && !memberships?.length) {
    return NextResponse.json({ error: 'You need to belong to a business first.' }, { status: 403 })
  }
  const { data, error } = await supabase.from('onboarding_state').select('tour_status, guide_status, document_choice, quick_link_label, quick_link_url, app_id').eq('user_id', user.id).maybeSingle()
  if (schemaMissing(error)) return NextResponse.json({ ready: false })
  if (error) return NextResponse.json({ error: 'Could not load the getting-started state.' }, { status: 400 })
  return NextResponse.json({
    ready: true,
    tourStatus: data?.tour_status || 'unseen',
    guideStatus: data?.guide_status || 'unseen',
    documentChoice: data?.document_choice || null,
    quickLinkLabel: data?.quick_link_label || null,
    quickLinkUrl: data?.quick_link_url || null,
    appId: data?.app_id || null,
  })
}

export async function PATCH(request: Request) {
  const body = await request.json().catch(() => ({}))
  const workspaceId = String(body.workspaceId || '')
  const { supabase, user } = await currentUser()
  if (!user) return NextResponse.json({ error: 'Sign in to continue.' }, { status: 401 })
  const { data: profile } = await supabase.from('profiles').select('is_platform_owner').eq('id', user.id).maybeSingle()
  const owner = Boolean(profile?.is_platform_owner)
  const { data: member } = workspaceId
    ? await supabase.from('workspace_members').select('role').eq('workspace_id', workspaceId).eq('user_id', user.id).maybeSingle()
    : { data: null }
  if (!owner && !member) return NextResponse.json({ error: 'You need to belong to this business to do that.' }, { status: 403 })

  const changes: Record<string, string | null> = {}
  if (body.tourStatus !== undefined) {
    const tourStatus = String(body.tourStatus)
    if (!TOUR.has(tourStatus)) return NextResponse.json({ error: 'That tour status is not valid.' }, { status: 400 })
    changes.tour_status = tourStatus
  }
  if (body.guideStatus !== undefined) {
    const guideStatus = String(body.guideStatus)
    if (!GUIDE.has(guideStatus)) return NextResponse.json({ error: 'That guide status is not valid.' }, { status: 400 })
    changes.guide_status = guideStatus
  }
  if (body.documentChoice !== undefined) {
    if (body.documentChoice === null || body.documentChoice === '') changes.document_choice = null
    else if (DOCUMENTS.has(String(body.documentChoice))) changes.document_choice = String(body.documentChoice)
    else return NextResponse.json({ error: 'Choose where documents should live.' }, { status: 400 })
  }
  if (body.quickLinkLabel !== undefined) changes.quick_link_label = String(body.quickLinkLabel || '').trim() || null
  if (body.quickLinkUrl !== undefined) {
    const url = String(body.quickLinkUrl || '').trim()
    if (!url) changes.quick_link_url = null
    else if (!httpUrl(url)) return NextResponse.json({ error: 'Use a full web address, starting with https://.' }, { status: 400 })
    else changes.quick_link_url = url
  }
  if (body.appId !== undefined) {
    if (!body.appId) changes.app_id = null
    else {
      const { data: app } = await supabase.from('workspace_apps_public').select('id').eq('id', String(body.appId)).maybeSingle()
      if (!app) return NextResponse.json({ error: 'That app is not in this business.' }, { status: 403 })
      changes.app_id = String(body.appId)
    }
  }
  if (Object.keys(changes).length === 0) return NextResponse.json({ error: 'Nothing to save.' }, { status: 400 })

  const { data: existing, error: readError } = await supabase.from('onboarding_state').select('user_id').eq('user_id', user.id).maybeSingle()
  if (schemaMissing(readError)) return NextResponse.json({ error: 'Getting started is not ready yet. The onboarding table still needs to be added.' }, { status: 503 })
  const record = { ...changes, updated_at: new Date().toISOString() }
  const write = existing
    ? await supabase.from('onboarding_state').update(record).eq('user_id', user.id)
    : await supabase.from('onboarding_state').insert({ user_id: user.id, ...record })
  if (write.error) {
    if (schemaMissing(write.error)) return NextResponse.json({ error: 'Getting started is not ready yet. The onboarding table still needs to be added.' }, { status: 503 })
    return NextResponse.json({ error: 'Could not save that.' }, { status: 400 })
  }
  return NextResponse.json({ ok: true })
}
