import Link from 'next/link'
import { Suspense } from 'react'
import LoginForm from './LoginForm'

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas p-4">
      <div className="flex flex-1 items-center justify-center">
        <Suspense fallback={null}>
          <LoginForm />
        </Suspense>
      </div>
      <footer className="pb-2 text-center text-sm text-stone-600">
        <Link href="/privacy" className="underline decoration-stone-300 underline-offset-4 hover:text-ink">Privacy Policy</Link>
        <span className="px-2 text-stone-400" aria-hidden="true">·</span>
        <Link href="/terms" className="underline decoration-stone-300 underline-offset-4 hover:text-ink">Terms</Link>
      </footer>
    </div>
  )
}
