import Link from 'next/link'
import { business } from '@/config/business'

const linkClass = 'underline decoration-[rgba(56,189,248,0.28)] underline-offset-4 hover:text-ink'

export default function PublicFooter() {
  return (
    <footer className="mt-auto border-t border-[rgba(56,189,248,0.28)] px-4 py-4 text-center text-sm text-[#8ba7c7]">
      <p>
        © 2026 {business.legalName}
        <span aria-hidden="true"> · </span>
        <Link href="/privacy" className={linkClass}>Privacy Policy</Link>
        <span aria-hidden="true"> · </span>
        <Link href="/terms" className={linkClass}>Terms of Service</Link>
        <span aria-hidden="true"> · </span>
        <Link href="/sms-consent" className={linkClass}>SMS Terms</Link>
        <span aria-hidden="true"> · </span>
        <a href={`mailto:${business.contactEmail}`} className={linkClass}>Contact</a>
      </p>
    </footer>
  )
}
