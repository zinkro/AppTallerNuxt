/**
 * Task 3: passwordManager tests
 */
import { hashPassword, verifyPassword } from '@/server/utils/auth/passwordManager'

describe('passwordManager — hashPassword', () => {
  it('returns a string hash', async () => {
    const hash = await hashPassword('Password1')
    expect(typeof hash).toBe('string')
    expect(hash.length).toBeGreaterThan(20)
  })

  it('returns different hash each time (non-deterministic / salted)', async () => {
    const hash1 = await hashPassword('Password1')
    const hash2 = await hashPassword('Password1')
    expect(hash1).not.toBe(hash2)
  })

  it('hash starts with bcrypt identifier $2b$', async () => {
    const hash = await hashPassword('SomePass9')
    expect(hash.startsWith('$2b$')).toBe(true)
  })

  it('uses 10 rounds (cost factor)', async () => {
    const hash = await hashPassword('Password1')
    // bcrypt hash with 10 rounds contains $10$ at position 4
    expect(hash.includes('$10$')).toBe(true)
  })

  it('completes within 2 seconds', async () => {
    const start = Date.now()
    await hashPassword('FastTest1')
    const elapsed = Date.now() - start
    expect(elapsed).toBeLessThan(2000)
  })
})

describe('passwordManager — verifyPassword', () => {
  it('returns true for correct password', async () => {
    const hash = await hashPassword('CorrectPass1')
    const result = await verifyPassword('CorrectPass1', hash)
    expect(result).toBe(true)
  })

  it('returns false for wrong password', async () => {
    const hash = await hashPassword('CorrectPass1')
    const result = await verifyPassword('WrongPass99', hash)
    expect(result).toBe(false)
  })

  it('returns false for empty password against valid hash', async () => {
    const hash = await hashPassword('SomePassword1')
    const result = await verifyPassword('', hash)
    expect(result).toBe(false)
  })

  it('returns false for completely different string', async () => {
    const hash = await hashPassword('TargetPassword1')
    const result = await verifyPassword('TargetPassword2', hash)
    expect(result).toBe(false)
  })

  it('handles unicode passwords correctly', async () => {
    const password = 'Pässwørd1'
    const hash = await hashPassword(password)
    expect(await verifyPassword(password, hash)).toBe(true)
    expect(await verifyPassword('Passwørd1', hash)).toBe(false)
  })
})
