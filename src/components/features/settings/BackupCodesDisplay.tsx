'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'

interface BackupCodesDisplayProps {
  codes: string[]
  onConfirm: () => void
}

export function BackupCodesDisplay({ codes, onConfirm }: BackupCodesDisplayProps) {
  const [confirmed, setConfirmed] = useState(false)
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    const codesText = codes.join('\n')
    navigator.clipboard.writeText(codesText)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleDownload = () => {
    const codesText = codes.join('\n')
    const blob = new Blob([codesText], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `2fa-backup-codes-${Date.now()}.txt`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const handlePrint = () => {
    const printWindow = window.open('', '', 'width=600,height=400')
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>2FA Backup Codes</title>
            <style>
              body { font-family: monospace; padding: 20px; }
              h1 { font-size: 18px; margin-bottom: 20px; }
              .code { font-size: 16px; margin: 10px 0; }
              .warning { color: red; margin-top: 20px; font-size: 14px; }
            </style>
          </head>
          <body>
            <h1>Two-Factor Authentication Backup Codes</h1>
            <p>Date: ${new Date().toLocaleDateString()}</p>
            ${codes.map(code => `<div class="code">${code}</div>`).join('')}
            <p class="warning">⚠️ Keep these codes in a secure location. Each code can only be used once.</p>
          </body>
        </html>
      `)
      printWindow.document.close()
      printWindow.print()
    }
  }

  const handleConfirm = () => {
    setConfirmed(true)
    onConfirm()
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 p-4 bg-gray-50 border border-gray-200 rounded-lg">
        {codes.map((code, index) => (
          <div 
            key={index}
            className="bg-white px-3 py-2 rounded border border-gray-300 text-center font-mono text-sm"
          >
            {code}
          </div>
        ))}
      </div>

      <div className="flex gap-2">
        <Button 
          variant="outline" 
          size="sm" 
          onClick={handleCopy}
          className="flex-1"
        >
          {copied ? '✓ Copied' : '📋 Copy All'}
        </Button>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={handleDownload}
          className="flex-1"
        >
          💾 Download
        </Button>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={handlePrint}
          className="flex-1"
        >
          🖨️ Print
        </Button>
      </div>

      <div className="bg-white border border-gray-300 rounded-lg p-4">
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(e) => {
              setConfirmed(e.target.checked)
              if (e.target.checked) {
                onConfirm()
              }
            }}
            className="mt-1 h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
          />
          <span className="text-sm text-gray-700">
            I have saved these backup codes in a secure location. I understand that each code can only be used once 
            and I will need them if I lose access to my authenticator device.
          </span>
        </label>
      </div>
    </div>
  )
}
