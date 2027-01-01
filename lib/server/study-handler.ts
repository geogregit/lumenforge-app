import {
  STUDY_BREAK_MESSAGE,
  STUDY_LIMIT_MESSAGE,
  STUDY_NARRATION_MAX_CHARS,
  STUDY_WAIT_MESSAGE,
  cleanNarrationText,
  cleanStudyTopic,
} from '../study.ts'
import { consumeStudyQuota, rejectStudyRequest, withStudyCookie } from './study-guard.ts'
import { generateStudyPlan, isNoCreditError } from './study-plan.ts'

type Synthesize = (text: string, language: string) => Promise<ArrayBuffer>

export async function handleStudyPlan(request: Request): Promise<Response> {
  const blocked = rejectStudyRequest(request)
  if (blocked) return blocked

  let topic = ''
  try {
    const body = await request.json() as { topic?: unknown }
    topic = cleanStudyTopic(body.topic)
  } catch {
    return Response.json({ message: STUDY_LIMIT_MESSAGE }, { status: 400 })
  }
  if (topic.length < 2) return Response.json({ message: 'Enter a topic, certification, or interview goal.' }, { status: 400 })

  const quota = await consumeStudyQuota(request, 'plan')
  if (!quota.result.ok) {
    const message = quota.result.reason === 'burst' ? STUDY_WAIT_MESSAGE : STUDY_LIMIT_MESSAGE
    return withStudyCookie(Response.json({ message }, { status: 429 }), quota.cookieValue)
  }

  try {
    const plan = await generateStudyPlan(topic)
    return withStudyCookie(Response.json({ plan }), quota.cookieValue)
  } catch (error) {
    const message = isNoCreditError(error) ? STUDY_BREAK_MESSAGE : STUDY_LIMIT_MESSAGE
    return withStudyCookie(Response.json({ message }, { status: 503 }), quota.cookieValue)
  }
}

export async function handleStudyNarration(
  request: Request,
  synthesize: Synthesize,
): Promise<Response> {
  const blocked = rejectStudyRequest(request)
  if (blocked) return blocked

  let text = ''
  try {
    const raw = await request.text()
    if (raw.length > 4_000) return Response.json({ message: STUDY_LIMIT_MESSAGE }, { status: 413 })
    const body = JSON.parse(raw) as { text?: unknown }
    text = cleanNarrationText(body.text)
  } catch {
    return Response.json({ message: STUDY_LIMIT_MESSAGE }, { status: 400 })
  }
  if (text.length < 2) return Response.json({ message: STUDY_LIMIT_MESSAGE }, { status: 400 })
  if (text.length > STUDY_NARRATION_MAX_CHARS) return Response.json({ message: STUDY_LIMIT_MESSAGE }, { status: 400 })

  const quota = await consumeStudyQuota(request, 'narration')
  if (!quota.result.ok) {
    const message = quota.result.reason === 'burst' ? STUDY_WAIT_MESSAGE : STUDY_LIMIT_MESSAGE
    return withStudyCookie(Response.json({ message }, { status: 429 }), quota.cookieValue)
  }

  try {
    if (process.env.STUDY_PLAN_MOCK === '1') {
      return withStudyCookie(Response.json({ message: STUDY_BREAK_MESSAGE }, { status: 503 }), quota.cookieValue)
    }
    const audio = await synthesize(text, 'English')
    return withStudyCookie(new Response(Buffer.from(audio), {
      headers: {
        'content-type': 'audio/mpeg',
        'cache-control': 'no-store',
      },
    }), quota.cookieValue)
  } catch (error) {
    const message = isNoCreditError(error) ? STUDY_BREAK_MESSAGE : STUDY_LIMIT_MESSAGE
    return withStudyCookie(Response.json({ message }, { status: 503 }), quota.cookieValue)
  }
}
