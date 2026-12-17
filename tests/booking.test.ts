import assert from 'node:assert/strict'
import test from 'node:test'
import { bookAppointment, bookingAccessError, confirmationCopy, confirmationText, SMS_OPT_OUT_NOTICE } from '../lib/booking.ts'
import { sendOutlookMail } from '../lib/microsoft-oauth.ts'

const client = { name: 'Ada', email: 'ada@example.com', phone: '555-0100' }

test('booking access requires a signed-in member of the client’s business', () => {
  assert.equal(bookingAccessError({ userId: null, member: true, clientWorkspaceId: 'ws', workspaceId: 'ws' })?.status, 401)
  assert.equal(bookingAccessError({ userId: 'user', member: false, clientWorkspaceId: 'ws', workspaceId: 'ws' })?.status, 403)
  assert.equal(bookingAccessError({ userId: 'user', member: true, clientWorkspaceId: 'other', workspaceId: 'ws' })?.status, 404)
  assert.equal(bookingAccessError({ userId: 'user', member: true, clientWorkspaceId: null, workspaceId: 'ws' })?.status, 404)
  assert.equal(bookingAccessError({ userId: 'user', member: true, clientWorkspaceId: 'ws', workspaceId: 'ws' }), null)
})

test('a failed save does not send mail or claim success', async () => {
  let sideEffect = false
  const result = await bookAppointment({
    client,
    date: '2026-12-16',
    timeLabel: '9:00 AM',
    confirmation: 'both',
  }, {
    insert: async () => ({ error: 'Could not save the appointment.' }),
    outlook: async () => {
      sideEffect = true
      return { connected: true, send: async () => ({ ok: true as const }) }
    },
    log: async () => {
      sideEffect = true
    },
  })
  assert.equal(result.saved, false)
  assert.equal(result.error, 'Could not save the appointment.')
  assert.equal(result.appointmentId, undefined)
  assert.equal(sideEffect, false)
  assert.equal(JSON.stringify(result).includes('scheduled successfully'), false)
})

test('email is not sent when Outlook is not connected', async () => {
  let sent = false
  const logs: { channel: string; status: string }[] = []
  const result = await bookAppointment({
    client,
    date: '2026-12-16',
    timeLabel: '9:00 AM',
    confirmation: 'email',
  }, {
    insert: async () => ({ id: 'appt-1' }),
    outlook: async () => ({
      connected: false,
      send: async () => {
        sent = true
        return { ok: true as const }
      },
    }),
    log: async (entry) => { logs.push(entry) },
  })
  assert.equal(result.saved, true)
  assert.equal(result.email?.status, 'failed')
  assert.match(result.email?.detail || '', /not connected/)
  assert.equal(sent, false)
  assert.deepEqual(logs, [{ channel: 'email', status: 'failed' }])
})

test('a Graph rejection keeps the appointment and does not report the email as sent', async () => {
  const logs: { channel: string; status: string }[] = []
  const result = await bookAppointment({
    client,
    date: '2026-12-16',
    timeLabel: '9:00 AM',
    confirmation: 'email',
  }, {
    insert: async () => ({ id: 'appt-2' }),
    outlook: async () => ({
      connected: true,
      from: 'counselor@example.com',
      send: async (message) => {
        const mailed = await sendOutlookMail({
          accessToken: 'fresh-access',
          refreshToken: 'refresh-token',
          expiresAt: new Date(Date.now() + 3_600_000).toISOString(),
          to: message.to,
          subject: message.subject,
          body: message.body,
          fetchImpl: async (url) => {
            assert.match(String(url), /graph\.microsoft\.com\/v1\.0\/me\/sendMail$/)
            return new Response('no', { status: 400 })
          },
        })
        return mailed.ok ? { ok: true as const } : { ok: false as const, error: mailed.error }
      },
    }),
    log: async (entry) => { logs.push(entry) },
  })
  assert.equal(result.saved, true)
  assert.equal(result.appointmentId, 'appt-2')
  assert.equal(result.email?.status, 'failed')
  assert.match(result.email?.detail || '', /did not send/)
  assert.equal(logs[0]?.status, 'failed')
})

test('a text confirmation opens the phone and is logged as opened', async () => {
  const logs: { channel: string; status: string }[] = []
  const result = await bookAppointment({
    client,
    date: '2026-12-16',
    timeLabel: '9:00 AM',
    confirmation: 'sms',
  }, {
    insert: async () => ({ id: 'appt-3' }),
    outlook: async () => {
      throw new Error('Outlook should not be asked for a text')
    },
    log: async (entry) => { logs.push(entry) },
  })
  assert.equal(result.saved, true)
  assert.equal(result.email, undefined)
  assert.equal(result.text?.status, 'ready')
  assert.match(result.text?.href || '', /^sms:5550100\?&body=/)
  assert.match(result.text?.detail || '', /Not sent/)
  assert.deepEqual(logs, [{ channel: 'sms', status: 'opened' }])
})

