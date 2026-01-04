/**
 * Health Check Endpoint
 * GET /api/health
 */

import { NextResponse } from 'next/server'

export async function GET() {
  const response = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || '1.0.0'
  }
  
  return NextResponse.json(response)
}
