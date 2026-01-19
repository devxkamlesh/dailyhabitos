/**
 * Generate Encryption Key for 2FA
 * 
 * Run: node scripts/generate-encryption-key.js
 * 
 * Generates a secure 32-byte (256-bit) key for AES-256-GCM encryption
 */

const crypto = require('crypto')

// Generate 32 random bytes
const key = crypto.randomBytes(32)

// Encode as base64
const base64Key = key.toString('base64')

console.log('\n===========================================')
console.log('2FA Encryption Key Generated')
console.log('===========================================\n')
console.log('Copy this key to your environment variables:\n')
console.log(`TWO_FACTOR_ENCRYPTION_KEY=${base64Key}`)
console.log('\n===========================================')
console.log('IMPORTANT: Keep this key secure!')
console.log('- Add to Vercel environment variables')
console.log('- Add to .env.local for local development')
console.log('- Never commit to git')
console.log('- Rotate quarterly')
console.log('===========================================\n')

// Verify key length
console.log(`Key length: ${key.length} bytes (${key.length * 8} bits) ✓`)
console.log(`Base64 length: ${base64Key.length} characters\n`)
