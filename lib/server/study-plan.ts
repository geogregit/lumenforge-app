import {
  STUDY_PLAN_MAX_TOKENS,
  cleanStudyTopic,
  isNoCreditError,
  parseStudyPlan,
  type StudyPlan,
} from '../study.ts'

const TEXT_MODEL = 'gpt-6-luna'
const CHAT_URL = 'https://api.openai.com/v1/chat/completions'

type FetchLike = typeof fetch

export class StudyModelError extends Error {
  status?: number
  code?: string
  constructor(message: string, status?: number, code?: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

export function studyPlanPrompt(topic: string) {
  return {
    system: [
      'You write a short study plan as JSON only.',
      'Return {"lessons":[{"title":"...","summary":"...","narration":"..."}]} with 3 to 5 lessons.',
      'Each narration is spoken text under 700 characters, clear and factual.',
      'Do not mention videos, images, or sign-in.',
      'Do not include markdown.',
    ].join(' '),
    user: `Topic, certification, or interview goal: ${topic}`,
  }
}

export async function generateStudyPlan(
  topicInput: unknown,
  options: { fetchImpl?: FetchLike; apiKey?: string; mock?: boolean } = {},
): Promise<StudyPlan> {
  const topic = cleanStudyTopic(topicInput)
  if (topic.length < 2) throw new StudyModelError('empty_topic', 400)
  if (options.mock || process.env.STUDY_PLAN_MOCK === '1') {
    return mockStudyPlan(topic)
  }
  const apiKey = (options.apiKey ?? process.env.OPENAI_API_KEY ?? '').trim()
  if (!apiKey) throw new StudyModelError('no_key', 502, 'no_key')
  const prompt = studyPlanPrompt(topic)
  const fetchImpl = options.fetchImpl ?? fetch
  const response = await fetchImpl(CHAT_URL, {
    method: 'POST',
    headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      model: TEXT_MODEL,
      reasoning_effort: 'none',
      temperature: 0.3,
      max_completion_tokens: STUDY_PLAN_MAX_TOKENS,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: prompt.system },
        { role: 'user', content: prompt.user },
      ],
    }),
    signal: AbortSignal.timeout(20_000),
  })
  if (!response.ok) {
    let code = ''
    let message = 'model_unavailable'
    try {
      const payload = await response.json() as { error?: { code?: string; message?: string } }
      code = payload.error?.code || ''
      message = payload.error?.message || message
    } catch {
      /* body was not JSON */
    }
    throw new StudyModelError(message, response.status, code)
  }
  const payload = await response.json() as { choices?: { message?: { content?: string } }[] }
  const plan = parseStudyPlan(payload.choices?.[0]?.message?.content ?? '', topic)
  if (!plan) throw new StudyModelError('bad_plan', 502)
  return plan
}

export function mockStudyPlan(topic: string): StudyPlan {
  return {
    topic,
    lessons: [
      {
        title: 'What this goal covers',
        summary: 'A short map of the topic and the words you will hear again.',
        narration: `This first lesson introduces ${topic}. Listen for the main idea, the key terms, and how the pieces fit together.`,
      },
      {
        title: 'Core ideas',
        summary: 'The facts and steps that show up most often.',
        narration: `The core of ${topic} is a small set of ideas you can explain in your own words. Repeat each idea once, then give one example.`,
      },
      {
        title: 'Practice check',
        summary: 'A quick way to see what you remember.',
        narration: `Close with a practice check for ${topic}. Say the goal, list three points, and name one question you still want to review.`,
      },
    ],
  }
}

export { isNoCreditError }
