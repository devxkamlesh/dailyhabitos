'use client'

import { useEffect, useState, useCallback } from 'react'
import { 
  Clock, RefreshCw, Play, Pause, CheckCircle, XCircle, AlertTriangle, 
  History, Plus, X, Trash2, Edit, Timer, Calendar, Zap, Settings
} from 'lucide-react'

interface CronJob {
  id: string
  name: string
  description: string
  schedule: string
  endpoint: string
  last_run: string | null
  next_run: string | null
  status: 'active' | 'paused' | 'error'
  last_status: 'success' | 'failed' | 'running' | null
  last_duration: number | null
  error_count: number
  created_at: string
}

interface JobLog {
  id: string
  job_id: string
  status: 'success' | 'failed' | 'running' | 'timeout'
  duration: number | null
  error_message: string | null
  output: string | null
  triggered_by: string | null
  created_at: string
}

const SCHEDULE_PRESETS = [
  { label: 'Every minute', value: '* * * * *' },
  { label: 'Every 5 minutes', value: '*/5 * * * *' },
  { label: 'Every hour', value: '0 * * * *' },
  { label: 'Every 6 hours', value: '0 */6 * * *' },
  { label: 'Daily at midnight', value: '0 0 * * *' },
  { label: 'Daily at 9am', value: '0 9 * * *' },
  { label: 'Weekly (Sunday)', value: '0 0 * * 0' },
  { label: 'Weekly (Monday)', value: '0 0 * * 1' },
  { label: 'Monthly', value: '0 0 1 * *' },
]

