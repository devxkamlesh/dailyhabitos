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
// @ts-ignore - NODE_ENV is read-only in TypeScript but can be set in tests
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
// @ts-ignore - Adding test utilities to global
global.testUtils = {
  generateTestId: () => `test_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
  sleep: (ms: number) => new Promise(resolve => setTimeout(resolve, ms)),
}

// Cleanup after all tests
afterAll(async () => {
  // Add any global cleanup here
  await new Promise(resolve => setTimeout(resolve, 1000))
})
