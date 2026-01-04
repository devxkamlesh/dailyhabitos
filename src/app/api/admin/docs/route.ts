/**
 * Admin Docs API
 * GET /api/admin/docs?path=folder/file.md
 * 
 * Serves documentation files from the /docs folder
 * Requires admin authentication
 */

import { NextRequest, NextResponse } from 'next/server'
import { promises as fs } from 'fs'
import { existsSync } from 'fs'
import path from 'path'
import { validateAdminAuth } from '@/lib/middleware/admin-auth'

export const dynamic = 'force-dynamic'

// Allowed folders to prevent directory traversal
const ALLOWED_FOLDERS = [
  '01-architecture',
  '02-infrastructure', 
  '03-apis',
  '04-page-audits',
  '05-security',
  '06-launch',
  'admin',
  'data-model',
  '_archive',
  '' // root for index
]

/**
 * Find the docs directory - handles both monorepo and standalone setups
 */
function findDocsDir(): string | null {
  const cwd = process.cwd()
  
  // Possible locations for docs folder
  const possiblePaths = [
    path.join(cwd, 'docs'),                           // Running from daily-habit-os
    path.join(cwd, 'daily-habit-os', 'docs'),         // Running from workspace root
    path.join(cwd, '..', 'docs'),                     // One level up
  ]
  
  for (const p of possiblePaths) {
    if (existsSync(p)) {
      return p
    }
  }
  
  return null
}

export async function GET(request: NextRequest) {
  try {
    // Admin auth check
    const authResult = await validateAdminAuth(request)
    if (!authResult.success) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const filePath = searchParams.get('path')

    if (!filePath) {
      return NextResponse.json({ error: 'Path required' }, { status: 400 })
    }

    // Security: Prevent directory traversal
    // Normalize path separators to forward slashes for consistent handling
    const normalizedPath = filePath
      .replace(/\\/g, '/')           // Convert backslashes to forward slashes
      .replace(/\.\.\//g, '')        // Remove ../ patterns anywhere
      .replace(/^\/+/, '')           // Remove leading slashes
    
    // Check if root folder is allowed (first segment of path)
    const rootFolder = normalizedPath.split('/')[0] || ''
    if (!ALLOWED_FOLDERS.includes(rootFolder) && normalizedPath !== '00-index.md') {
      return NextResponse.json({ error: 'Access denied', debug: { rootFolder, normalizedPath } }, { status: 403 })
    }

    // Only allow .md files
    if (!normalizedPath.endsWith('.md')) {
      return NextResponse.json({ error: 'Only markdown files allowed' }, { status: 400 })
    }

    // Find docs directory
    const docsDir = findDocsDir()
    
    if (!docsDir) {
      return NextResponse.json({ 
        error: 'Docs directory not found',
        debug: { cwd: process.cwd() }
      }, { status: 500 })
    }
    
    const fullPath = path.join(docsDir, normalizedPath)

    // Ensure path is within docs directory
    const resolvedDocsDir = path.resolve(docsDir)
    const resolvedFullPath = path.resolve(fullPath)
    if (!resolvedFullPath.startsWith(resolvedDocsDir)) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    // Read file
    try {
      const content = await fs.readFile(fullPath, 'utf-8')
      return NextResponse.json({ 
        success: true, 
        content,
        path: normalizedPath 
      })
    } catch {
      return NextResponse.json({ 
        error: 'File not found',
        debug: { docsDir, fullPath, normalizedPath }
      }, { status: 404 })
    }
  } catch (error) {
    console.error('Docs API error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
