type InsertResult = { error: { message?: string } | null }
type InsertBuilder = {
  insert: (row: Record<string, unknown>) => PromiseLike<InsertResult>
}
type ContactDb = {
  from: (table: 'client_contacts') => InsertBuilder
}

export async function logClientContact(db: ContactDb, row: {
  workspace_id: string
  client_id: string
  user_id: string
  channel: 'email' | 'sms'
  status: 'sent' | 'failed' | 'opened'
}) {
  const first = await db.from('client_contacts').insert(row)
  if (!first.error) return { ok: true as const }
  if (/status/i.test(first.error.message || '')) {
    const { status, ...rest } = row
    void status
    const second = await db.from('client_contacts').insert(rest)
    return { ok: !second.error as boolean }
  }
  return { ok: false as const }
}
