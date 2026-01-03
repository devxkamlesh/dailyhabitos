'use client'

interface StatCardProps {
  label: string
  value: number
  suffix: string
  icon: React.ElementType
  color: string
  bgColor: string
}

export function StatCard({ label, value, suffix, icon: Icon, color, bgColor }: StatCardProps) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-foreground-muted font-medium">{label}</span>
        <div className={`p-1.5 rounded-lg ${bgColor}`}>
          <Icon size={14} className={color} />
        </div>
      </div>
      <div className={`text-2xl font-bold ${color}`}>
        {value}<span className="text-sm font-normal text-foreground-muted">{suffix}</span>
      </div>
    </div>
  )
}
