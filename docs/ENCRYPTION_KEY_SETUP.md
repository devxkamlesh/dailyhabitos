# Encryption Key Setup Guide

**Critical:** This guide covers setting up the encryption key for 2FA secrets in production.

---

## Generate Encryption Key

### Option 1: OpenSSL (Recommended)
```bash
openssl rand -base64 32
```

**Output Example:**
```
YourBase64EncodedKeyHere1234567890==
```

### Option 2: Node.js
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

### Option 3: Python
```bash
python3 -c "import os, base64; print(base64.b64encode(os.urandom(32)).decode())"
```

---

## Add to Environment

### Local Development
1. Copy the generated key
2. Add to `.env.local`:
```bash
TWO_FACTOR_ENCRYPTION_KEY=YourBase64EncodedKeyHere1234567890==
```

### Vercel Production
1. Go to Vercel Dashboard → Project → Settings → Environment Variables
2. Add new variable:
   - **Name:** `TWO_FACTOR_ENCRYPTION_KEY`
   - **Value:** `YourBase64EncodedKeyHere1234567890==`
   - **Environment:** Production
3. Redeploy application

### Other Platforms
- **Netlify:** Site settings → Environment variables
- **Railway:** Project → Variables
- **Heroku:** Settings → Config Vars
- **AWS:** Systems Manager → Parameter Store
- **Google Cloud:** Secret Manager

---

## Verify Key

Run the security verification script:
```bash
npm run verify:security
```

Expected output:
```
✅ TWO_FACTOR_ENCRYPTION_KEY: Valid 32-byte key configured
```

---

## Key Rotation

### When to Rotate
- Quarterly (recommended)
- If key is compromised
- When employee with access leaves
- After security incident

### Rotation Procedure

⚠️ **WARNING:** Rotating the key will invalidate all existing 2FA setups. Users will need to re-configure 2FA.

1. **Generate new key:**
   ```bash
   openssl rand -base64 32
   ```

2. **Update environment variable** (keep old key temporarily)

3. **Deploy new version**

4. **Notify users** to re-setup 2FA

5. **Remove old key** after grace period

### Future: Zero-Downtime Rotation

For zero-downtime rotation, implement key versioning:
```typescript
// Store key version with encrypted data
const encrypted = `v2:${iv}:${authTag}:${encryptedData}`

// Try multiple keys during decryption
function decryptSecret(encrypted: string): string {
  const [version, ...parts] = encrypted.split(':')
  const key = getKeyForVersion(version)
  return decrypt(parts.join(':'), key)
}
```

---

## Key Storage Best Practices

### ❌ Don't
- Commit to git
- Store in code
- Share via email/Slack
- Store in plain text files
- Use weak keys (< 32 bytes)

### ✅ Do
- Use environment variables
- Use KMS (AWS, Google Cloud, Azure)
- Use HashiCorp Vault
- Use 1Password/LastPass for team sharing
- Rotate regularly
- Audit access logs

---

## Production Recommendations

### Use Key Management Service (KMS)

#### AWS KMS
```typescript
import { KMSClient, DecryptCommand } from '@aws-sdk/client-kms'

async function getEncryptionKey(): Promise<Buffer> {
  const client = new KMSClient({ region: 'us-east-1' })
  const command = new DecryptCommand({
    CiphertextBlob: Buffer.from(process.env.ENCRYPTED_KEY!, 'base64'),
  })
  const response = await client.send(command)
  return Buffer.from(response.Plaintext!)
}
```

#### Google Cloud KMS
```typescript
import { KeyManagementServiceClient } from '@google-cloud/kms'

async function getEncryptionKey(): Promise<Buffer> {
  const client = new KeyManagementServiceClient()
  const [result] = await client.decrypt({
    name: process.env.KMS_KEY_NAME,
    ciphertext: Buffer.from(process.env.ENCRYPTED_KEY!, 'base64'),
  })
  return Buffer.from(result.plaintext!)
}
```

#### HashiCorp Vault
```typescript
import vault from 'node-vault'

async function getEncryptionKey(): Promise<Buffer> {
  const client = vault({
    endpoint: process.env.VAULT_ADDR,
    token: process.env.VAULT_TOKEN,
  })
  const result = await client.read('secret/data/2fa-encryption-key')
  return Buffer.from(result.data.data.key, 'base64')
}
```

---

## Troubleshooting

### Error: "Invalid key length"
**Cause:** Key is not 32 bytes (256 bits)

**Solution:**
```bash
# Verify key length
echo "YourKey==" | base64 -d | wc -c
# Should output: 32

# Generate new key if needed
openssl rand -base64 32
```

### Error: "Invalid encrypted secret format"
**Cause:** Data encrypted with different key or corrupted

**Solution:**
1. Check if key was rotated
2. Verify key is correct in environment
3. User may need to re-setup 2FA

### Warning: "Using derived key"
**Cause:** `TWO_FACTOR_ENCRYPTION_KEY` not set

**Solution:**
```bash
# Generate and set key
export TWO_FACTOR_ENCRYPTION_KEY=$(openssl rand -base64 32)

# Or add to .env.local
echo "TWO_FACTOR_ENCRYPTION_KEY=$(openssl rand -base64 32)" >> .env.local
```

---

## Security Checklist

Before going to production:

- [ ] Generated strong 32-byte key
- [ ] Added to production environment variables
- [ ] Verified key with `npm run verify:security`
- [ ] Documented key location (for team)
- [ ] Set up key rotation schedule
- [ ] Configured access controls
- [ ] Tested 2FA setup with production key
- [ ] Tested 2FA validation with production key
- [ ] Backup key stored securely (encrypted)
- [ ] Key rotation procedure documented

---

## Emergency Key Recovery

If encryption key is lost:

1. **Impact:** All users with 2FA enabled will need to re-setup
2. **Procedure:**
   - Generate new key
   - Update environment variable
   - Clear all 2FA records: `DELETE FROM user_two_factor`
   - Notify users to re-setup 2FA
   - Document incident

3. **Prevention:**
   - Store backup key in secure location
   - Use KMS with automatic backups
   - Document key location for team
   - Test recovery procedure regularly

---

## References

- [NIST Key Management Guidelines](https://csrc.nist.gov/publications/detail/sp/800-57-part-1/rev-5/final)
- [OWASP Cryptographic Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html)
- [AWS KMS Best Practices](https://docs.aws.amazon.com/kms/latest/developerguide/best-practices.html)

---

**Next Steps:**
1. Generate production key
2. Add to Vercel environment variables
3. Run verification script
4. Test 2FA setup in production
5. Document key location for team
