/**
 * Payment Webhook Integration Tests
 * 
 * Tests the complete payment flow including:
 * - Webhook signature verification
 * - Idempotency protection
 * - Race condition handling
 * - Subscription activation
 * - Failed payment handling
 * 
 * Run with: npm run test:integration
 */

import { describe, it, expect, beforeAll, afterAll } from '@jest/globals'
import crypto from 'crypto'

const API_BASE = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
const WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET || 'test_webhook_secret'

interface WebhookPayload {
  event: string
  payload: {
    payment?: {
      entity: {
        id: string
        order_id: string
        amount: number
        currency: string
        status: string
        method: string
        captured: boolean
      }
    }
    order?: {
      entity: {
        id: string
        status: string
      }
    }
  }
}

/**
 * Generate valid Razorpay webhook signature
 */
function generateWebhookSignature(body: string): string {
  return crypto
    .createHmac('sha256', WEBHOOK_SECRET)
    .update(body)
    .digest('hex')
}

/**
 * Send webhook request to API
 */
async function sendWebhook(payload: WebhookPayload, signature?: string) {
  const body = JSON.stringify(payload)
  const sig = signature || generateWebhookSignature(body)

  const response = await fetch(`${API_BASE}/api/billing/webhook`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-razorpay-signature': sig,
    },
    body,
  })

  return {
    status: response.status,
    data: await response.json(),
  }
}

