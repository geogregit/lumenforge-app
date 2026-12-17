export type Confirmation = 'email' | 'sms' | 'both'

export type BookResult = {
  saved: boolean
  appointmentId?: string
  error?: string
  email?: { status: 'sent' | 'failed' | 'skipped'; detail: string }
  text?: { status: 'sent' | 'failed' | 'ready' | 'unavailable'; detail: string; href?: string }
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

/** Included in every client-facing appointment text. The platform name is not part of this notice. */
export const SMS_OPT_OUT_NOTICE = 'Reply STOP to opt out. Reply HELP for help.'

export function confirmationText(input: {
  businessName?: string
  senderName?: string
  clientName: string
  date: string
  timeLabel: string
}) {
  const greeting = confirmationCopy(input.clientName, input.date, input.timeLabel)
  const business = input.businessName?.trim() || ''
  const sender = input.senderName?.trim() || ''
  let opening = greeting
  if (business && sender) opening = `${business}, ${sender}: ${greeting}`
  else if (business) opening = `${business}: ${greeting}`
  else if (sender) opening = `${sender}: ${greeting}`
  return `${opening} ${SMS_OPT_OUT_NOTICE}`
}

/** Example of the text a client receives. The business name is the service provider, not the platform. */
export function sampleAppointmentConfirmation() {
  return confirmationText({
    businessName: 'Example Wellness Studio',
    clientName: 'Jordan',
    date: 'March 12',
    timeLabel: '2:00 PM',
  })
}

export function smsHref(phone: string, body: string) {
  const address = phone.trim().replace(/[^\d+]/g, '')
  return `sms:${address}?&body=${encodeURIComponent(body)}`
}

export async function bookAppointment(
  input: {
    client: { name: string; email: string | null; phone: string | null }
    businessName?: string
    senderName?: string
    date: string
    timeLabel: string
    confirmation: Confirmation
  },
  deps: {
    insert: () => Promise<{ id: string } | { error: string }>
    outlook: () => Promise<MailSender>
    texting?: () => Promise<{
      configured: boolean
      send: (to: string, body: string) => Promise<{ ok: true } | { ok: false; error: string }>
    }>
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
  const emailMessage = confirmationCopy(input.client.name, input.date, input.timeLabel)
  const textMessage = confirmationText({
    businessName: input.businessName,
    senderName: input.senderName,
    clientName: input.client.name,
    date: input.date,
    timeLabel: input.timeLabel,
  })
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
        const sent = await outlook.send({ to: email, subject, body: emailMessage })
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

  async function deliverText(requested: boolean) {
    const phone = input.client.phone?.trim() || ''
    if (!phone) {
      if (requested) {
        result.text = { status: 'unavailable', detail: 'This client has no phone number, so a text was not sent.' }
      }
      return
    }
    const texting = deps.texting
      ? await deps.texting()
      : { configured: false, send: async () => ({ ok: false as const, error: 'Automatic texting is not set up yet.' }) }
    if (!texting.configured) {
      if (!requested) return
      result.text = {
        status: 'ready',
        detail: 'Automatic texting is not set up yet. This opens your phone’s messaging app. Not sent until you send it there.',
        href: smsHref(phone, textMessage),
      }
      await record({ channel: 'sms', status: 'opened' })
      return
    }
    const sent = await texting.send(phone, textMessage)
    if (sent.ok) {
      result.text = { status: 'sent', detail: 'Text sent.' }
      await record({ channel: 'sms', status: 'sent' })
      return
    }
    result.text = { status: 'failed', detail: sent.error || 'The text was not sent.' }
    await record({ channel: 'sms', status: 'failed' })
  }

  if (wantsText || result.email?.status === 'sent') {
    await deliverText(wantsText)
  }

  return result
}
