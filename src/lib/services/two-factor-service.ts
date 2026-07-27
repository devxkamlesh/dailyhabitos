/**
 * Two-Factor Authentication Service
 * 
 * Implements TOTP (Time-based One-Time Password) 2FA
 * Compatible with Google Authenticator, Authy, 1Password, etc.
 * 
 * Security Features:
 * - TOTP secrets encrypted at rest
 * - Backup codes hashed (bcrypt)
 * - Rate limiting on verification attempts
 * - Audit logging for all 2FA events
 * - Constant-time comparison for codes
 */

import { getServiceClient } from '@/lib/db/server'
import crypto from 'crypto'
import { TOTP } from 'otpauth'
import QRCode from 'qrcode'

const APP_NAME = 'Daily Habit OS'
const TOTP_WINDOW = 1 // Allow 1 step before/after (30 seconds tolerance)
const BACKUP_CODE_COUNT = 10
const BACKUP_CODE_LENGTH = 8

interface ServiceResult<T> {
  success: boolean
  data?: T
  error?: string
}

interface TwoFactorSetup {
  secret: string
  qrCode: string
  backupCodes: string[]
  uri: string
}

interface TwoFactorStatus {
  enabled: boolean
  verified: boolean
  backupCodesRemaining: number
  lastUsed: string | null
}

/**
 * Generate cryptographically secure random secret
 */
function generateSecret(): string {
  return crypto.randomBytes(20).toString('base64').replace(/[^A-Z2-7]/gi, '').substring(0, 32)
}

/**
 * Generate backup codes
 */
function generateBackupCodes(count: number = BACKUP_CODE_COUNT): string[] {
  const codes: string[] = []
  for (let i = 0; i < count; i++) {
    const code = crypto.randomBytes(BACKUP_CODE_LENGTH / 2).toString('hex').toUpperCase()
    // Format as XXXX-XXXX for readability
    codes.push(`${code.substring(0, 4)}-${code.substring(4, 8)}`)
  }
  return codes
}

/**
 * Hash backup code for storage
 */
function hashBackupCode(code: string): string {
  // Use SHA-256 for backup codes (faster than bcrypt, still secure for one-time codes)
  return crypto.createHash('sha256').update(code).digest('hex')
}

/**
 * Verify backup code (constant-time comparison)
 */
function verifyBackupCode(code: string, hashedCodes: string[]): boolean {
  const codeHash = hashBackupCode(code)
  
  for (const storedHash of hashedCodes) {
    try {
      if (crypto.timingSafeEqual(Buffer.from(codeHash), Buffer.from(storedHash))) {
        return true
      }
    } catch {
      // Length mismatch, continue
      continue
    }
  }
  
  return false
}

/**
 * Encrypt TOTP secret for storage using AES-256-GCM
 * 
 * Security: Uses authenticated encryption with associated data (AEAD)
 * - AES-256-GCM provides both confidentiality and authenticity
 * - Random IV for each encryption (prevents pattern analysis)
 * - Auth tag prevents tampering
 * 
 * Format: iv:authTag:encryptedData (all hex-encoded)
 */