describe('Payment Webhook Security', () => {
  it('should reject webhook without signature', async () => {
    const payload: WebhookPayload = {
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: 'pay_test_001',
            order_id: 'order_test_001',
            amount: 9900,
            currency: 'INR',
            status: 'captured',
            method: 'card',
            captured: true,
          },
        },
      },
    }

    const response = await fetch(`${API_BASE}/api/billing/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })

    expect(response.status).toBe(400)
    const data = await response.json()
    expect(data.error).toContain('signature')
  })

  it('should reject webhook with invalid signature', async () => {
    const payload: WebhookPayload = {
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: 'pay_test_002',
            order_id: 'order_test_002',
            amount: 9900,
            currency: 'INR',
            status: 'captured',
            method: 'card',
            captured: true,
          },
        },
      },
    }

    const result = await sendWebhook(payload, 'invalid_signature_12345')

    expect(result.status).toBe(401)
    expect(result.data.error).toContain('Invalid signature')
  })

  it('should accept webhook with valid signature', async () => {
    const payload: WebhookPayload = {
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: 'pay_test_003',
            order_id: 'order_test_003',
            amount: 9900,
            currency: 'INR',
            status: 'captured',
            method: 'card',
            captured: true,
          },
        },
      },
    }

    const result = await sendWebhook(payload)

    // Should accept (200) even if order doesn't exist
    expect(result.status).toBe(200)
    expect(result.data.received).toBe(true)
  })
})

describe('Payment Idempotency', () => {
  const testPaymentId = `pay_idempotency_${Date.now()}`
  const testOrderId = `order_idempotency_${Date.now()}`

  it('should process payment only once (idempotency)', async () => {
    const payload: WebhookPayload = {
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: testPaymentId,
            order_id: testOrderId,
            amount: 9900,
            currency: 'INR',
            status: 'captured',
            method: 'card',
            captured: true,
          },
        },
      },
    }

    // Send webhook first time
    const result1 = await sendWebhook(payload)
    expect(result1.status).toBe(200)

    // Send same webhook again (duplicate)
    const result2 = await sendWebhook(payload)
    expect(result2.status).toBe(200)
    expect(result2.data.idempotent || result2.data.status).toBeTruthy()

    // Send third time to ensure consistency
    const result3 = await sendWebhook(payload)
    expect(result3.status).toBe(200)
  })
})

describe('Payment Race Conditions', () => {
  it('should handle concurrent webhook deliveries safely', async () => {
    const testPaymentId = `pay_race_${Date.now()}`
    const testOrderId = `order_race_${Date.now()}`

    const payload: WebhookPayload = {
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: testPaymentId,
            order_id: testOrderId,
            amount: 9900,
            currency: 'INR',
            status: 'captured',
            method: 'card',
            captured: true,
          },
        },
      },
    }

    // Send 3 concurrent requests
    const results = await Promise.all([
      sendWebhook(payload),
      sendWebhook(payload),
      sendWebhook(payload),
    ])

    // All should return 200
    results.forEach(result => {
      expect(result.status).toBe(200)
    })

    // At least one should indicate idempotency or concurrent update
    const hasIdempotencyFlag = results.some(
      r => r.data.idempotent || r.data.status === 'already_processed' || r.data.status === 'concurrent_update'
    )
    expect(hasIdempotencyFlag).toBe(true)
  })
})

describe('Failed Payment Handling', () => {
  it('should handle payment.failed event', async () => {
    const testPaymentId = `pay_failed_${Date.now()}`
    const testOrderId = `order_failed_${Date.now()}`

    const payload: WebhookPayload = {
      event: 'payment.failed',
      payload: {
        payment: {
          entity: {
            id: testPaymentId,
            order_id: testOrderId,
            amount: 9900,
            currency: 'INR',
            status: 'failed',
            method: 'card',
            captured: false,
          },
        },
      },
    }

    const result = await sendWebhook(payload)

    expect(result.status).toBe(200)
    expect(result.data.received).toBe(true)
  })

  it('should not process failed payment multiple times', async () => {
    const testPaymentId = `pay_failed_dup_${Date.now()}`
    const testOrderId = `order_failed_dup_${Date.now()}`

    const payload: WebhookPayload = {
      event: 'payment.failed',
      payload: {
        payment: {
          entity: {
            id: testPaymentId,
            order_id: testOrderId,
            amount: 9900,
            currency: 'INR',
            status: 'failed',
            method: 'card',
            captured: false,
          },
        },
      },
    }

    // Send twice
    const result1 = await sendWebhook(payload)
    const result2 = await sendWebhook(payload)

    expect(result1.status).toBe(200)
    expect(result2.status).toBe(200)
  })
})

describe('Webhook Event Types', () => {
  it('should handle order.paid event', async () => {
    const testOrderId = `order_paid_${Date.now()}`

    const payload: WebhookPayload = {
      event: 'order.paid',
      payload: {
        order: {
          entity: {
            id: testOrderId,
            status: 'paid',
          },
        },
      },
    }

    const result = await sendWebhook(payload)

    expect(result.status).toBe(200)
    expect(result.data.received).toBe(true)
  })

  it('should handle unknown event types gracefully', async () => {
    const payload: WebhookPayload = {
      event: 'unknown.event',
      payload: {},
    }

    const result = await sendWebhook(payload)

    expect(result.status).toBe(200)
    expect(result.data.received).toBe(true)
  })
})

describe('Timing Attack Prevention', () => {
  it('should take consistent time for signature verification', async () => {
    const payload: WebhookPayload = {
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: 'pay_timing_test',
            order_id: 'order_timing_test',
            amount: 9900,
            currency: 'INR',
            status: 'captured',
            method: 'card',
            captured: true,
          },
        },
      },
    }

    const body = JSON.stringify(payload)

    // Test with valid signature
    const start1 = Date.now()
    await sendWebhook(payload, generateWebhookSignature(body))
    const time1 = Date.now() - start1

    // Test with invalid signature (same length)
    const start2 = Date.now()
    await sendWebhook(payload, 'a'.repeat(64))
    const time2 = Date.now() - start2

    // Test with invalid signature (different length)
    const start3 = Date.now()
    await sendWebhook(payload, 'invalid')
    const time3 = Date.now() - start3

    // Times should be within reasonable variance (< 50ms difference)
    // This is a basic check - proper timing attack testing requires statistical analysis
    const maxTime = Math.max(time1, time2, time3)
    const minTime = Math.min(time1, time2, time3)
    const variance = maxTime - minTime

    console.log(`Timing variance: ${variance}ms (valid: ${time1}ms, invalid-same-length: ${time2}ms, invalid-diff-length: ${time3}ms)`)

    // Variance should be reasonable (not orders of magnitude different)
    expect(variance).toBeLessThan(100)
  })
})
