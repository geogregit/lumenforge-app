import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'

function walk(dir: string, files: string[] = []) {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === '.next' || name === 'tests') continue
    const path = join(dir, name)
    const stat = statSync(path)
    if (stat.isDirectory()) walk(path, files)
    else if (/\.(ts|tsx|js|jsx)$/.test(name)) files.push(path)
  }
  return files
}

test('the app never calls window.speechSynthesis', () => {
  const root = join(import.meta.dirname, '..')
  const hits: string[] = []
  for (const file of walk(root)) {
    const text = readFileSync(file, 'utf8')
    if (text.includes('speechSynthesis')) hits.push(file)
  }
  assert.deepEqual(hits, [])
})
