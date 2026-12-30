'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase'
import { useWorkspace } from '@/components/WorkspaceProvider'
import {
  IMPORT_FIELDS,
  extractClientsFromText,
  guessMapping,
  reviewRows,
  rowsFromSheet,
  clientRecord,
  type DraftClient,
  type ImportField,
  type ReviewRow,
} from '@/lib/import-clients'

type Step = 'source' | 'map' | 'review' | 'done'

export default function ImportClients() {
  const { workspace, loading } = useWorkspace()
  const supabase = createClient()
  const [step, setStep] = useState<Step>('source')
  const [headers, setHeaders] = useState<string[]>([])
  const [grid, setGrid] = useState<string[][]>([])
  const [mapping, setMapping] = useState<Record<number, ImportField | ''>>({})
  const [rows, setRows] = useState<ReviewRow[]>([])
  const [status, setStatus] = useState('')
  const [paste, setPaste] = useState('')
  const [pasteMode, setPasteMode] = useState<'sheet' | 'notes'>('sheet')
  const [summary, setSummary] = useState({ added: 0, updated: 0, skipped: 0 })
  const [existing, setExisting] = useState<{ ID: string; email?: string | null; phone?: string | null }[]>([])

  const preview = useMemo(() => rowsFromSheet(headers, grid, mapping).slice(0, 3), [headers, grid, mapping])

  async function onFile(file: File) {
    setStatus('')
    const name = file.name.toLowerCase()
    if (/\.(xlsx|xls|csv)$/.test(name)) {
      const XLSX = await import('xlsx')
      const book = XLSX.read(await file.arrayBuffer(), { type: 'array' })
      const sheet = book.Sheets[book.SheetNames[0]]
      const table = XLSX.utils.sheet_to_json<(string | number | null)[]>(sheet, { header: 1, raw: false, defval: '' })
      const head = (table[0] || []).map((cell) => String(cell))
      const body = table.slice(1).map((line) => line.map((cell) => String(cell ?? '')))
      setHeaders(head)
      setGrid(body)
      setMapping(guessMapping(head))
      setStep('map')
      return
    }
    setStatus('Reading the file…')
    const body = new FormData()
    body.set('file', file)
    body.set('workspaceId', workspace?.id || '')
    const response = await fetch('/api/clients/import/extract', { method: 'POST', body })
    const data = await response.json()
    if (!response.ok) {
      setStatus(data.error || 'Could not read that file.')
      return
    }
    if (!data.clients?.length) {
      setStatus('No clients were found in that file.')
      return
    }
    setStatus('')
    await openReview(data.clients)
  }

  async function usePaste() {
    if (pasteMode === 'notes') {
      await openReview(extractClientsFromText(paste))
      return
    }
    const lines = paste.split(/\r?\n/).filter((line) => line.trim())
    const delimiter = paste.includes('\t') ? '\t' : ','
    const table = lines.map((line) => line.split(delimiter).map((cell) => cell.trim()))
    const head = table[0] || []
    setHeaders(head)
    setGrid(table.slice(1))
    setMapping(guessMapping(head))
    setStep('map')
  }

  async function openReview(drafts: DraftClient[]) {
    const { data } = await supabase.from('Clients').select('ID, email, phone').eq('workspace_id', workspace?.id)
    const known = data || []
    setExisting(known)
    setRows(reviewRows(drafts, known))
    setStep('review')
  }

  function updateRow(index: number, patch: Partial<ReviewRow>) {
    setRows((current) => current.map((row, i) => {
      if (i !== index) return row
      const next = { ...row, ...patch }
      if ('action' in patch) return next
      const reviewed = reviewRows([next], existing)[0]
      return { ...next, issues: reviewed.issues, duplicateId: reviewed.duplicateId, action: reviewed.action }
    }))
  }

  async function save() {
    if (!workspace?.id) return
    setStatus('Saving…')
    const { data: userData } = await supabase.auth.getUser()
    let added = 0
    let updated = 0
    let skipped = 0
    for (const row of rows) {
      if (row.action === 'skip' || !row.name.trim()) {
        skipped += 1
        continue
      }
      const record = clientRecord(row, workspace.id, userData.user?.id)
      if (row.action === 'update' && row.duplicateId) {
        const { error } = await supabase.from('Clients').update(record).eq('ID', row.duplicateId)
        if (error) skipped += 1
        else updated += 1
      } else {
        const { error } = await supabase.from('Clients').insert(record)
        if (error) skipped += 1
        else added += 1
      }
    }
    setSummary({ added, updated, skipped })
    setStep('done')
    setStatus('')
  }

  if (loading) return <p className="p-8 text-[#8ba7c7]">Loading…</p>
  if (!workspace) return <p className="p-8">Choose a business first.</p>

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <Link href="/clients" className="text-sm text-brand">← Clients</Link>
      <h1 className="mt-2 font-sans text-3xl text-ink">Import clients</h1>
      <p className="mt-2 text-[#8ba7c7]">Bring in a spreadsheet, a document, or pasted text. Nothing is saved until you confirm the review.</p>
      {status && <p className="mt-4 rounded-xl bg-[rgba(8,18,34,0.82)] px-4 py-3 text-sm">{status}</p>}

      {step === 'source' && (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <label className="rounded-2xl border border-dashed border-[rgba(56,189,248,0.28)] bg-[rgba(8,18,34,0.82)] p-6">
            <span className="font-medium text-ink">Upload a file</span>
            <p className="mt-1 text-sm text-[#8ba7c7]">Excel, CSV, PDF, Word, or a photo.</p>
            <input className="mt-4 block text-sm" type="file" accept=".xlsx,.xls,.csv,.pdf,.docx,.png,.jpg,.jpeg,.webp,.gif,.txt" onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
          </label>
          <div className="rounded-2xl border border-[rgba(56,189,248,0.28)] bg-[rgba(8,18,34,0.82)] p-6">
            <div className="flex gap-2 text-sm">
              <button type="button" className={pasteMode === 'sheet' ? 'rounded-full bg-brand px-3 py-1 text-brand-foreground' : 'rounded-full border px-3 py-1'} onClick={() => setPasteMode('sheet')}>Spreadsheet</button>
              <button type="button" className={pasteMode === 'notes' ? 'rounded-full bg-brand px-3 py-1 text-brand-foreground' : 'rounded-full border px-3 py-1'} onClick={() => setPasteMode('notes')}>Notes</button>
            </div>
            <textarea value={paste} onChange={(e) => setPaste(e.target.value)} rows={8} placeholder={pasteMode === 'sheet' ? 'Name,Email,Phone\nAda Lovelace,ada@example.com,555-0100' : 'Name: Ada Lovelace\nEmail: ada@example.com'} className="mt-3 w-full rounded-lg border p-3 text-sm" />
            <button type="button" className="mt-3 rounded-lg bg-brand px-4 py-2 text-sm text-brand-foreground" onClick={usePaste}>Continue</button>
          </div>
        </div>
      )}

      {step === 'map' && (
        <div className="mt-6 rounded-2xl bg-[rgba(8,18,34,0.82)] p-6 shadow-sm">
          <h2 className="text-lg font-semibold">Match the columns</h2>
          <p className="mt-1 text-sm text-[#8ba7c7]">Headings were guessed. Change any that are wrong.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {headers.map((header, index) => (
              <label key={`${header}-${index}`} className="text-sm">
                {header || `Column ${index + 1}`}
                <select className="mt-1 w-full rounded border p-2" value={mapping[index] || ''} onChange={(e) => setMapping({ ...mapping, [index]: e.target.value as ImportField | '' })}>
                  <option value="">Ignore</option>
                  {IMPORT_FIELDS.map((field) => <option key={field} value={field}>{field}</option>)}
                </select>
              </label>
            ))}
          </div>
          <p className="mt-4 text-sm text-[#8ba7c7]">Preview: {preview.map((row) => row.name || row.email || 'row').join(', ') || 'No rows'}</p>
          <button type="button" className="mt-4 rounded-lg bg-brand px-4 py-2 text-sm text-brand-foreground" onClick={() => openReview(rowsFromSheet(headers, grid, mapping))}>Review {grid.length} rows</button>
        </div>
      )}

      {step === 'review' && (
        <div className="mt-6">
          <div className="overflow-x-auto rounded-2xl bg-[rgba(8,18,34,0.82)] shadow-sm">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-[rgba(8,18,34,0.82)] text-[#8ba7c7]">
                <tr>{['Name', 'Email', 'Phone', 'Street', 'City', 'State', 'ZIP', 'Notes', ''].map((heading) => <th key={heading} className="px-3 py-2 font-medium">{heading}</th>)}</tr>
              </thead>
              <tbody>
                {rows.map((row, index) => (
                  <tr key={index} className="border-t align-top">
                    {(['name', 'email', 'phone', 'street', 'city', 'state', 'zip'] as const).map((field) => (
                      <td key={field} className="px-2 py-2">
                        <input className="w-32 rounded border px-2 py-1" value={row[field]} onChange={(e) => updateRow(index, { [field]: e.target.value })} />
                      </td>
                    ))}
                    <td className="px-2 py-2 text-xs text-[#8ba7c7]">
                      {row.issues.map((issue) => <div key={issue} className={issue.includes('duplicate') ? 'text-amber-700' : 'text-red-600'}>{issue}</div>)}
                      <select className="mt-1 rounded border px-1 py-1" value={row.action} onChange={(e) => updateRow(index, { action: e.target.value as ReviewRow['action'] })}>
                        <option value="add">Add</option>
                        <option value="skip">Skip</option>
                        {row.duplicateId && <option value="update">Update existing</option>}
                      </select>
                    </td>
                    <td className="px-2 py-2"><button type="button" className="text-red-600" onClick={() => setRows(rows.filter((_, i) => i !== index))}>Remove</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button type="button" className="mt-4 rounded-lg bg-brand px-4 py-2 text-sm text-brand-foreground" onClick={save}>Save confirmed rows</button>
        </div>
      )}

      {step === 'done' && (
        <div className="mt-6 rounded-2xl bg-[rgba(8,18,34,0.82)] p-6 shadow-sm">
          <h2 className="text-lg font-semibold">Import finished</h2>
          <p className="mt-2 text-[#8ba7c7]">{summary.added} added, {summary.updated} updated, {summary.skipped} skipped.</p>
          <Link href="/clients" className="mt-4 inline-block rounded-lg bg-brand px-4 py-2 text-sm text-brand-foreground">Back to clients</Link>
        </div>
      )}
    </div>
  )
}
