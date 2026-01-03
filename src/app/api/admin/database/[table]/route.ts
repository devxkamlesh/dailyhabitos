/**
 * DISABLED: Direct Database Table Access
 * 
 * This endpoint has been disabled for security reasons.
 * Direct table access poses significant security risks:
 * - Potential data exposure of sensitive fields
 * - No field-level access control
 * - Risk of exposing internal schema details
 * 
 * Use specific admin endpoints instead:
 * - /api/admin/users - User management
 * - /api/admin/metrics - System metrics
 * - /api/admin/analytics - Analytics data
 */

import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET() {
  return NextResponse.json(
    { 
      success: false, 
      error: 'This endpoint has been disabled for security reasons. Use specific admin endpoints instead.' 
    }, 
    { status: 403 }
  )
}

export async function POST() {
  return NextResponse.json(
    { 
      success: false, 
      error: 'This endpoint has been disabled for security reasons.' 
    }, 
    { status: 403 }
  )
}

export async function PUT() {
  return NextResponse.json(
    { 
      success: false, 
      error: 'This endpoint has been disabled for security reasons.' 
    }, 
    { status: 403 }
  )
}

export async function DELETE() {
  return NextResponse.json(
    { 
      success: false, 
      error: 'This endpoint has been disabled for security reasons.' 
    }, 
    { status: 403 }
  )
}
