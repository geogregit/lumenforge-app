import { currentUser } from '@/lib/access'
import { ALLAY_GUEST_HELP_SYSTEM, ALLAY_HELP_SYSTEM, demoAllayHelpReply, scrubAllayText } from '@/lib/allay-help'
import { chatReply, hasOpenAI } from '@/lib/server/allay-openai'
import { allowPaid, rejectCrossSite } from '@/lib/server/allay-guard'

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
    const blocked = rejectCrossSite(request)
    if (blocked) return blocked
    if (!allowPaid(request, 'allay')) return Response.json({ error: 'slow_down' }, { status: 429 })
    const { user } = await currentUser()
    const signedIn = Boolean(user)
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>
    const message = scrubAllayText(body.message, 800)
    const title = signedIn ? scrubAllayText(body.title, 80) : 'ALLAYABODE'
    const summary = signedIn ? scrubAllayText(body.summary, 500) : 'General app help for a signed-out visitor.'
    const view = signedIn ? scrubAllayText(body.view, 40) || 'dashboard' : 'signed-out'
    if (message.length < 2) return Response.json({ error: 'empty' }, { status: 400 })
    if (!hasOpenAI()) return Response.json({ mode: 'demo', reply: demoAllayHelpReply({ title, message, signedIn }) })
    const reply = scrubAllayText(
      await chatReply(
        signedIn ? ALLAY_HELP_SYSTEM : ALLAY_GUEST_HELP_SYSTEM,
        JSON.stringify({
          view,
          title,
          summary,
          history: signedIn ? historyOf(body.history) : [],
          message,
        }),
      ),
      700,
    )
    if (!reply) return Response.json({ reply: demoAllayHelpReply({ title, message, signedIn }), mode: 'demo' })
    return Response.json({ mode: 'live', reply })
  } catch {
    return Response.json({ reply: "I'm Allay. I can help with the ALLAYABODE app." })
  }
}
