/**
 * Two-step login: a 6-digit code from an authenticator app, or a backup code. Server only.
 */

import { createCipheriv, createDecipheriv, randomInt, randomBytes } from 'node:crypto'
import { Secret, TOTP } from 'otpauth'
import QRCode from 'qrcode'
import { query, queryOne } from '@/lib/db/pg'
import { hashToken } from './session'

const PERIOD = 30
const BACKUP_CODES = 10

/** The key is not in the database, so a copy of the database cannot make anyone's codes. */
function key(): Buffer {
  const value = Buffer.from(process.env.TWO_FACTOR_ENCRYPTION_KEY ?? '', 'base64')
  if (value.length !== 32) throw new Error('TWO_FACTOR_ENCRYPTION_KEY must be 32 bytes in base64. Make one with: openssl rand -base64 32')
  return value
}

function encrypt(text: string): string {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key(), iv)
  const data = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()])
  return [iv, cipher.getAuthTag(), data].map((part) => part.toString('base64')).join(':')
}

function decrypt(saved: string): string {
  const [iv, tag, data] = saved.split(':').map((part) => Buffer.from(part, 'base64'))
  const decipher = createDecipheriv('aes-256-gcm', key(), iv)
  decipher.setAuthTag(tag)
  return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8')
}

const totp = (secret: string, email = '') =>
  new TOTP({ issuer: 'Habitos', label: email, algorithm: 'SHA1', digits: 6, period: PERIOD, secret: Secret.fromBase32(secret) })

// No 0, O, 1, I or L, which look alike on paper.
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
function newBackupCodes(): string[] {
  const part = () => Array.from({ length: 5 }, () => LETTERS[randomInt(LETTERS.length)]).join('')
  return Array.from({ length: BACKUP_CODES }, () => `${part()}-${part()}`)
}
const hashBackupCode = (code: string) => hashToken(`backup:${code.toUpperCase().replace(/[^A-Z0-9]/g, '')}`)

export async function twoStepStatus(accountId: string): Promise<{ on: boolean; backupCodesLeft: number }> {
  const row = await queryOne<{ left: number }>(
    'select cardinality(backup_codes) as left from two_step_login where account_id = $1 and enabled_at is not null', [accountId]
  )
  return { on: row !== null, backupCodesLeft: row?.left ?? 0 }
}

export const hasTwoStep = async (accountId: string) => (await twoStepStatus(accountId)).on

/** Nothing is asked at login until `turnOnTwoStep` has seen a working code. Null when it is already on. */
export async function startTwoStep(accountId: string, email: string): Promise<{ secret: string; qrCode: string } | null> {
  const secret = new Secret({ size: 20 }).base32
  const saved = await queryOne(
    `insert into two_step_login (account_id, secret) values ($1, $2)
     on conflict (account_id) do update set secret = excluded.secret, last_step = null
       where two_step_login.enabled_at is null
     returning account_id`,
    [accountId, encrypt(secret)]
  )
  if (!saved) return null
  return { secret, qrCode: await QRCode.toDataURL(totp(secret, email).toString(), { margin: 1, width: 240 }) }
}

/** Returns the backup codes. This is the only time they can be seen: only their hashes are saved. */
export async function turnOnTwoStep(accountId: string, code: string): Promise<string[] | null> {
  if (!(await spendAppCode(accountId, code, false))) return null
  const codes = newBackupCodes()
  await query('update two_step_login set enabled_at = now(), backup_codes = $2 where account_id = $1', [accountId, codes.map(hashBackupCode)])
  return codes
}

/** A code from the app, or a backup code. Each works once. */
export async function checkCode(accountId: string, code: string): Promise<boolean> {
  if (/^\d{6}$/.test(code.replace(/\s/g, ''))) return spendAppCode(accountId, code, true)
  const used = await queryOne(
    `update two_step_login set backup_codes = array_remove(backup_codes, $2)
      where account_id = $1 and enabled_at is not null and $2 = any(backup_codes) returning account_id`,
    [accountId, hashBackupCode(code)]
  )
  return used !== null
}

async function spendAppCode(accountId: string, code: string, on: boolean): Promise<boolean> {
  const row = await queryOne<{ secret: string }>(
    'select secret from two_step_login where account_id = $1 and (enabled_at is not null) = $2', [accountId, on]
  )
  if (!row) return false
  // One step either side, for a phone whose clock is slightly off.
  const now = Date.now()
  const delta = totp(decrypt(row.secret)).validate({ token: code.replace(/\s/g, ''), timestamp: now, window: 1 })
  if (delta === null) return false
  // A code seen over someone's shoulder stops working the moment it has been used.
  const step = Math.floor(now / 1000 / PERIOD) + delta
  const used = await queryOne(
    'update two_step_login set last_step = $2 where account_id = $1 and (last_step is null or last_step < $2) returning account_id',
    [accountId, step]
  )
  return used !== null
}

export async function replaceBackupCodes(accountId: string): Promise<string[]> {
  const codes = newBackupCodes()
  await query('update two_step_login set backup_codes = $2 where account_id = $1 and enabled_at is not null', [accountId, codes.map(hashBackupCode)])
  return codes
}

export async function turnOffTwoStep(accountId: string): Promise<void> {
  await query('delete from two_step_login where account_id = $1', [accountId])
}
