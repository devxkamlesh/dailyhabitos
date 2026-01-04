import { ReactNode } from 'react'

interface EmptyStateProps {
  icon?: ReactNode
  title: string
  description?: string
  action?: ReactNode
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface/50 py-12 text-center">
      {icon && <div className="mb-3">{icon}</div>}
      <h3 className="mb-2 text-lg font-medium text-foreground">{title}</h3>
      {description && <p className="mb-4 max-w-sm text-foreground-muted">{description}</p>}
      {action}
    </div>
  )
}
