'use client'

import { useState } from 'react'
import { Download, FileJson, FileSpreadsheet, HardDrive } from 'lucide-react'

interface DataExportProps {
  onExport: (exportType: 'habits' | 'journal' | 'all', format: 'csv' | 'json') => Promise<object | null>
}

export function DataExport({ onExport }: DataExportProps) {
  const [exporting, setExporting] = useState(false)
  const [exportType, setExportType] = useState<'habits' | 'journal' | 'all'>('all')

  const handleExport = async (format: 'csv' | 'json') => {
    setExporting(true)
    const data = await onExport(exportType, format)
    setExporting(false)

    if (data) {
      const blob = new Blob(
        [format === 'json' ? JSON.stringify(data, null, 2) : convertToCSV(data)],
        { type: format === 'json' ? 'application/json' : 'text/csv' }
      )
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `habitos-${exportType}.${format}`
      a.click()
      URL.revokeObjectURL(url)
    }
  }

  const convertToCSV = (data: any): string => {
    if (data.habits) {
      const headers = ['name', 'category', 'frequency', 'current_streak', 'created_at']
      const rows = data.habits.map((h: any) => headers.map(k => h[k] || '').join(','))
      return [headers.join(','), ...rows].join('\n')
    }
    return JSON.stringify(data)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10">
          <HardDrive className="h-5 w-5 text-emerald-500" />
        </div>
        <div>
          <h3 className="text-sm font-medium text-foreground">Export Data</h3>
          <p className="text-xs text-foreground-muted mt-0.5">Download your habits and journal data</p>
        </div>
      </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-xs font-medium text-foreground-muted">What to export</label>
            <div className="grid grid-cols-3 gap-2">
              {(['all', 'habits', 'journal'] as const).map((type) => (
                <button
                  key={type}
                  onClick={() => setExportType(type)}
                  className={`rounded-xl border px-4 py-2.5 text-sm font-medium transition-all ${
                    exportType === type
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border text-foreground-muted hover:border-primary/50'
                  }`}
                >
                  {type === 'all' ? 'All Data' : type.charAt(0).toUpperCase() + type.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => handleExport('csv')}
              disabled={exporting}
              className="flex-1 flex items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 py-3 text-sm font-medium text-foreground transition-all hover:bg-surface/80 disabled:opacity-50"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Export CSV
            </button>
            <button
              onClick={() => handleExport('json')}
              disabled={exporting}
              className="flex-1 flex items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 py-3 text-sm font-medium text-foreground transition-all hover:bg-surface/80 disabled:opacity-50"
            >
              <FileJson className="h-4 w-4" />
              Export JSON
            </button>
          </div>
        </div>
    </div>
  )
}
