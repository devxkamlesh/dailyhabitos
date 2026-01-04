'use client'

import { FileText, Download, Calendar, TrendingUp, Users, Target, DollarSign } from 'lucide-react'
import { useState } from 'react'

export default function ReportsPage() {
  const [generating, setGenerating] = useState<string | null>(null)

  const reports = [
    { id: 'users', name: 'User Report', description: 'User signups, activity, and retention metrics', icon: Users, color: 'text-blue-400 bg-blue-500/20' },
    { id: 'habits', name: 'Habits Report', description: 'Habit creation, completion rates, and trends', icon: Target, color: 'text-purple-400 bg-purple-500/20' },
    { id: 'revenue', name: 'Revenue Report', description: 'Subscription revenue, conversions, and MRR', icon: DollarSign, color: 'text-emerald-400 bg-emerald-500/20' },
    { id: 'engagement', name: 'Engagement Report', description: 'DAU, MAU, session duration, and feature usage', icon: TrendingUp, color: 'text-orange-400 bg-orange-500/20' },
  ]

  const handleGenerate = async (reportId: string) => {
    setGenerating(reportId)
    // Simulate report generation
    await new Promise(resolve => setTimeout(resolve, 2000))
    setGenerating(null)
    alert('Report generated! Download will start shortly.')
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Reports</h1>
        <p className="text-foreground-muted">Generate and download detailed reports</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {reports.map((report) => {
          const Icon = report.icon
          return (
            <div key={report.id} className="rounded-xl border border-border bg-card p-6">
              <div className="flex items-start gap-4">
                <div className={`p-3 rounded-lg ${report.color}`}>
                  <Icon className="h-6 w-6" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-foreground">{report.name}</h3>
                  <p className="text-sm text-foreground-muted mt-1">{report.description}</p>
                  <div className="flex items-center gap-2 mt-4">
                    <button
                      onClick={() => handleGenerate(report.id)}
                      disabled={generating === report.id}
                      className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50 transition-colors"
                    >
                      {generating === report.id ? (
                        <>Generating...</>
                      ) : (
                        <>
                          <Download className="h-4 w-4" />
                          Generate
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <div className="rounded-xl border border-border bg-card p-6">
        <h2 className="text-lg font-semibold text-foreground mb-4">Custom Report</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label className="block text-sm font-medium text-foreground mb-1">Report Type</label>
            <select className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground">
              <option>User Analytics</option>
              <option>Habit Analytics</option>
              <option>Revenue Analytics</option>
              <option>Full Export</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground mb-1">Date Range</label>
            <select className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground">
              <option>Last 7 days</option>
              <option>Last 30 days</option>
              <option>Last 90 days</option>
              <option>This year</option>
              <option>All time</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground mb-1">Format</label>
            <select className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground">
              <option>CSV</option>
              <option>Excel</option>
              <option>PDF</option>
            </select>
          </div>
        </div>
        <button className="mt-4 flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors">
          <FileText className="h-4 w-4" />
          Generate Custom Report
        </button>
      </div>
    </div>
  )
}
