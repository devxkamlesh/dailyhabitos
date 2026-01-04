'use client'

import { useState } from 'react'
import { Download, FileJson, FileSpreadsheet, Lock, HardDrive } from 'lucide-react'

interface DataExportProps {
  availableFormats: { csv: boolean; json: boolean }
  onExport: (exportType: 'habits' | 'journal' | 'all', format: 'csv' | 'json') => Promise<object | null>
}

export function DataExport({ availableFormats, onExport }: DataExportProps) {
  const [exporting, setExporting] = useState(false)
  const [exportType, setExportType] = useState<'habits' | 'journal' | 'all'>('all')

  const canExportCSV = availableFormats.csv
  const canExportJSON = availableFormats.json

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
      a.download = `daily-habit-os-${exportType}.${format}`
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

      {!canExportCSV ? (
        <div className="flex items-center gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
          <Lock className="h-5 w-5 text-amber-500" />
          <div>
            <p className="text-sm font-medium text-amber-500">Upgrade Required</p>
            <p className="text-xs text-foreground-muted">Pro or Premium plan needed to export data</p>
          </div>
        </div>
      ) : (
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

            {canExportJSON ? (
              <button
                onClick={() => handleExport('json')}
                disabled={exporting}
                className="flex-1 flex items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 py-3 text-sm font-medium text-foreground transition-all hover:bg-surface/80 disabled:opacity-50"
              >
                <FileJson className="h-4 w-4" />
                Export JSON
              </button>
            ) : (
              <div className="flex-1 flex items-center justify-center gap-2 rounded-xl border border-border/50 px-4 py-3 text-sm text-foreground-muted">
                <FileJson className="h-4 w-4" />
                JSON (Premium)
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
