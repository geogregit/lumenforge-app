type FetchLike = typeof fetch

const ALLAY_TTS_MAX_BODY = 8_000
const ALLAY_TTS_MAX_CHARS = 1400

export async function handleTtsRequest(
  request: Request,
  options: {
    openaiKey?: string
    fetchImpl?: FetchLike
    synthesize?: (text: string, language: string, fetchImpl?: FetchLike) => Promise<ArrayBuffer>
  },
): Promise<Response> {
  try {
    const key = (options.openaiKey ?? process.env.OPENAI_API_KEY ?? '').trim()
    if (!key) return Response.json({ error: 'unavailable' }, { status: 502 })
    const raw = await request.text()
    if (raw.length > ALLAY_TTS_MAX_BODY) return Response.json({ error: 'too_large' }, { status: 413 })
    let body: { text?: unknown; language?: unknown } = {}
    try {
      body = JSON.parse(raw) as { text?: unknown; language?: unknown }
    } catch {
      return Response.json({ error: 'bad_json' }, { status: 400 })
    }
    const text = String(body.text ?? '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, ALLAY_TTS_MAX_CHARS)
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
  } catch (error) {
    const details = error && typeof error === 'object' ? error as { status?: unknown; code?: unknown; message?: unknown } : {}
    const message = typeof details.message === 'string' ? details.message : 'tts_unavailable'
    console.warn('[Allay speech] /api/tts failed', {
      status: typeof details.status === 'number' ? details.status : 502,
      code: typeof details.code === 'string' ? details.code : 'tts_unavailable',
      message: message.replace(/sk-[A-Za-z0-9_-]+/g, '[redacted]').replace(/Bearer\s+\S+/gi, 'Bearer [redacted]').slice(0, 400),
    })
    return Response.json({ error: 'unavailable' }, { status: 502 })
  }
}
