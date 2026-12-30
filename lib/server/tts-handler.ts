type FetchLike = typeof fetch

export async function handleTtsRequest(
  request: Request,
  options: {
    signedIn: boolean
    openaiKey?: string
    fetchImpl?: FetchLike
    synthesize?: (text: string, language: string, fetchImpl?: FetchLike) => Promise<ArrayBuffer>
  },
): Promise<Response> {
  try {
    if (!options.signedIn) return Response.json({ error: 'sign_in' }, { status: 401 })
    const key = (options.openaiKey ?? process.env.OPENAI_API_KEY ?? '').trim()
    if (!key) return Response.json({ error: 'unavailable' }, { status: 502 })
    const body = (await request.json().catch(() => ({}))) as { text?: unknown; language?: unknown }
    const text = String(body.text ?? '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 1400)
    if (text.length < 2) return Response.json({ error: 'empty' }, { status: 400 })
    const language = typeof body.language === 'string' ? body.language : 'English'
    const synthesize = options.synthesize
    if (!synthesize) return Response.json({ error: 'unavailable' }, { status: 502 })
    const audio = await synthesize(text, language, options.fetchImpl)
    return new Response(Buffer.from(audio), {
      headers: {
        'content-type': 'audio/mpeg',
        'cache-control': 'private, max-age=86400',
      },
    })
  } catch {
    return Response.json({ error: 'unavailable' }, { status: 502 })
  }
}