test('booking both sends a text when texting is configured', async () => {
  const logs: { channel: string; status: string }[] = []
  let texted = ''
  const result = await bookAppointment({
    client,
    date: '2026-12-16',
    timeLabel: '9:00 AM',
    confirmation: 'both',
  }, {
    insert: async () => ({ id: 'appt-5' }),
    outlook: async () => ({
      connected: true,
      from: 'counselor@example.com',
      send: async () => ({ ok: true as const }),
    }),
    texting: async () => ({
      configured: true,
      send: async (to) => {
        texted = to
        return { ok: true as const }
      },
    }),
    log: async (entry) => { logs.push(entry) },
  })
  assert.equal(result.saved, true)
  assert.equal(result.email?.status, 'sent')
  assert.equal(result.text?.status, 'sent')
  assert.equal(result.text?.href, undefined)
  assert.equal(texted, '555-0100')
  assert.deepEqual(logs.map((entry) => entry.status), ['sent', 'sent'])
})

test('a text the provider rejects is not reported as sent', async () => {
  const logs: { channel: string; status: string }[] = []
  const result = await bookAppointment({
    client,
    date: '2026-12-16',
    timeLabel: '9:00 AM',
    confirmation: 'sms',
  }, {
    insert: async () => ({ id: 'appt-6' }),
    outlook: async () => {
      throw new Error('Outlook should not be asked for a text')
    },
    texting: async () => ({
      configured: true,
      send: async () => ({ ok: false as const, error: 'The text was not accepted.' }),
    }),
    log: async (entry) => { logs.push(entry) },
  })
  assert.equal(result.saved, true)
  assert.equal(result.text?.status, 'failed')
  assert.match(result.text?.detail || '', /not accepted/)
  assert.equal(result.text?.href, undefined)
  assert.deepEqual(logs, [{ channel: 'sms', status: 'failed' }])
})

test('a sent confirmation email also texts the visit confirmation', async () => {
  let emailBody = ''
  let textBody = ''
  const result = await bookAppointment({
    client: { name: 'George', email: 'george@example.com', phone: '555-0100' },
    businessName: 'Northside Counseling',
    senderName: 'Jane Smith',
    date: 'March 3',
    timeLabel: '2:00 PM',
    confirmation: 'email',
  }, {
    insert: async () => ({ id: 'appt-7' }),
    outlook: async () => ({
      connected: true,
      from: 'counselor@example.com',
      send: async (message) => {
        emailBody = message.body
        return { ok: true as const }
      },
    }),
    texting: async () => ({
      configured: true,
      send: async (_to, body) => {
        textBody = body
        return { ok: true as const }
      },
    }),
    log: async () => {},
  })
  const greeting = 'Hello George, this confirms your visit on March 3 at 2:00 PM.'
  assert.equal(result.email?.status, 'sent')
  assert.equal(emailBody, greeting)
  assert.equal(textBody, `Northside Counseling, Jane Smith: ${greeting} ${SMS_OPT_OUT_NOTICE}`)
  assert.equal(result.text?.status, 'sent')
})

test('the confirmation text starts with the business and the sender', () => {
  assert.equal(
    confirmationText({
      businessName: 'Northside Counseling',
      senderName: 'Jane Smith',
      clientName: 'George',
      date: 'March 3',
      timeLabel: '2:00 PM',
    }),
    `Northside Counseling, Jane Smith: Hello George, this confirms your visit on March 3 at 2:00 PM. ${SMS_OPT_OUT_NOTICE}`,
  )
})

test('the confirmation text keeps whichever name is present', () => {
  const visit = { clientName: 'George', date: 'March 3', timeLabel: '2:00 PM' }
  const greeting = confirmationCopy('George', 'March 3', '2:00 PM')
  assert.equal(
    confirmationText({ ...visit, businessName: 'Northside Counseling', senderName: ' ' }),
    `Northside Counseling: ${greeting} ${SMS_OPT_OUT_NOTICE}`,
  )
  assert.equal(
    confirmationText({ ...visit, businessName: '', senderName: 'Jane Smith' }),
    `Jane Smith: ${greeting} ${SMS_OPT_OUT_NOTICE}`,
  )
})

test('the phone fallback uses the same confirmation prefix', async () => {
  const result = await bookAppointment({
    client: { name: 'George', email: 'george@example.com', phone: '555-0100' },
    businessName: '',
    senderName: 'Jane Smith',
    date: 'March 3',
    timeLabel: '2:00 PM',
    confirmation: 'sms',
  }, {
    insert: async () => ({ id: 'appt-8' }),
    outlook: async () => {
      throw new Error('Outlook should not be asked for a text')
    },
    log: async () => {},
  })
  const body = decodeURIComponent((result.text?.href || '').split('body=')[1] || '')
  assert.equal(body, `Jane Smith: Hello George, this confirms your visit on March 3 at 2:00 PM. ${SMS_OPT_OUT_NOTICE}`)
  assert.equal(result.text?.status, 'ready')
})

test('email and text failures stay separate after the appointment is saved', async () => {
  const result = await bookAppointment({
    client: { ...client, email: '' },
    date: '2026-12-16',
    timeLabel: '9:00 AM',
    confirmation: 'both',
  }, {
    insert: async () => ({ id: 'appt-4' }),
    outlook: async () => ({ connected: false, send: async () => ({ ok: true as const }) }),
    log: async () => {},
  })
  assert.equal(result.saved, true)
  assert.equal(result.email?.status, 'failed')
  assert.equal(result.text?.status, 'ready')
})
