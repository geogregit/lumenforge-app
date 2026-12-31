import { Suspense } from 'react'
import PublicFooter from '@/components/PublicFooter'
import LoginForm from './LoginForm'

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <div className="flex flex-1 items-center justify-center p-4">
        <Suspense fallback={null}>
          <LoginForm />
        </Suspense>
      </div>
      <PublicFooter />
    </div>
  )
}
