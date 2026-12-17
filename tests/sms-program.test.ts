import assert from 'node:assert/strict'
import test from 'node:test'
import { business } from '../config/business.ts'
import { sampleAppointmentConfirmation, SMS_OPT_OUT_NOTICE } from '../lib/booking.ts'
import {
  SMS_FREQUENCY,
  SMS_OPT_OUT_HELP,
  SMS_PRIVACY_STATEMENT,
  SMS_PROGRAM_DESCRIPTION,
  SMS_RATES,
} from '../lib/sms-program.ts'

test('the privacy statement bars sharing SMS consent for marketing', () => {
  assert.equal(
    SMS_PRIVACY_STATEMENT,
    'Mobile phone numbers, SMS opt-in data, and consent will not be shared, sold, or rented to third parties or affiliates for marketing or promotional purposes.',
  )
})

test('messaging terms include frequency, rates, and STOP/HELP', () => {
  assert.match(SMS_PROGRAM_DESCRIPTION, /transactional appointment confirmation text messages sent to clients who schedule a visit with a business using Allay Abode LLC's scheduling platform/i)
  assert.equal(SMS_FREQUENCY, 'Message frequency varies (typically one confirmation text per scheduled visit; no marketing or promotional messages).')
  assert.equal(SMS_RATES, 'Message and data rates may apply.')
  assert.equal(SMS_OPT_OUT_HELP, `Reply STOP to opt out at any time. Reply HELP for help, or email ${business.contactEmail}.`)
  assert.equal(business.contactEmail, 'contact@allayabode.com')
})

test('the sample confirmation names the service provider and omits the platform', () => {
  const sample = sampleAppointmentConfirmation()
  assert.equal(
    sample,
    `Example Wellness Studio: Hello Jordan, this confirms your visit on March 12 at 2:00 PM. ${SMS_OPT_OUT_NOTICE}`,
  )
  assert.equal(sample.includes('ALLAYABODE'), false)
  assert.equal(sample.includes('Allay Abode'), false)
  assert.match(sample, /Reply STOP to opt out/)
  assert.match(sample, /Reply HELP for help/)
})
