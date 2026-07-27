/**
 * Jest Test Setup
 * Runs before all tests
 */

// Load environment variables for testing
import { config } from 'dotenv'
import path from 'path'

// Load .env.local for tests
config({ path: path.resolve(__dirname, '../.env.local') })

// Set test environment
// NODE_ENV is typed read-only, but tests have to set it.
// Using an expect-error directive rather than an ignore directive, so that this
// fails loudly if the type ever stops erroring instead of suppressing nothing.
// @ts-expect-error - assigning to a read-only env property
process.env.NODE_ENV = 'test'

// Increase timeout for integration tests
jest.setTimeout(30000)

// Mock console methods to reduce noise in tests
global.console = {
  ...console,
  log: jest.fn(),
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  // Keep error for debugging
  error: console.error,
}

// Global test utilities
// @ts-expect-error - testUtils is not declared on globalThis
global.testUtils = {
  generateTestId: () => `test_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
  sleep: (ms: number) => new Promise(resolve => setTimeout(resolve, ms)),
}

// Cleanup after all tests
afterAll(async () => {
  // Add any global cleanup here
  await new Promise(resolve => setTimeout(resolve, 1000))
})
