'use client'
import { createClient } from '@/lib/supabase'
import { business } from '@/config/business'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

export default function Settings() {
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [office, setOffice] = useState('')
  const [status, setStatus] = useState('')
  const [editing, setEditing] = useState(false)
  const [connected, setConnected] = useState<Record<string, boolean>>({})
  const supabase = createClient()
  const router = useRouter()

  useEffect(() => {
    loadProfile()
  }, [])

  async function loadProfile() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    setEmail(user.email || '')
    const { data } = await supabase.from('profiles').select('office_address, full_name').eq('id', user.id).single()
    if (data?.full_name) {
      const parts = data.full_name.split(' ')
      setFirstName(parts[0] || '')
      setLastName(parts.slice(1).join(' ') || '')
    }
    if (data?.office_address) setOffice(data.office_address)
  }

  async function saveProfile() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const fullName = `${firstName} ${lastName}`.trim()
    const { error } = await supabase.from('profiles').upsert({
      id: user.id,
      full_name: fullName,
      office_address: office
    })
    setStatus(error ? error.message : 'Saved')
    setEditing(false)
    setTimeout(() => setStatus(''), 3000)
  }

  async function endAllSessions() {
    await supabase.auth.signOut({ scope: 'global' })
    router.push('/login')
  }

  function connectApp(app: string) {
    const urls: Record<string, string> = {
      'Outlook': 'https://login.microsoftonline.com/',
      'Google Calendar': 'https://accounts.google.com/',
      'Slack': 'https://slack.com/signin',
      'Teams': 'https://login.microsoftonline.com/',
      'Zoom': 'https://zoom.us/signin'
    }
    window.open(urls[app] || 'https://www.office.com', '_blank')
    setConnected(prev => ({ ...prev, [app]: true }))
  }

  return (
    <div className="max-w-4xl mx-auto mt-10 p-6">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-semibold text-gray-900">Account</h1>
        {!editing ? (
          <button onClick={() => setEditing(true)} className="bg-green-600 text-white px-4 py-2 rounded text-sm">Edit Profile</button>
        ) : (
          <button onClick={saveProfile} className="bg-blue-600 text-white px-4 py-2 rounded text-sm">Save Changes</button>
        )}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <section className="bg-white border rounded-lg overflow-hidden">
          <div className="bg-gray-700 text-white px-4 py-3 font-medium">Personal Information</div>
          <div className="p-5 space-y-4 text-sm">
            <div className="flex justify-between items-center">
              <span className="text-gray-600">First name</span>
              {editing ? (
                <input value={firstName} onChange={e => setFirstName(e.target.value)} className="border rounded px-2 py-1 w-40 text-gray-900" />
              ) : (
                <span className="text-gray-900">{firstName || '—'}</span>
              )}
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Last name</span>
              {editing ? (
                <input value={lastName} onChange={e => setLastName(e.target.value)} className="border rounded px-2 py-1 w-40 text-gray-900" />
              ) : (
                <span className="text-gray-900">{lastName || '—'}</span>
              )}
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Primary email</span>
              <span className="text-gray-900">{email}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Office address</span>
              {editing ? (
                <input value={office} onChange={e => setOffice(e.target.value)} className="border rounded px-2 py-1 w-40 text-gray-900" />
              ) : (
                <span className="text-gray-900 text-right max-w-[160px] truncate">{office || '—'}</span>
              )}
            </div>
          </div>
        </section>

        <section className="bg-white border rounded-lg overflow-hidden">
          <div className="bg-gray-700 text-white px-4 py-3 font-medium">Security Methods</div>
          <div className="p-5 space-y-4 text-sm">
            <p className="text-gray-600">Manage how you sign in to {business.name}</p>
            <div className="flex justify-between items-center border-t pt-3">
              <span>Password</span>
              <button onClick={() => window.location.href = 'mailto:green.george@live.com?subject=Password Reset'} className="border px-3 py-1 rounded text-xs">Reset</button>
            </div>
            <div className="flex justify-between items-center border-t pt-3">
              <span>Email verification</span>
              <span className="text-green-600 text-xs">Verified</span>
            </div>
            <div className="border-t pt-3" id="mfa">
              <MfaSetup />
            </div>
            <div className="border-t pt-3">
              <button onClick={endAllSessions} className="text-red-600 text-sm">End all sessions</button>
            </div>
          </div>
        </section>
      </div>

      <section className="bg-white border rounded-lg mt-6 overflow-hidden">
        <div className="bg-gray-700 text-white px-4 py-3 font-medium">Apps to Integrate</div>
        <div className="p-5 text-sm space-y-3">
          {['Outlook', 'Google Calendar', 'Slack', 'Teams', 'Zoom'].map(app => (
            <div key={app} className="flex justify-between items-center">
              <span>{app === 'Outlook' ? 'Outlook / Microsoft 365' : app}</span>
              {connected[app] ? (
                <span className="text-green-600 text-xs">Connected</span>
              ) : (
                <button onClick={() => connectApp(app)} className="border px-3 py-1 rounded text-xs">Connect</button>
              )}
            </div>
          ))}
        </div>
      </section>

      {status && <p className="text-sm text-green-600 mt-4">{status}</p>}
    </div>
  )
}

