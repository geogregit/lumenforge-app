export function normalizeSpeech(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function speechDiffersMaterially(input: string, transcript: string): boolean {
  const expected = normalizeSpeech(input)
  const heard = normalizeSpeech(transcript)
  if (!expected || !heard) return true
  return expected !== heard
}