export default function CronJobsPage() {
  const [jobs, setJobs] = useState<CronJob[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedJob, setSelectedJob] = useState<CronJob | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [showHistoryModal, setShowHistoryModal] = useState(false)
  const [jobLogs, setJobLogs] = useState<JobLog[]>([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [runningJobs, setRunningJobs] = useState<Set<string>>(new Set())
  const [mounted, setMounted] = useState(false)

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    schedule: '0 0 * * *',
    endpoint: '',
  })

  useEffect(() => {
    setMounted(true)
  }, [])

  const fetchJobs = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/cron-jobs')
      const data = await res.json()
      if (data.success) setJobs(data.data || [])
    } catch (error) {
      console.error('Failed to fetch cron jobs:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchJobs() }, [fetchJobs])

  const toggleJob = async (jobId: string, action: 'pause' | 'resume') => {
    try {
      await fetch(`/api/admin/cron-jobs/${jobId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      })
      setJobs(jobs.map(j => j.id === jobId ? { ...j, status: action === 'pause' ? 'paused' : 'active' } : j))
    } catch (error) {
      console.error('Failed to toggle job:', error)
    }
  }

  const runJob = async (jobId: string) => {
    setRunningJobs(prev => new Set(prev).add(jobId))
    setJobs(jobs.map(j => j.id === jobId ? { ...j, last_status: 'running' } : j))
    
    try {
      const res = await fetch(`/api/admin/cron-jobs/${jobId}/run`, { method: 'POST' })
      const data = await res.json()
      
      if (data.success) {
        setJobs(jobs.map(j => j.id === jobId ? { 
          ...j, 
          last_status: data.data?.status || 'success',
          last_run: new Date().toISOString(),
          last_duration: data.data?.duration || null,
        } : j))
      }
    } catch (error) {
      console.error('Failed to run job:', error)
      setJobs(jobs.map(j => j.id === jobId ? { ...j, last_status: 'failed' } : j))
    } finally {
      setRunningJobs(prev => {
        const next = new Set(prev)
        next.delete(jobId)
        return next
      })
    }
  }

  const deleteJob = async (jobId: string) => {
    if (!confirm('Are you sure you want to delete this cron job?')) return
    try {
      await fetch(`/api/admin/cron-jobs/${jobId}`, { method: 'DELETE' })
      setJobs(jobs.filter(j => j.id !== jobId))
    } catch (error) {
      console.error('Failed to delete job:', error)
    }
  }

  const saveJob = async () => {
    try {
      const res = await fetch('/api/admin/cron-jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })
      const data = await res.json()
      if (data.success) {
        fetchJobs()
        closeModal()
      }
    } catch (error) {
      console.error('Failed to save job:', error)
    }
  }

  const closeModal = () => {
    setShowModal(false)
    setFormData({ name: '', description: '', schedule: '0 0 * * *', endpoint: '' })
  }

  const fetchJobHistory = async (jobId: string) => {
    setHistoryLoading(true)
    try {
      const res = await fetch(`/api/admin/cron-jobs/${jobId}/history`)
      const data = await res.json()
      if (data.success) setJobLogs(data.data || [])
    } catch (error) {
      console.error('Failed to fetch job history:', error)
    } finally {
      setHistoryLoading(false)
    }
  }

  const openHistory = (job: CronJob) => {
    setSelectedJob(job)
    setShowHistoryModal(true)
    fetchJobHistory(job.id)
  }

  const getStatusBadge = (status: string) => {
    const styles: Record<string, { bg: string; text: string }> = {
      active: { bg: 'bg-green-500/20', text: 'text-green-400' },
      paused: { bg: 'bg-amber-500/20', text: 'text-amber-400' },
      error: { bg: 'bg-red-500/20', text: 'text-red-400' },
    }
    return styles[status] || { bg: 'bg-gray-500/20', text: 'text-gray-400' }
  }

  const getLastStatusIcon = (status: string | null, isRunning: boolean) => {
    if (isRunning) return <RefreshCw className="h-4 w-4 text-blue-400 animate-spin" />
    if (status === 'success') return <CheckCircle className="h-4 w-4 text-green-400" />
    if (status === 'failed') return <XCircle className="h-4 w-4 text-red-400" />
    if (status === 'running') return <RefreshCw className="h-4 w-4 text-blue-400 animate-spin" />
    return <Clock className="h-4 w-4 text-gray-400" />
  }

  const formatDuration = (ms: number | null) => {
    if (!ms) return '-'
    if (ms < 1000) return `${ms}ms`
    return `${(ms / 1000).toFixed(2)}s`
  }

  const parseSchedule = (schedule: string) => {
    const preset = SCHEDULE_PRESETS.find(p => p.value === schedule)
    if (preset) return preset.label
    return schedule
  }

  const stats = {
    total: jobs.length,
    active: jobs.filter(j => j.status === 'active').length,
    paused: jobs.filter(j => j.status === 'paused').length,
    errors: jobs.filter(j => j.last_status === 'failed').length,
    successRate: jobs.length > 0 
      ? Math.round((jobs.filter(j => j.last_status === 'success').length / jobs.filter(j => j.last_status).length) * 100) || 0
      : 0,
  }

  if (!mounted) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-card-hover rounded animate-pulse" />
        <div className="grid gap-4 md:grid-cols-4">
          {[...Array(4)].map((_, i) => <div key={i} className="h-24 bg-card-hover rounded-xl animate-pulse" />)}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Clock className="h-7 w-7 text-primary" />
            Cron Jobs
          </h1>
          <p className="text-foreground-muted">Monitor and manage scheduled tasks</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchJobs}
            className="flex items-center gap-2 px-4 py-2 border border-border rounded-lg hover:bg-card-hover"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90"
          >
            <Plus className="h-4 w-4" />
            Add Job
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-5">
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm text-foreground-muted">Total Jobs</p>
            <Settings className="h-4 w-4 text-foreground-muted" />
          </div>
          <p className="text-3xl font-bold text-foreground">{stats.total}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm text-foreground-muted">Active</p>
            <Play className="h-4 w-4 text-green-400" />
          </div>
          <p className="text-3xl font-bold text-green-400">{stats.active}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm text-foreground-muted">Paused</p>
            <Pause className="h-4 w-4 text-amber-400" />
          </div>
          <p className="text-3xl font-bold text-amber-400">{stats.paused}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm text-foreground-muted">Failed</p>
            <AlertTriangle className="h-4 w-4 text-red-400" />
          </div>
          <p className="text-3xl font-bold text-red-400">{stats.errors}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm text-foreground-muted">Success Rate</p>
            <Zap className="h-4 w-4 text-purple-400" />
          </div>
          <p className="text-3xl font-bold text-purple-400">{stats.successRate}%</p>
        </div>
      </div>

      {/* Jobs List */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-6 py-4 bg-card-hover border-b border-border">
          <h2 className="text-lg font-semibold text-foreground">Scheduled Tasks</h2>
        </div>
        
        {loading ? (
          <div className="p-6 space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-20 bg-card-hover rounded-lg animate-pulse" />
            ))}
          </div>
        ) : jobs.length === 0 ? (
          <div className="p-12 text-center">
            <Clock className="h-12 w-12 text-foreground-muted mx-auto mb-4" />
            <p className="text-foreground-muted mb-4">No cron jobs configured</p>
            <button
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90"
            >
              <Plus className="h-4 w-4" />
              Add First Job
            </button>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {jobs.map((job) => {
              const statusStyle = getStatusBadge(job.status)
              const isRunning = runningJobs.has(job.id)
              return (
                <div key={job.id} className="px-6 py-4 hover:bg-card-hover/50">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        {getLastStatusIcon(job.last_status, isRunning)}
                        <h3 className="font-semibold text-foreground">{job.name}</h3>
                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${statusStyle.bg} ${statusStyle.text}`}>
                          {job.status}
                        </span>
                        {job.last_status === 'failed' && job.error_count > 0 && (
                          <span className="px-2 py-0.5 rounded text-xs font-medium bg-red-500/20 text-red-400">
                            {job.error_count} errors
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-foreground-muted mb-3">{job.description}</p>
                      <div className="flex flex-wrap gap-4 text-xs">
                        <span className="flex items-center gap-1 text-foreground-muted">
                          <Timer className="h-3 w-3" />
                          <code className="text-foreground bg-card-hover px-1.5 py-0.5 rounded">{job.schedule}</code>
                          <span className="text-foreground-muted">({parseSchedule(job.schedule)})</span>
                        </span>
                        {job.endpoint && (
                          <span className="flex items-center gap-1 text-foreground-muted">
                            <Zap className="h-3 w-3" />
                            <code className="text-foreground">{job.endpoint}</code>
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-4 text-xs text-foreground-muted mt-2">
                        {job.last_run && (
                          <span className="flex items-center gap-1">
                            <History className="h-3 w-3" />
                            Last: {new Date(job.last_run).toLocaleString()}
                          </span>
                        )}
                        {job.next_run && (
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            Next: {new Date(job.next_run).toLocaleString()}
                          </span>
                        )}
                        {job.last_duration && (
                          <span>Duration: {formatDuration(job.last_duration)}</span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => runJob(job.id)}
                        disabled={isRunning}
                        className="p-2 hover:bg-card-hover rounded-lg text-green-400 disabled:opacity-50"
                        title="Run Now"
                      >
                        {isRunning ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                      </button>
                      <button
                        onClick={() => toggleJob(job.id, job.status === 'active' ? 'pause' : 'resume')}
                        className={`p-2 hover:bg-card-hover rounded-lg ${job.status === 'active' ? 'text-amber-400' : 'text-green-400'}`}
                        title={job.status === 'active' ? 'Pause' : 'Resume'}
                      >
                        {job.status === 'active' ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                      </button>
                      <button
                        onClick={() => openHistory(job)}
                        className="p-2 hover:bg-card-hover rounded-lg text-foreground-muted hover:text-foreground"
                        title="View History"
                      >
                        <History className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => deleteJob(job.id)}
                        className="p-2 hover:bg-card-hover rounded-lg text-red-400"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Cron Expression Help */}
      <div className="rounded-xl border border-border bg-card p-6">
        <h3 className="text-lg font-semibold text-foreground mb-4">Cron Expression Reference</h3>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <p className="text-sm text-foreground-muted mb-2">Format: <code className="text-foreground">minute hour day month weekday</code></p>
            <div className="space-y-1 text-sm">
              <p><code className="text-foreground">*</code> - any value</p>
              <p><code className="text-foreground">*/5</code> - every 5 units</p>
              <p><code className="text-foreground">1,15</code> - at 1 and 15</p>
              <p><code className="text-foreground">1-5</code> - range 1 to 5</p>
            </div>
          </div>
          <div>
            <p className="text-sm text-foreground-muted mb-2">Common Examples:</p>
            <div className="space-y-1 text-sm">
              <p><code className="text-foreground">0 0 * * *</code> - Daily at midnight</p>
              <p><code className="text-foreground">0 */6 * * *</code> - Every 6 hours</p>
              <p><code className="text-foreground">0 9 * * 1</code> - Monday at 9am</p>
              <p><code className="text-foreground">*/15 * * * *</code> - Every 15 minutes</p>
            </div>
          </div>
        </div>
      </div>

      {/* Add Job Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={closeModal}>
          <div className="bg-card border border-border rounded-xl w-full max-w-lg shadow-xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-4 border-b border-border">
              <h2 className="text-lg font-semibold text-foreground">Add Cron Job</h2>
              <button onClick={closeModal} className="p-1 rounded hover:bg-card-hover">
                <X className="h-5 w-5 text-foreground-muted" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">Job Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Daily Cleanup"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="What does this job do?"
                  rows={2}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground resize-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">Schedule</label>
                <select
                  value={formData.schedule}
                  onChange={(e) => setFormData({ ...formData, schedule: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground mb-2"
                >
                  {SCHEDULE_PRESETS.map(preset => (
                    <option key={preset.value} value={preset.value}>{preset.label} ({preset.value})</option>
                  ))}
                </select>
                <input
                  type="text"
                  value={formData.schedule}
                  onChange={(e) => setFormData({ ...formData, schedule: e.target.value })}
                  placeholder="Or enter custom cron expression"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">API Endpoint</label>
                <input
                  type="text"
                  value={formData.endpoint}
                  onChange={(e) => setFormData({ ...formData, endpoint: e.target.value })}
                  placeholder="/api/cron/my-task"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground font-mono"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 px-6 py-4 border-t border-border">
              <button onClick={closeModal} className="px-4 py-2 text-foreground-muted hover:text-foreground">
                Cancel
              </button>
              <button
                onClick={saveJob}
                disabled={!formData.name || !formData.schedule}
                className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50"
              >
                Create Job
              </button>
            </div>
          </div>
        </div>
      )}

      {/* History Modal */}
      {showHistoryModal && selectedJob && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => { setShowHistoryModal(false); setJobLogs([]) }}>
          <div className="bg-card border border-border rounded-xl w-full max-w-3xl shadow-xl max-h-[80vh] flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-4 border-b border-border">
              <div>
                <h2 className="text-lg font-semibold text-foreground">{selectedJob.name}</h2>
                <p className="text-sm text-foreground-muted">Execution History</p>
              </div>
              <button onClick={() => { setShowHistoryModal(false); setJobLogs([]) }} className="p-1 rounded hover:bg-card-hover">
                <X className="h-5 w-5 text-foreground-muted" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto flex-1">
              <div className="grid grid-cols-3 gap-4 mb-6">
                <div className="p-3 rounded-lg bg-card-hover text-center">
                  <p className="text-2xl font-bold text-foreground">{selectedJob.error_count}</p>
                  <p className="text-xs text-foreground-muted">Total Errors</p>
                </div>
                <div className="p-3 rounded-lg bg-card-hover text-center">
                  <p className="text-2xl font-bold text-foreground">{formatDuration(selectedJob.last_duration)}</p>
                  <p className="text-xs text-foreground-muted">Last Duration</p>
                </div>
                <div className="p-3 rounded-lg bg-card-hover text-center">
                  <p className={`text-2xl font-bold ${selectedJob.last_status === 'success' ? 'text-green-400' : selectedJob.last_status === 'failed' ? 'text-red-400' : 'text-foreground'}`}>
                    {selectedJob.last_status || 'N/A'}
                  </p>
                  <p className="text-xs text-foreground-muted">Last Status</p>
                </div>
              </div>
              
              <h3 className="text-sm font-semibold text-foreground mb-3">Recent Executions</h3>
              
              {historyLoading ? (
                <div className="space-y-2">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="h-16 bg-card-hover rounded-lg animate-pulse" />
                  ))}
                </div>
              ) : jobLogs.length === 0 ? (
                <div className="text-center text-foreground-muted py-8">
                  <History className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>No execution history yet</p>
                  <p className="text-xs mt-1">Run the job to see logs here</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {jobLogs.map(log => (
                    <div key={log.id} className={`p-3 rounded-lg border ${log.status === 'success' ? 'border-green-500/30 bg-green-500/5' : log.status === 'failed' ? 'border-red-500/30 bg-red-500/5' : 'border-border bg-card-hover'}`}>
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          {log.status === 'success' ? (
                            <CheckCircle className="h-4 w-4 text-green-400" />
                          ) : log.status === 'failed' ? (
                            <XCircle className="h-4 w-4 text-red-400" />
                          ) : (
                            <RefreshCw className="h-4 w-4 text-blue-400 animate-spin" />
                          )}
                          <span className={`text-sm font-medium capitalize ${log.status === 'success' ? 'text-green-400' : log.status === 'failed' ? 'text-red-400' : 'text-blue-400'}`}>
                            {log.status}
                          </span>
                          {log.duration && (
                            <span className="text-xs text-foreground-muted">({formatDuration(log.duration)})</span>
                          )}
                        </div>
                        <span className="text-xs text-foreground-muted">
                          {new Date(log.created_at).toLocaleString()}
                        </span>
                      </div>
                      {log.error_message && (
                        <p className="text-xs text-red-400 mt-1 font-mono bg-red-500/10 p-2 rounded">{log.error_message}</p>
                      )}
                      {log.output && (
                        <p className="text-xs text-foreground-muted mt-1 font-mono bg-card p-2 rounded overflow-x-auto">{log.output}</p>
                      )}
                      {log.triggered_by && (
                        <p className="text-xs text-foreground-muted mt-1">Triggered manually</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