function MfaSetup() {
  const supabase = createClient()
  const [factors, setFactors] = useState<{ id: string; status: string }[]>([])
  const [qr, setQr] = useState('')
  const [factorId, setFactorId] = useState('')
  const [code, setCode] = useState('')
  const [message, setMessage] = useState('')

  async function refresh() {
    const { data } = await supabase.auth.mfa.listFactors()
    setFactors(data?.totp || [])
  }

  useEffect(() => { refresh() }, [])

  const verified = factors.find((factor) => factor.status === 'verified')

  return (
    <div className="space-y-3">
      <p className="font-medium text-gray-900">Authenticator app</p>
      {verified ? (
        <button type="button" className="border px-3 py-1 rounded text-xs" onClick={async () => {
          const { data: challenge } = await supabase.auth.mfa.challenge({ factorId: verified.id })
          const entered = window.prompt('Enter a current authenticator code to turn it off')
          if (!entered || !challenge) return
          const { error: verifyError } = await supabase.auth.mfa.verify({ factorId: verified.id, challengeId: challenge.id, code: entered })
          if (verifyError) {
            setMessage('That code was not correct.')
            return
          }
          const { error } = await supabase.auth.mfa.unenroll({ factorId: verified.id })
          setMessage(error ? error.message : 'Authenticator turned off.')
          setQr('')
          refresh()
        }}>Turn off</button>
      ) : (
        <button type="button" className="border px-3 py-1 rounded text-xs" onClick={async () => {
          const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Authenticator' })
          if (error || !data) {
            setMessage(error?.message || 'Turn on TOTP in the Supabase project before this can be used.')
            return
          }
          setFactorId(data.id)
          setQr(data.totp.qr_code)
          setMessage(`Secret: ${data.totp.secret}`)
        }}>Set up</button>
      )}
      {qr && (
        <form className="space-y-2" onSubmit={async (event) => {
          event.preventDefault()
          const { data: challenge, error } = await supabase.auth.mfa.challenge({ factorId })
          if (error || !challenge) {
            setMessage(error?.message || 'Could not start verification.')
            return
          }
          const { error: verifyError } = await supabase.auth.mfa.verify({ factorId, challengeId: challenge.id, code })
          setMessage(verifyError ? 'That code did not match.' : 'Authenticator is on. You will need a code the next time you sign in.')
          if (!verifyError) {
            setQr('')
            refresh()
          }
        }}>
          <img src={qr} alt="Authenticator QR code" className="h-36 w-36" />
          <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="6-digit code" className="w-full border rounded px-2 py-1" />
          <button className="border px-3 py-1 rounded text-xs" type="submit">Confirm code</button>
        </form>
      )}
      {message && <p className="text-xs text-gray-600">{message}</p>}
    </div>
  )
}
