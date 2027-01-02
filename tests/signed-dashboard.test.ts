import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'

const root = join(import.meta.dirname, '..')

test('the signed-in dashboard uses the Okta-style launcher and keeps its features', () => {
  const links = readFileSync(join(root, 'components/QuickLinks.tsx'), 'utf8')
  for (const needle of [
    'biz-demo',
    'dash-search',
    'Recently used',
    'Favorites',
    'dash-tasks',
    'Notifications',
    'dash-admin',
    'Integrations',
    'Pin ',
    '/api/apps/${app.id}',
    '/api/apps/${pending.id}/run',
    'AddAppDialog',
    'href="/apps/edit"',
    '/clients/add',
    'href="/book"',
    'data-tour="dashboard"',
    'burstStoreConfetti',
  ]) {
    assert.equal(links.includes(needle), true, needle)
  }
  const home = readFileSync(join(root, 'app/page.tsx'), 'utf8')
  assert.match(home, /<QuickLinks \/>/)
})
