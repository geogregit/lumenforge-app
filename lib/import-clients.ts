import { composeAddress, isValidZip } from '@/lib/address'

export const IMPORT_FIELDS = ['name', 'first', 'last', 'email', 'phone', 'street', 'city', 'state', 'zip', 'address'] as const
export type ImportField = (typeof IMPORT_FIELDS)[number]

const SYNONYMS: Record<ImportField, string[]> = {
  name: ['name', 'full name', 'client name', 'customer', 'customer name', 'contact', 'contact name'],
  first: ['first', 'first name', 'given', 'given name', 'fname'],
  last: ['last', 'last name', 'surname', 'family', 'family name', 'lname'],
  email: ['email', 'e-mail', 'e mail', 'email address', 'mail'],
  phone: ['phone', 'phone number', 'mobile', 'mobile phone', 'cell', 'cell phone', 'telephone', 'tel'],
  street: ['street', 'street address', 'address 1', 'address1', 'addr1', 'line 1'],
  city: ['city', 'town'],
  state: ['state', 'st', 'province', 'region'],
  zip: ['zip', 'zip code', 'zipcode', 'postal', 'postal code', 'postcode', 'post code'],
  address: ['address', 'full address', 'mailing address', 'location'],
}

export type DraftClient = {
  name: string
  email: string
  phone: string
  street: string
  city: string
  state: string
  zip: string
  address: string
}

export type ReviewRow = DraftClient & {
  issues: string[]
  duplicateId: string | null
  action: 'add' | 'update' | 'skip'
}

export function normalizeHeader(value: string) {
  return value.toLowerCase().replace(/[_/]+/g, ' ').replace(/[^a-z0-9+ ]+/g, ' ').replace(/\s+/g, ' ').trim()
}

export function guessMapping(headers: string[]): Record<number, ImportField | ''> {
  const used = new Set<ImportField>()
  const mapping: Record<number, ImportField | ''> = {}
  headers.forEach((header, index) => {
    const normal = normalizeHeader(header)
    let best: ImportField | '' = ''
    let bestScore = 0
    for (const field of IMPORT_FIELDS) {
      if (used.has(field)) continue
      for (const synonym of SYNONYMS[field]) {
        const score = normal === synonym ? 3 : normal.includes(synonym) ? 2 : synonym.includes(normal) && normal.length > 2 ? 1 : 0
        if (score > bestScore) {
          best = field
          bestScore = score
        }
      }
    }
    if (best && bestScore > 0) {
      // "address" should not steal a column already better as street.
      if (best === 'address' && /street|address 1|line 1/.test(normal)) best = 'street'
      used.add(best)
      mapping[index] = best
    } else {
      mapping[index] = ''
    }
  })
  return mapping
}

export function rowsFromSheet(headers: string[], data: string[][], mapping: Record<number, ImportField | ''>): DraftClient[] {
  return data
    .map((cells) => {
      const picked: Partial<Record<ImportField, string>> = {}
      cells.forEach((cell, index) => {
        const field = mapping[index]
        if (field) picked[field] = String(cell ?? '').trim()
      })
      const name = (picked.name || [picked.first, picked.last].filter(Boolean).join(' ')).trim()
      const street = picked.street || ''
      const city = picked.city || ''
      const state = (picked.state || '').toUpperCase()
      const zip = picked.zip || ''
      const address = street || city || state || zip ? '' : (picked.address || '')
      return { name, email: picked.email || '', phone: picked.phone || '', street, city, state, zip, address }
    })
    .filter((row) => Object.values(row).some(Boolean))
}

export function normalizePhone(value: string) {
  const digits = value.replace(/\D/g, '')
  if (digits.length === 11 && digits.startsWith('1')) return digits.slice(1)
  return digits
}

export function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
}

export function reviewRows(drafts: DraftClient[], existing: { ID: string; email?: string | null; phone?: string | null }[]): ReviewRow[] {
  const byEmail = new Map<string, string>()
  const byPhone = new Map<string, string>()
  for (const client of existing) {
    if (client.email) byEmail.set(client.email.trim().toLowerCase(), client.ID)
    const phone = normalizePhone(client.phone || '')
    if (phone.length >= 7) byPhone.set(phone, client.ID)
  }
  return drafts.map((draft) => {
    const issues: string[] = []
    if (!draft.name.trim()) issues.push('Missing name')
    if (draft.email && !isValidEmail(draft.email)) issues.push('Invalid email')
    if (draft.zip && !isValidZip(draft.zip)) issues.push('Invalid ZIP')
    const duplicateId = byEmail.get(draft.email.trim().toLowerCase()) || byPhone.get(normalizePhone(draft.phone)) || null
    if (duplicateId) issues.push('Possible duplicate')
    const action: ReviewRow['action'] = !draft.name.trim() || (draft.email && !isValidEmail(draft.email)) ? 'skip' : duplicateId ? 'skip' : 'add'
    return { ...draft, issues, duplicateId, action }
  })
}

