import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'

const DEPRECATED = [
  'gpt-4o-mini-tts',
  'tts-1-hd',
  'tts-1',
  'gpt-4o-mini',
  'gpt-4o',
  'gpt-4.1',
]

function walk(dir: string, files: string[] = []) {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === '.next' || name === 'tests') continue
    const path = join(dir, name)
    const stat = statSync(path)
    if (stat.isDirectory()) walk(path, files)
    else if (/\.(ts|tsx|js|jsx|md)$/.test(name)) files.push(path)
  }
  return files
}

test('no deprecated OpenAI model id remains in the app', () => {
  const root = join(import.meta.dirname, '..')
  const hits: string[] = []
  for (const file of walk(root)) {
    const text = readFileSync(file, 'utf8')
    for (const id of DEPRECATED) {
      const pattern = new RegExp(`(^|[^a-z0-9.-])${id.replace('.', '\\.')}([^a-z0-9.-]|$)`)
      if (pattern.test(text)) hits.push(`${file}: ${id}`)
    }
  }
  assert.deepEqual(hits, [])
})
