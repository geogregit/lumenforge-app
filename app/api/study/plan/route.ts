import { handleStudyPlan } from '@/lib/server/study-handler'

export async function POST(request: Request) {
  return handleStudyPlan(request)
}