export function extractClientsFromText(text: string): DraftClient[] {
  const named = text.split(/\n(?=\s*(?:name|client|full name)\s*[:\-])/i).map((block) => block.trim()).filter(Boolean)
  if (named.length > 1) {
    return named.map(chunkToClient).filter((row) => row.name || row.email || row.phone)
  }
  const blocks = text.split(/\n\s*\n/).map((block) => block.trim()).filter(Boolean)
  const chunks: string[] = []
  for (const block of blocks) {
    if (chunks.length > 0 && isContinuation(block)) chunks[chunks.length - 1] += `\n${block}`
    else chunks.push(block)
  }
  const drafts = chunks.map(chunkToClient).filter((row) => row.name || row.email || row.phone)
  if (drafts.length > 0) return drafts
  const single = chunkToClient(text)
  return single.name || single.email || single.phone ? [single] : []
}

function isContinuation(block: string) {
  const first = block.split('\n')[0].trim()
  if (/^(street|street address|address|city|town|state|zip|zip code|postal|phone|mobile|cell|e-?mail|email)\s*[:\-]/i.test(first)) return true
  const oneLine = block.split('\n').length === 1
  if (oneLine && /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(first)) return true
  if (oneLine && /^(?:\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}$/.test(first)) return true
  return false
}

function chunkToClient(chunk: string): DraftClient {
  const labeled = (labels: string[]) => {
    const pattern = new RegExp(`(?:^|\\n)\\s*(?:${labels.join('|')})\\s*[:\\-]\\s*(.+)`, 'i')
    return chunk.match(pattern)?.[1]?.trim() || ''
  }
  const email = chunk.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0] || labeled(['e-?mail'])
  const phone = chunk.match(/(?:\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/)?.[0] || labeled(['phone', 'mobile', 'cell'])
  const zipLabel = labeled(['zip', 'zip code', 'postal code', 'postal'])
  const stateLabel = labeled(['state', 'province'])
  const city = labeled(['city', 'town'])
  const street = labeled(['street', 'street address'])
  const singleAddress = labeled(['full address', 'mailing address', 'address'])
  let zip = zipLabel || (singleAddress ? '' : chunk.match(/\b\d{5}(?:-\d{4})?\b/)?.[0] || '')
  let state = stateLabel || (singleAddress ? '' : chunk.match(/\b([A-Z]{2})\s+\d{5}\b/)?.[1] || '')
  let name = labeled(['name', 'client', 'full name'])
  if (!name) {
    const line = chunk.split('\n').map((item) => item.trim()).find((item) => item && !item.includes('@') && !/\d{3}/.test(item))
    name = line || ''
  }
  let address = street || city || state || zip ? '' : singleAddress
  if (!street && !city && !stateLabel && !zipLabel && !singleAddress) {
    const leftover = chunk.split('\n').map((item) => item.trim()).find((line) =>
      line &&
      line !== name &&
      !line.includes('@') &&
      !/^(?:name|client|full name|e-?mail|email|phone|mobile|cell|street|city|town|state|zip|postal)\b/i.test(line) &&
      !/^(?:\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}$/.test(line) &&
      (/\d/.test(line) || line.includes(','))
    )
    if (leftover) {
      address = leftover
      state = ''
      zip = ''
    }
  }
  return {
    name: name.replace(/^(?:name|client|full name)\s*[:\-]\s*/i, '').trim(),
    email,
    phone,
    street,
    city,
    state: state.slice(0, 2).toUpperCase(),
    zip,
    address,
  }
}

export function clientRecord(row: DraftClient, workspaceId: string, userId?: string) {
  const address = row.street || row.city || row.state || row.zip
    ? composeAddress(row.street, row.city, row.state, row.zip)
    : row.address
  return {
    name: row.name.trim(),
    email: row.email.trim(),
    phone: row.phone.trim(),
    street: row.street.trim() || null,
    city: row.city.trim() || null,
    state: row.state.trim() || null,
    zip: row.zip.trim() || null,
    address,
    workspace_id: workspaceId,
    user_ID: userId || null,
  }
}
