export const TEXTING_OFF = 'Automatic texting is not set up yet.'

type FetchLike = (url: string, init?: RequestInit) => Promise<Response>

export function smsCredentials() {
  const accountSid = process.env.TWILIO_ACCOUNT_SID?.trim() || ''
  const authToken = process.env.TWILIO_AUTH_TOKEN?.trim() || ''
  const fromNumber = process.env.TWILIO_FROM_NUMBER?.trim() || ''
  return {
    configured: Boolean(accountSid && authToken && fromNumber),
    accountSid,
    authToken,
    fromNumber,
  }
}

export function toE164(phone: string) {
  const trimmed = phone.trim()
  const digits = trimmed.replace(/\D/g, '')
  if (digits.length === 10) return `+1${digits}`
  if (digits.length === 11 && digits.startsWith('1')) return `+${digits}`
  if (trimmed.startsWith('+') && digits.length >= 10 && digits.length <= 15) return `+${digits}`
  return null
}

export async function sendSms(to: string, body: string, fetchImpl: FetchLike = fetch) {
  const creds = smsCredentials()
  if (!creds.configured) return { ok: false as const, configured: false, error: TEXTING_OFF }
  const destination = toE164(to)
  const from = toE164(creds.fromNumber)
  if (!destination) return { ok: false as const, configured: true, error: 'That phone number could not be used for a text.' }
  if (!from) return { ok: false as const, configured: true, error: 'The texting number is not set up correctly.' }
  try {
    const response = await fetchImpl(
      `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(creds.accountSid)}/Messages.json`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${Buffer.from(`${creds.accountSid}:${creds.authToken}`).toString('base64')}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({ To: destination, From: from, Body: body }).toString(),
      },
    )
    if (!response.ok) return { ok: false as const, configured: true, error: 'The text was not accepted.' }
    return { ok: true as const, configured: true }
  } catch {
    return { ok: false as const, configured: true, error: 'The text was not accepted.' }
  }
}
