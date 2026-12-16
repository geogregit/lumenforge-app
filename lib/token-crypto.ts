import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto'

const SALT = 'allayabode-user-tokens-v1'

export function tokenEncryptionKey() {
  const raw = process.env.TOKEN_ENCRYPTION_KEY?.trim() || ''
  if (raw.length < 16) return null
  return scryptSync(raw, SALT, 32)
}

export function encryptToken(plain: string) {
  const key = tokenEncryptionKey()
  if (!key) return null
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return ['v1', iv.toString('base64url'), tag.toString('base64url'), encrypted.toString('base64url')].join('.')
}

export function isEncryptedToken(stored: string | null | undefined) {
  if (!stored) return false
  const [version, ivPart, tagPart, dataPart] = stored.split('.')
  return version === 'v1' && Boolean(ivPart && tagPart && dataPart)
}

export function decryptToken(stored: string | null | undefined) {
  if (!stored) return null
  const key = tokenEncryptionKey()
  if (!key) return null
  const [version, ivPart, tagPart, dataPart] = stored.split('.')
  if (version !== 'v1' || !ivPart || !tagPart || !dataPart) return null
  try {
    const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(ivPart, 'base64url'))
    decipher.setAuthTag(Buffer.from(tagPart, 'base64url'))
    const plain = Buffer.concat([decipher.update(Buffer.from(dataPart, 'base64url')), decipher.final()])
    return plain.toString('utf8')
  } catch {
    return null
  }
}
