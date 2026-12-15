import assert from 'node:assert/strict'
import test from 'node:test'
import { bookAppointment, bookingAccessError } from '../lib/booking.ts'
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
