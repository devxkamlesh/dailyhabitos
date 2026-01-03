'use client'

import { useState } from 'react'
import { EmptyState } from '@/components/shared/EmptyState'
import { Modal } from '@/components/ui/modal'
import { Lightbulb, Rocket, CheckCircle, Pause, FolderKanban, Plus } from 'lucide-react'

interface Project {
  id: string
  name: string
  description: string
  status: 'idea' | 'in-progress' | 'completed' | 'paused'
  progress: number
  createdAt: string
}

const statusColors = {
  idea: 'bg-blue-500/10 text-blue-500 border-blue-500/20',
  'in-progress': 'bg-amber-500/10 text-amber-500 border-amber-500/20',
  completed: 'bg-green-500/10 text-green-500 border-green-500/20',
  paused: 'bg-gray-500/10 text-gray-500 border-gray-500/20',
}

const statusIcons = {
  idea: Lightbulb,
  'in-progress': Rocket,
  completed: CheckCircle,
  paused: Pause,
}

const statusLabels = {
  idea: 'Idea',
  'in-progress': 'In Progress',
  completed: 'Completed',
  paused: 'Paused',
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([])
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({ name: '', description: '' })
  const [filter, setFilter] = useState<'all' | Project['status']>('all')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.name.trim()) return

    const newProject: Project = {
      id: Date.now().toString(),
      name: formData.name.trim(),
      description: formData.description.trim(),
      status: 'idea',
      progress: 0,
      createdAt: new Date().toISOString(),
    }

    setProjects([newProject, ...projects])
    setFormData({ name: '', description: '' })
    setShowForm(false)
  }

  const updateStatus = (id: string, status: Project['status']) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id === id
          ? { ...p, status, progress: status === 'completed' ? 100 : p.progress }
          : p
      )
    )
  }

  const filteredProjects = filter === 'all' ? projects : projects.filter((p) => p.status === filter)

  return (
    <div className="animate-fade-in space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Projects</h1>
          <p className="text-foreground-muted">Track your side projects from idea to shipped</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-hover"
        >
          <Plus className="h-4 w-4" />
          New Project
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {(['all', 'idea', 'in-progress', 'completed', 'paused'] as const).map((status) => (
          <button
            key={status}
            onClick={() => setFilter(status)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-all ${
              filter === status
                ? 'bg-primary text-white'
                : 'bg-surface text-foreground-muted hover:bg-card-hover'
            }`}
          >
            {status === 'all' ? 'All' : (
              <span className="inline-flex items-center gap-1">
                {(() => {
                  const StatusIcon = statusIcons[status]
                  return <StatusIcon className="h-3.5 w-3.5" />
                })()}
                {statusLabels[status]}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Projects Grid */}
      {filteredProjects.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="h-12 w-12 text-foreground-muted" />}
          title={filter === 'all' ? 'No projects yet' : `No ${filter} projects`}
          description="Start tracking your side projects and turn ideas into reality"
          action={
            filter === 'all' && (
              <button
                onClick={() => setShowForm(true)}
                className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm text-white hover:bg-primary-hover"
              >
                Create your first project
              </button>
            )
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProjects.map((project) => (
            <div key={project.id} className="rounded-xl border border-border bg-card p-5">
              <div className="mb-3 flex items-start justify-between">
                <h3 className="font-semibold text-foreground">{project.name}</h3>
                {(() => {
                  const StatusIcon = statusIcons[project.status]
                  return (
                    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs ${statusColors[project.status]}`}>
                      <StatusIcon className="h-3 w-3" />
                      {statusLabels[project.status]}
                    </span>
                  )
                })()}
              </div>
              {project.description && (
                <p className="mb-4 text-sm text-foreground-muted">{project.description}</p>
              )}

              {/* Progress Bar */}
              <div className="mb-3">
                <div className="mb-1 flex justify-between text-xs text-foreground-muted">
                  <span>Progress</span>
                  <span>{project.progress}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-surface">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${project.progress}%` }}
                  />
                </div>
              </div>

              {/* Quick Actions */}
              <div className="flex flex-wrap gap-2">
                {project.status !== 'in-progress' && (
                  <button
                    onClick={() => updateStatus(project.id, 'in-progress')}
                    className="rounded-lg bg-amber-500/10 px-3 py-1.5 text-xs text-amber-500 hover:bg-amber-500/20"
                  >
                    Start
                  </button>
                )}
                {project.status !== 'completed' && (
                  <button
                    onClick={() => updateStatus(project.id, 'completed')}
                    className="rounded-lg bg-green-500/10 px-3 py-1.5 text-xs text-green-500 hover:bg-green-500/20"
                  >
                    Complete
                  </button>
                )}
                {project.status === 'in-progress' && (
                  <button
                    onClick={() => updateStatus(project.id, 'paused')}
                    className="rounded-lg bg-gray-500/10 px-3 py-1.5 text-xs text-gray-500 hover:bg-gray-500/20"
                  >
                    Pause
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* New Project Modal */}
      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title="New Project">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">
              Project Name <span className="text-accent-error">*</span>
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., My Awesome App"
              className="w-full rounded-lg border border-border bg-surface px-4 py-2.5 text-foreground placeholder:text-foreground-muted focus:border-primary focus:outline-none"
              autoFocus
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="What's this project about?"
              rows={3}
              className="w-full rounded-lg border border-border bg-surface px-4 py-2.5 text-foreground placeholder:text-foreground-muted focus:border-primary focus:outline-none"
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="flex-1 rounded-lg border border-border px-4 py-2.5 text-sm text-foreground-muted hover:bg-surface"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!formData.name.trim()}
              className="flex-1 rounded-lg bg-primary px-4 py-2.5 text-sm text-white hover:bg-primary-hover disabled:opacity-50"
            >
              Create Project
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
