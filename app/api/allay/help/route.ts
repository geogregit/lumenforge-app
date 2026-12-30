import { currentUser } from '@/lib/access'
import { ALLAY_HELP_SYSTEM, demoAllayHelpReply, scrubAllayText } from '@/lib/allay-help'
import { chatReply, hasOpenAI } from '@/lib/server/allay-openai'

type HelpTurn = { role: 'you' | 'allay'; text: string }

function historyOf(value: unknown): HelpTurn[] {
  if (!Array.isArray(value)) return []
  return value.slice(-8).map((item) => {
    const turn = item && typeof item === 'object' ? (item as Record<string, unknown>) : {}
    return {
      role: (turn.role === 'you' ? 'you' : 'allay') as HelpTurn['role'],
      text: scrubAllayText(turn.text, 500),
    }
  }).filter((turn) => turn.text)
}

export async function POST(request: Request) {
  try {
    const { user } = await currentUser()
    if (!user) return Response.json({ error: 'sign_in' }, { status: 401 })
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>
    const message = scrubAllayText(body.message, 800)
    const title = scrubAllayText(body.title, 80)
    const summary = scrubAllayText(body.summary, 500)
    const view = scrubAllayText(body.view, 40) || 'dashboard'
    if (message.length < 2) return Response.json({ error: 'empty' }, { status: 400 })
    if (!hasOpenAI()) return Response.json({ mode: 'demo', reply: demoAllayHelpReply({ title, message }) })
    const reply = scrubAllayText(
      await chatReply(
        ALLAY_HELP_SYSTEM,
        JSON.stringify({ view, title, summary, history: historyOf(body.history), message }),
      ),
      700,
    )
    if (!reply) return Response.json({ reply: demoAllayHelpReply({ title, message }), mode: 'demo' })
    return Response.json({ mode: 'live', reply })
  } catch {
    return Response.json({ reply: "I'm Allay. I can help with the ALLAYABODE dashboard pages." })
  }
}
