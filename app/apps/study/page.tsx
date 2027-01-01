import type { Metadata } from 'next'
import StudyPage from '@/components/StudyPage'

export const metadata: Metadata = {
  title: 'Narrated study lessons | ALLAYABODE',
  description: 'Turn a topic, certification, or interview goal into a short study plan with narration.',
  robots: { index: true, follow: true },
}

export default function PublicStudyPage() {
  return <StudyPage />
}
