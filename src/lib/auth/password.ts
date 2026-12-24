/**
 * Password hashing with scrypt from node:crypto.
 *
 * Not Argon2: every Node version of it is a native module, and a mismatch between the build machine and the
 * server gives an app that starts fine and then fails only when someone logs in. scrypt is in the standard
 * library and is also slow and memory-hungry on purpose.
 *
 * The settings are stored in the hash, so they can be raised later without breaking old passwords.
 */

import { randomBytes, scrypt as scryptCallback, timingSafeEqual, type ScryptOptions } from 'node:crypto'

/** 2^16 with r=8 costs roughly 64 MB and 100 ms per hash. */
const COST = 16
const BLOCK_SIZE = 8
const KEY_LENGTH = 64
const SALT_LENGTH = 16

/** Wrapped by hand: promisify picks the overload without options and silently drops the cost settings. */
function scrypt(password: string, salt: Buffer, keyLength: number, cost: number, blockSize: number): Promise<Buffer> {
  // scrypt refuses to run unless maxmem is above 128 * N * r.
  const options: ScryptOptions = { N: 2 ** cost, r: blockSize, p: 1, maxmem: 192 * 1024 * 1024 }
  return new Promise((resolve, reject) => {
    // NFKC: the same accented letter can be typed as one character or two, depending on the keyboard.
    scryptCallback(password.normalize('NFKC'), salt, keyLength, options, (error, key) => (error ? reject(error) : resolve(key)))
  })
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_LENGTH)
  const key = await scrypt(password, salt, KEY_LENGTH, COST, BLOCK_SIZE)
  return ['scrypt', COST, BLOCK_SIZE, 1, KEY_LENGTH, salt.toString('base64'), key.toString('base64')].join('$')
}

/** `stored` is null for an account that only uses Google. No password is right for it. */
export async function verifyPassword(password: string, stored: string | null): Promise<boolean> {
  const parts = stored?.split('$') ?? []
  if (parts.length !== 7 || parts[0] !== 'scrypt') return false

  const [cost, blockSize, , keyLength] = parts.slice(1, 5).map(Number)
  const expected = Buffer.from(parts[6], 'base64')
  if (!(cost >= 12 && cost <= COST) || blockSize !== BLOCK_SIZE || keyLength !== KEY_LENGTH) return false
  if (expected.length !== keyLength) return false

  return timingSafeEqual(await scrypt(password, Buffer.from(parts[5], 'base64'), keyLength, cost, blockSize), expected)
}

/** Takes as long as a real check, so an unknown email answers no faster than a wrong password. */
export async function fakeVerify(password: string): Promise<void> {
  await scrypt(password, randomBytes(SALT_LENGTH), KEY_LENGTH, COST, BLOCK_SIZE)
}
