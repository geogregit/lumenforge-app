export async function docxText(bytes: Uint8Array) {
  const JSZip = (await import('jszip')).default
  const zip = await JSZip.loadAsync(bytes)
  const xml = await zip.file('word/document.xml')?.async('string')
  if (!xml) throw new Error('That Word file has no readable text.')
  return xml.replace(/<w:p[^>]*>/g, '\n').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+\n/g, '\n')
}

export async function pdfText(bytes: Uint8Array) {
  const { extractText, getDocumentProxy } = await import('unpdf')
  const pdf = await getDocumentProxy(bytes)
  const result = await extractText(pdf, { mergePages: true })
  const text = Array.isArray(result.text) ? result.text.join('\n') : result.text
  return text || ''
}

export async function textFromClientFile(fileName: string, bytes: Uint8Array) {
  const name = fileName.toLowerCase()
  if (name.endsWith('.docx')) return docxText(bytes)
  if (name.endsWith('.pdf')) return pdfText(bytes)
  return ''
}
