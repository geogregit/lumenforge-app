export type Confirmation = 'email' | 'sms' | 'both'

export type BookResult = {
  saved: boolean
  appointmentId?: string
  error?: string
  email?: { status: 'sent' | 'failed' | 'skipped'; detail: string }
  text?: { status: 'ready' | 'skipped' | 'unavailable'; detail: string; href?: string }
}

type MailSender = {
  connected: boolean
  from?: string
  send: (message: { to: string; subject: string; body: string }) => Promise<{ ok: true } | { ok: false; error: string }>
}

export function parseConfirmation(value: unknown): Confirmation | null {
  if (value === 'email' || value === 'sms' || value === 'both') return value
  return null
}

export function bookingAccessError(input: {
  userId: string | null
  member: boolean
  clientWorkspaceId: string | null
  workspaceId: string
}) {
  if (!input.userId) return { status: 401, error: 'Sign in to continue.' }
  if (!input.workspaceId) return { status: 400, error: 'Choose a business first.' }
  if (!input.member) return { status: 403, error: 'You need to belong to this business to schedule a visit.' }
  if (!input.clientWorkspaceId || input.clientWorkspaceId !== input.workspaceId) {
    return { status: 404, error: 'Client not found.' }
  }
  return null
}

export function confirmationCopy(name: string, date: string, timeLabel: string) {
  const who = name.trim() || 'there'
  return `Hello ${who}, this confirms your visit on ${date} at ${timeLabel}.`
}

export function smsHref(phone: string, body: string) {
  const address = phone.trim().replace(/[^\d+]/g, '')
  return `sms:${address}?&body=${encodeURIComponent(body)}`
}

export async function bookAppointment(
  input: {
    client: { name: string; email: string | null; phone: string | null }
    date: string
    timeLabel: string
    confirmation: Confirmation
  },
  deps: {
    insert: () => Promise<{ id: string } | { error: string }>
    outlook: () => Promise<MailSender>
    log: (entry: { channel: 'email' | 'sms'; status: 'sent' | 'failed' | 'opened' }) => Promise<void>
  },
): Promise<BookResult> {
  const inserted = await deps.insert()
  if ('error' in inserted) {
    return { saved: false, error: inserted.error }
  }

  const result: BookResult = { saved: true, appointmentId: inserted.id }
  const wantsEmail = input.confirmation === 'email' || input.confirmation === 'both'
  const wantsText = input.confirmation === 'sms' || input.confirmation === 'both'
  const message = confirmationCopy(input.client.name, input.date, input.timeLabel)
  const subject = `Visit on ${input.date}`

  async function record(entry: { channel: 'email' | 'sms'; status: 'sent' | 'failed' | 'opened' }) {
    try {
      await deps.log(entry)
    } catch {
      // The appointment is already saved. The response still says what happened to the message.
    }
  }

  if (wantsEmail) {
    const email = input.client.email?.trim() || ''
    if (!email) {
      result.email = { status: 'failed', detail: 'This client has no email address, so no email was sent.' }
      await record({ channel: 'email', status: 'failed' })
    } else {
      const outlook = await deps.outlook()
      if (!outlook.connected) {
        result.email = { status: 'failed', detail: 'Outlook is not connected, so this email was not sent.' }
        await record({ channel: 'email', status: 'failed' })
      } else {
        const sent = await outlook.send({ to: email, subject, body: message })
        if (sent.ok) {
          const from = outlook.from || 'your Outlook mailbox'
          result.email = { status: 'sent', detail: `Sent from ${from}.` }
          await record({ channel: 'email', status: 'sent' })
        } else {
          result.email = { status: 'failed', detail: sent.error || 'Outlook did not send this email. The appointment was still saved.' }
          await record({ channel: 'email', status: 'failed' })
        }
      }
    }
  }

  if (wantsText) {
    const phone = input.client.phone?.trim() || ''
    if (!phone) {
      result.text = { status: 'unavailable', detail: 'This client has no phone number, so a text was not prepared.' }
    } else {
      result.text = {
        status: 'ready',
        detail: 'Not sent from here. Open it in your phone’s messaging app, then send it yourself.',
        href: smsHref(phone, message),
      }
      await record({ channel: 'sms', status: 'opened' })
    }
  }

  return result
}