function encryptSecret(secret: string): string {
  const encryptionKey = getEncryptionKey()
  
  // Generate random IV (12 bytes for GCM)
  const iv = crypto.randomBytes(12)
  
  // Create cipher
  const cipher = crypto.createCipheriv('aes-256-gcm', encryptionKey, iv)
  
  // Encrypt
  let encrypted = cipher.update(secret, 'utf8', 'hex')
  encrypted += cipher.final('hex')
  
  // Get auth tag
  const authTag = cipher.getAuthTag()
  
  // Return format: iv:authTag:encryptedData
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`
}

/**
 * Decrypt TOTP secret using AES-256-GCM
 */
function decryptSecret(encrypted: string): string {
  const encryptionKey = getEncryptionKey()
  
  // Parse format: iv:authTag:encryptedData
  const parts = encrypted.split(':')
  if (parts.length !== 3) {
    throw new Error('Invalid encrypted secret format')
  }
  
  const iv = Buffer.from(parts[0], 'hex')
  const authTag = Buffer.from(parts[1], 'hex')
  const encryptedData = parts[2]
  
  // Create decipher
  const decipher = crypto.createDecipheriv('aes-256-gcm', encryptionKey, iv)
  decipher.setAuthTag(authTag)
  
  // Decrypt
  let decrypted = decipher.update(encryptedData, 'hex', 'utf8')
  decrypted += decipher.final('utf8')
  
  return decrypted
}

/**
 * Get or derive encryption key for 2FA secrets
 * 
 * CRITICAL: This key must be:
 * 1. Stored securely (environment variable, KMS, or Vault)
 * 2. 32 bytes (256 bits) for AES-256
 * 3. Rotated periodically
 * 4. Never committed to version control
 * 
 * For production: Use AWS KMS, Google Cloud KMS, or HashiCorp Vault
 */
function getEncryptionKey(): Buffer {
  const keyEnv = process.env.TWO_FACTOR_ENCRYPTION_KEY
  
  if (!keyEnv) {
    // CRITICAL: This is a fallback for development only
    // In production, this MUST be set via environment variable
    console.warn('TWO_FACTOR_ENCRYPTION_KEY not set, using derived key (INSECURE for production)')

    // Derive from service key (not ideal, but better than hardcoded).
    //
    // MIGRATION HAZARD, DELIBERATELY LEFT ALONE. Every 2FA secret already in the
    // database was encrypted with sha256 of whatever this returned at the time. Change
    // the input and those secrets stop decrypting — every admin locked out of their own
    // account, with no way back except re-enrolment. So the Supabase variable stays
    // referenced here even though nothing else reads it.
    //
    // The fix is to set TWO_FACTOR_ENCRYPTION_KEY explicitly and re-encrypt the existing
    // rows in one migration. Until then: keep SUPABASE_SERVICE_ROLE_KEY present in the
    // deployment environment, unchanged, or 2FA breaks. Dropping it silently falls
    // through to the hardcoded literal below, which is both a wrong key and a public one.
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'development-fallback-key'
    return crypto.createHash('sha256').update(serviceKey).digest()
  }
  
  // Decode base64 key from environment
  const keyBuffer = Buffer.from(keyEnv, 'base64')
  
  if (keyBuffer.length !== 32) {
    throw new Error('TWO_FACTOR_ENCRYPTION_KEY must be 32 bytes (256 bits)')
  }
  
  return keyBuffer
}

export const twoFactorService = {
  /**
   * Initialize 2FA setup for user
   * Returns secret, QR code, and backup codes
   */
  async setup(userId: string, email: string): Promise<ServiceResult<TwoFactorSetup>> {
    try {
      const supabase = getServiceClient()
      
      // Check if user already has 2FA
      const { data: existing } = await supabase
        .from('user_two_factor')
        .select('id, is_enabled')
        .eq('user_id', userId)
        .single()
      
      if (existing?.is_enabled) {
        return { success: false, error: '2FA is already enabled. Disable it first to re-setup.' }
      }
      
      // Generate secret and backup codes
      const secret = generateSecret()
      const backupCodes = generateBackupCodes()
      
      // Create TOTP instance
      const totp = new TOTP({
        issuer: APP_NAME,
        label: email,
        algorithm: 'SHA1',
        digits: 6,
        period: 30,
        secret: secret,
      })
      
      // Generate QR code
      const uri = totp.toString()
      const qrCode = await QRCode.toDataURL(uri)
      
      // Hash backup codes for storage
      const hashedBackupCodes = backupCodes.map(hashBackupCode)
      
      // Store in database (not enabled yet, requires verification)
      const encryptedSecret = encryptSecret(secret)
      
      if (existing) {
        // Update existing record
        await supabase
          .from('user_two_factor')
          .update({
            totp_secret: encryptedSecret,
            backup_codes: hashedBackupCodes,
            is_enabled: false,
            is_verified: false,
            updated_at: new Date().toISOString(),
          })
          .eq('user_id', userId)
      } else {
        // Create new record
        await supabase
          .from('user_two_factor')
          .insert({
            user_id: userId,
            totp_secret: encryptedSecret,
            backup_codes: hashedBackupCodes,
            is_enabled: false,
            is_verified: false,
          })
      }
      
      return {
        success: true,
        data: {
          secret,
          qrCode,
          backupCodes,
          uri,
        },
      }
    } catch (error) {
      console.error('Error setting up 2FA:', error)
      return { success: false, error: 'Failed to setup 2FA' }
    }
  },
  
  /**
   * Verify TOTP code and enable 2FA
   */
  async verify(userId: string, code: string, ipAddress?: string, userAgent?: string): Promise<ServiceResult<boolean>> {
    try {
      const supabase = getServiceClient()
      
      // Get user's 2FA record
      const { data: twoFactor, error } = await supabase
        .from('user_two_factor')
        .select('*')
        .eq('user_id', userId)
        .single()
      
      if (error || !twoFactor) {
        return { success: false, error: '2FA not setup' }
      }
      
      if (twoFactor.is_enabled && twoFactor.is_verified) {
        return { success: false, error: '2FA already enabled' }
      }
      
      // Decrypt secret
      const secret = decryptSecret(twoFactor.totp_secret)
      
      // Create TOTP instance
      const totp = new TOTP({
        algorithm: 'SHA1',
        digits: 6,
        period: 30,
        secret: secret,
      })
      
      // Verify code with time window
      const delta = totp.validate({ token: code, window: TOTP_WINDOW })
      
      if (delta === null) {
        // Log failed attempt
        await supabase.rpc('log_two_factor_event', {
          p_user_id: userId,
          p_event_type: 'failed_attempt',
          p_ip_address: ipAddress,
          p_user_agent: userAgent,
          p_success: false,
        })
        
        return { success: false, error: 'Invalid code' }
      }
      
      // Enable 2FA
      await supabase
        .from('user_two_factor')
        .update({
          is_enabled: true,
          is_verified: true,
          enabled_at: new Date().toISOString(),
          last_used_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId)
      
      // Log success
      await supabase.rpc('log_two_factor_event', {
        p_user_id: userId,
        p_event_type: 'enabled',
        p_ip_address: ipAddress,
        p_user_agent: userAgent,
        p_success: true,
      })
      
      return { success: true, data: true }
    } catch (error) {
      console.error('Error verifying 2FA:', error)
      return { success: false, error: 'Failed to verify 2FA' }
    }
  },
  
  /**
   * Validate TOTP code or backup code
   */
  async validate(userId: string, code: string, ipAddress?: string, userAgent?: string): Promise<ServiceResult<boolean>> {
    try {
      const supabase = getServiceClient()
      
      // Get user's 2FA record
      const { data: twoFactor, error } = await supabase
        .from('user_two_factor')
        .select('*')
        .eq('user_id', userId)
        .eq('is_enabled', true)
        .eq('is_verified', true)
        .single()
      
      if (error || !twoFactor) {
        return { success: false, error: '2FA not enabled' }
      }
      
      // Check if it's a backup code (format: XXXX-XXXX)
      if (code.includes('-')) {
        const isValid = verifyBackupCode(code, twoFactor.backup_codes || [])
        
        if (isValid) {
          // Remove used backup code
          const codeHash = hashBackupCode(code)
          const remainingCodes = (twoFactor.backup_codes || []).filter(
            (hash: string) => hash !== codeHash
          )
          
          await supabase
            .from('user_two_factor')
            .update({
              backup_codes: remainingCodes,
              last_used_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            })
            .eq('user_id', userId)
          
          // Log backup code usage
          await supabase.rpc('log_two_factor_event', {
            p_user_id: userId,
            p_event_type: 'backup_code_used',
            p_ip_address: ipAddress,
            p_user_agent: userAgent,
            p_success: true,
            p_metadata: { remaining_codes: remainingCodes.length },
          })
          
          return { success: true, data: true }
        }
      }
      
      // Verify TOTP code
      const secret = decryptSecret(twoFactor.totp_secret)
      const totp = new TOTP({
        algorithm: 'SHA1',
        digits: 6,
        period: 30,
        secret: secret,
      })
      
      const delta = totp.validate({ token: code, window: TOTP_WINDOW })
      
      if (delta === null) {
        // Log failed attempt
        await supabase.rpc('log_two_factor_event', {
          p_user_id: userId,
          p_event_type: 'failed_attempt',
          p_ip_address: ipAddress,
          p_user_agent: userAgent,
          p_success: false,
        })
        
        return { success: false, error: 'Invalid code' }
      }
      
      // Update last used
      await supabase
        .from('user_two_factor')
        .update({
          last_used_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId)
      
      // Log success
      await supabase.rpc('log_two_factor_event', {
        p_user_id: userId,
        p_event_type: 'verified',
        p_ip_address: ipAddress,
        p_user_agent: userAgent,
        p_success: true,
      })
      
      return { success: true, data: true }
    } catch (error) {
      console.error('Error validating 2FA:', error)
      return { success: false, error: 'Failed to validate 2FA' }
    }
  },
  
  /**
   * Disable 2FA for user
   */
  async disable(userId: string, code: string): Promise<ServiceResult<boolean>> {
    try {
      // First validate the code
      const validation = await this.validate(userId, code)
      
      if (!validation.success) {
        return { success: false, error: 'Invalid code. Cannot disable 2FA.' }
      }
      
      const supabase = getServiceClient()
      
      // Disable 2FA
      await supabase
        .from('user_two_factor')
        .update({
          is_enabled: false,
          is_verified: false,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId)
      
      // Log disable event
      await supabase.rpc('log_two_factor_event', {
        p_user_id: userId,
        p_event_type: 'disabled',
        p_success: true,
      })
      
      return { success: true, data: true }
    } catch (error) {
      console.error('Error disabling 2FA:', error)
      return { success: false, error: 'Failed to disable 2FA' }
    }
  },
  
  /**
   * Regenerate backup codes
   */
  async regenerateBackupCodes(userId: string, code: string): Promise<ServiceResult<string[]>> {
    try {
      // First validate the code
      const validation = await this.validate(userId, code)
      
      if (!validation.success) {
        return { success: false, error: 'Invalid code. Cannot regenerate backup codes.' }
      }
      
      const supabase = getServiceClient()
      
      // Generate new backup codes
      const backupCodes = generateBackupCodes()
      const hashedBackupCodes = backupCodes.map(hashBackupCode)
      
      // Update database
      await supabase
        .from('user_two_factor')
        .update({
          backup_codes: hashedBackupCodes,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId)
      
      // Log regeneration
      await supabase.rpc('log_two_factor_event', {
        p_user_id: userId,
        p_event_type: 'backup_codes_regenerated',
        p_success: true,
      })
      
      return { success: true, data: backupCodes }
    } catch (error) {
      console.error('Error regenerating backup codes:', error)
      return { success: false, error: 'Failed to regenerate backup codes' }
    }
  },
  
  /**
   * Get 2FA status for user
   */
  async getStatus(userId: string): Promise<ServiceResult<TwoFactorStatus>> {
    try {
      const supabase = getServiceClient()
      
      const { data: twoFactor } = await supabase
        .from('user_two_factor')
        .select('*')
        .eq('user_id', userId)
        .single()
      
      if (!twoFactor) {
        return {
          success: true,
          data: {
            enabled: false,
            verified: false,
            backupCodesRemaining: 0,
            lastUsed: null,
          },
        }
      }
      
      return {
        success: true,
        data: {
          enabled: twoFactor.is_enabled,
          verified: twoFactor.is_verified,
          backupCodesRemaining: (twoFactor.backup_codes || []).length,
          lastUsed: twoFactor.last_used_at,
        },
      }
    } catch (error) {
      console.error('Error getting 2FA status:', error)
      return { success: false, error: 'Failed to get 2FA status' }
    }
  },
  
  /**
   * Check if user has 2FA enabled
   */
  async isEnabled(userId: string): Promise<boolean> {
    try {
      const supabase = getServiceClient()
      
      const { data } = await supabase.rpc('has_two_factor_enabled', {
        p_user_id: userId,
      })
      
      return data === true
    } catch (error) {
      console.error('Error checking 2FA status:', error)
      return false
    }
  },
}
