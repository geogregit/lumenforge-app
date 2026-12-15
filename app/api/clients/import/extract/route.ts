import os from 'node:os'
import path from 'node:path'
import { NextResponse } from 'next/server'
import { currentUser } from '@/lib/access'
import { extractClientsFromText } from '@/lib/import-clients'

export async function POST(request: Request) {
  const { supabase, user } = await currentUser()
  if (!user) return NextResponse.json({ error: 'Sign in to continue.' }, { status: 401 })
  const form = await request.formData()
  const workspaceId = String(form.get('workspaceId') || '')
  const { data: member } = await supabase.from('workspace_members').select('role').eq('workspace_id', workspaceId).eq('user_id', user.id).maybeSingle()
  const { data: profile } = await supabase.from('profiles').select('is_platform_owner').eq('id', user.id).maybeSingle()
  if (!member && !profile?.is_platform_owner) {
    return NextResponse.json({ error: 'You cannot import clients for this business.' }, { status: 403 })
  }

  const file = form.get('file')
  const pasted = String(form.get('text') || '')
  if (pasted.trim()) {
    return NextResponse.json({ clients: extractClientsFromText(pasted) })
  }
  if (!(file instanceof File)) return NextResponse.json({ error: 'Choose a file or paste some text.' }, { status: 400 })

  const name = file.name.toLowerCase()
  const bytes = new Uint8Array(await file.arrayBuffer())
  let text = ''
  try {
    if (name.endsWith('.docx')) text = await docxText(bytes)
    else if (name.endsWith('.pdf')) text = await pdfText(bytes)
    else if (/\.(png|jpe?g|webp|gif|bmp|tif)$/.test(name)) text = await imageText(bytes)
    else return NextResponse.json({ error: 'Use a spreadsheet, PDF, Word document, or image.' }, { status: 400 })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Could not read that file.'
    return NextResponse.json({ error: message }, { status: 400 })
  }
  if (!text.trim()) {
    return NextResponse.json({ error: 'No text was found. If this is a scanned PDF, upload a photo of the page instead.' }, { status: 400 })
  }
  return NextResponse.json({ clients: extractClientsFromText(text), textPreview: text.slice(0, 1500) })
}

async function docxText(bytes: Uint8Array) {
  const JSZip = (await import('jszip')).default
  const zip = await JSZip.loadAsync(bytes)
  const xml = await zip.file('word/document.xml')?.async('string')
  if (!xml) throw new Error('That Word file has no readable text.')
  return xml.replace(/<w:p[^>]*>/g, '\n').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+\n/g, '\n')
}

async function pdfText(bytes: Uint8Array) {
  const { extractText, getDocumentProxy } = await import('unpdf')
  const pdf = await getDocumentProxy(bytes)
  const result = await extractText(pdf, { mergePages: true })
  const text = Array.isArray(result.text) ? result.text.join('\n') : result.text
  return text || ''
}

async function imageText(bytes: Uint8Array) {
  const { createWorker } = await import('tesseract.js')
  const workerPath = path.join(process.cwd(), 'node_modules/tesseract.js/src/worker-script/node/index.js')
  const worker = await createWorker('eng', 1, {
    workerPath,
    cachePath: path.join(os.tmpdir(), 'allay-tesseract'),
  })
  try {
    const recognized = await Promise.race([
      worker.recognize(Buffer.from(bytes)),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('Reading that photo took too long. Try a clearer picture.')), 45000)),
    ])
    return recognized.data.text || ''
  } finally {
    await worker.terminate()
  }
}
