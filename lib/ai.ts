export const AI_OFF_MESSAGE = "AI rewrite isn't turned on yet."

export function buildRewritePrompt(draft: string, examples: string[]) {
  const samples = examples
    .map((example) => example.trim())
    .filter(Boolean)
    .slice(0, 4)
    .map((example, index) => `Example ${index + 1}:\n${example.slice(0, 1800)}`)
  const system = [
    'You rewrite a visit note so it matches the author\'s usual structure, tone, and phrasing.',
    'The examples are style samples from this same author only.',
    'Do not invent facts, names, dates, measurements, diagnoses, or any detail that is not in the draft.',
    'If the draft is short, keep the rewrite short.',
    'Do not copy names, addresses, phone numbers, or email addresses from the examples unless those details already appear in the draft.',
    'Return only the rewritten note.',
  ].join(' ')
  const user = `${samples.length ? `Style examples:\n${samples.join('\n\n')}\n\n` : ''}Draft:\n${draft.slice(0, 8000)}`
  return { system, user }
}

type FetchLike = (url: string, init?: RequestInit) => Promise<Response>

export async function rewriteDraft(draft: string, examples: string[], fetchImpl: FetchLike = fetch) {
  const apiKey = process.env.AI_API_KEY?.trim() || ''
  if (!apiKey) return { ok: false as const, error: AI_OFF_MESSAGE }
  const provider = (process.env.AI_PROVIDER || 'openai').trim().toLowerCase()
  const model = process.env.AI_MODEL?.trim() || ''
  const baseUrl = (process.env.AI_BASE_URL || '').trim().replace(/\/$/, '')
  const prompt = buildRewritePrompt(draft, examples)

  try {
    if (provider === 'anthropic') {
      const response = await fetchImpl('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: model || 'claude-haiku-4-5',
          max_tokens: 1200,
          system: prompt.system,
          messages: [{ role: 'user', content: prompt.user }],
        }),
      })
      if (!response.ok) return { ok: false as const, error: 'The rewrite could not be completed. You can still save the note as you wrote it.' }
      const data = await response.json() as { content?: { text?: string }[] }
      const text = (data.content || []).map((part) => part.text || '').join('').trim()
      if (!text) return { ok: false as const, error: 'The rewrite came back empty. You can still save the note as you wrote it.' }
      return { ok: true as const, text }
    }

    const root = baseUrl || 'https://api.openai.com/v1'
    const response = await fetchImpl(`${root}/chat/completions`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: model || 'gpt-6-luna',
        reasoning_effort: 'none',
        temperature: 0.2,
        messages: [
          { role: 'system', content: prompt.system },
          { role: 'user', content: prompt.user },
        ],
      }),
    })
    if (!response.ok) return { ok: false as const, error: 'The rewrite could not be completed. You can still save the note as you wrote it.' }
    const data = await response.json() as { choices?: { message?: { content?: string } }[] }
    const text = String(data.choices?.[0]?.message?.content || '').trim()
    if (!text) return { ok: false as const, error: 'The rewrite came back empty. You can still save the note as you wrote it.' }
    return { ok: true as const, text }
  } catch {
    return { ok: false as const, error: 'The rewrite could not be completed. You can still save the note as you wrote it.' }
  }
}
