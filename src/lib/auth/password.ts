/**
 * Password hashing
 *
 * scrypt from node:crypto for new passwords, with bcrypt verification retained
 * for hashes imported from Supabase.
 *
 * Why scrypt and not Argon2id: every Node binding for Argon2 is a native module,
 * and this deploys to an arm64 Alpine container. A musl/glibc prebuild mismatch
 * produces an image that boots fine and then fails only on the login route.
 * scrypt is memory-hard, in the standard library, and OWASP's documented
 * fallback where Argon2id is unavailable.
 *
 * Parameters are stored inside the hash string, so they can be raised later
 * without invalidating existing passwords.
 */

import { randomBytes, scrypt as scryptCallback, timingSafeEqual, type ScryptOptions } from 'node:crypto'
import bcrypt from 'bcryptjs'

const ALGORITHM = 'scrypt'

/** 2^16 with r=8 costs roughly 64 MB and ~100 ms per hash. */
const COST = 16
const BLOCK_SIZE = 8
const PARALLELISM = 1
const KEY_LENGTH = 64
const SALT_LENGTH = 16

/** scrypt refuses to run unless maxmem exceeds 128 * N * r. */
const MAX_MEM = 192 * 1024 * 1024

// Hand-wrapped rather than promisify: promisify collapses to the 3-argument
// overload and silently drops the options object carrying the cost parameters.
function scrypt(password: string, salt: Buffer, keyLength: number, options: ScryptOptions): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCallback(password, salt, keyLength, options, (error, derived) => {
      if (error) reject(error)
      else resolve(derived)
    })
  })
}

function params(cost: number, blockSize: number): ScryptOptions {
  return { N: 2 ** cost, r: blockSize, p: PARALLELISM, maxmem: MAX_MEM }
}

export type PasswordAlgorithm = 'scrypt' | 'bcrypt'

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_LENGTH)
  const derived = await scrypt(password.normalize('NFKC'), salt, KEY_LENGTH, params(COST, BLOCK_SIZE))

  return [
    ALGORITHM,
    COST,
    BLOCK_SIZE,
    PARALLELISM,
    KEY_LENGTH,
    salt.toString('base64'),
    derived.toString('base64'),
  ].join('$')
}

async function verifyScrypt(password: string, stored: string): Promise<boolean> {
  const parts = stored.split('$')
  if (parts.length !== 7) return false

  const [algorithm, costRaw, blockRaw, , keyLengthRaw, saltRaw, hashRaw] = parts
  if (algorithm !== ALGORITHM) return false

  const cost = Number(costRaw)
  const blockSize = Number(blockRaw)
  const keyLength = Number(keyLengthRaw)
  if (!Number.isInteger(cost) || !Number.isInteger(blockSize) || !Number.isInteger(keyLength)) return false

  // Refuse absurd stored parameters rather than trying to allocate for them.
  if (cost < 12 || cost > 20 || blockSize < 1 || blockSize > 32 || keyLength > 128) return false

  const expected = Buffer.from(hashRaw, 'base64')
  const derived = await scrypt(password.normalize('NFKC'), Buffer.from(saltRaw, 'base64'), keyLength, params(cost, blockSize))

  if (derived.length !== expected.length) return false
  return timingSafeEqual(derived, expected)
}

/**
 * Verifies a password against either hash format.
 *
 * `needsRehash` tells the caller to re-hash with scrypt after a successful
 * bcrypt verification, which is how Supabase-era passwords migrate without
 * forcing every existing user through a reset.
 */
export async function verifyPassword(
  password: string,
  stored: string | null,
  algorithm: PasswordAlgorithm = 'scrypt'
): Promise<{ valid: boolean; needsRehash: boolean }> {
  if (!stored) return { valid: false, needsRehash: false }

  // Trust the hash's own prefix over the column: a mislabelled row should still
  // authenticate rather than lock someone out.
  const looksBcrypt = stored.startsWith('$2a$') || stored.startsWith('$2b$') || stored.startsWith('$2y$')

  if (looksBcrypt || algorithm === 'bcrypt') {
    const valid = await bcrypt.compare(password.normalize('NFKC'), stored)
    return { valid, needsRehash: valid }
  }

  return { valid: await verifyScrypt(password, stored), needsRehash: false }
}

/**
 * Burns comparable time when an email does not exist.
 *
 * Without this, a wrong address answers in a millisecond and a wrong password
 * takes ~100 ms, which turns the login route into an account enumeration oracle.
 */
export async function fakeVerify(password: string): Promise<void> {
  await scrypt(password.normalize('NFKC'), randomBytes(SALT_LENGTH), KEY_LENGTH, params(COST, BLOCK_SIZE))
}
