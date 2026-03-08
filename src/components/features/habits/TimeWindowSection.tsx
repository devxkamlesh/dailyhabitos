'use client'

import { Clock, Star } from 'lucide-react'

interface TimeWindowSectionProps {
  startTime: string
  endTime: string
  reminderTime: string
  onStartTimeChange: (time: string) => void
  onEndTimeChange: (time: string) => void
  onReminderTimeChange: (time: string) => void
  timePresets: { label: string; time: string }[]
}

export function TimeWindowSection({
  startTime,
  endTime,
  reminderTime,
  onStartTimeChange,
  onEndTimeChange,
  onReminderTimeChange,
  timePresets,
}: TimeWindowSectionProps) {
  const isScheduled = !!(startTime || endTime)

  const handleAnytimeClick = () => {
    onStartTimeChange('')
    onEndTimeChange('')
    onReminderTimeChange('')
  }

  const handleScheduledClick = () => {
    if (!startTime) onStartTimeChange('09:00')
  }

  const applyTimePreset = (time: string) => {
    onStartTimeChange(time)
    onReminderTimeChange(time)
  }

  return (
    <div>
      <label className="mb-3 flex items-center gap-2 text-sm font-medium">
        <Clock size={16} />
        Time Window
      </label>

      {/* Explanation */}
      <div className="mb-4 rounded-xl border border-border bg-surface/50 p-3 text-xs text-foreground-muted">
        <p className="mb-2 font-medium text-foreground">Choose your tracking style:</p>
        <div className="space-y-1.5">
          <p className="flex items-start gap-2">
            <Star size={12} className="text-accent-warning mt-0.5 flex-shrink-0" />
            <span>
              <strong className="text-foreground">Anytime:</strong> Flexible - complete whenever during the day
              <span className="block text-[10px] mt-0.5 opacity-75">Perfect for: "Drink water", "Take vitamins", "Stretch"</span>
            </span>
          </p>
          <p className="flex items-start gap-2">
            <Clock size={12} className="text-primary mt-0.5 flex-shrink-0" />
            <span>
              <strong className="text-foreground">Scheduled:</strong> Specific time window for your routine
              <span className="block text-[10px] mt-0.5 opacity-75">Perfect for: "8 AM meditation", "7 PM workout", "10 PM reading"</span>
            </span>
          </p>
        </div>
      </div>

      {/* Anytime/Scheduled Toggle - For ALL types */}
      <div className="mb-4 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={handleAnytimeClick}
          className={`flex items-center gap-2.5 rounded-xl border-2 px-5 py-3 text-sm font-medium transition-all ${
            !isScheduled
              ? 'border-accent-warning bg-accent-warning text-white shadow-lg shadow-accent-warning/20'
              : 'border-border bg-background text-foreground-muted hover:border-accent-warning/50 hover:bg-accent-warning/5'
          }`}
        >
          <Star size={18} />
          <div className="text-left">
            <div className="font-semibold">Anytime</div>
            <div className="text-xs opacity-90">Flexible schedule</div>
          </div>
        </button>
        <button
          type="button"
          onClick={handleScheduledClick}
          className={`flex items-center gap-2.5 rounded-xl border-2 px-5 py-3 text-sm font-medium transition-all ${
            isScheduled
              ? 'border-primary bg-primary/10 text-primary'
              : 'border-border bg-background text-foreground-muted hover:border-primary/50 hover:bg-primary/5'
          }`}
        >
          <Clock size={18} />
          <div className="text-left">
            <div className="font-semibold">Scheduled</div>
            <div className="text-xs opacity-90">Specific time</div>
          </div>
        </button>
      </div>

      {/* Visual Indicator */}
      <div className="mb-4 rounded-xl border border-border bg-surface p-3">
        {isScheduled ? (
          <div className="flex items-center gap-2 text-sm">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
              <Clock size={16} className="text-primary" />
            </div>
            <div>
              <div className="font-medium text-foreground">⏰ Scheduled Time Window</div>
              <div className="text-xs text-foreground-muted">Complete during your set time</div>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-sm">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-warning/10">
              <Star size={16} className="text-accent-warning" />
            </div>
            <div>
              <div className="font-medium text-foreground">🌟 Anytime (Flexible)</div>
              <div className="text-xs text-foreground-muted">Complete whenever works for you</div>
            </div>
          </div>
        )}
      </div>

      {/* Time inputs - show only when scheduled */}
      {isScheduled && (
        <>
          <div className="mb-3">
            <p className="mb-2 text-xs font-medium text-foreground-muted">Quick select:</p>
            <div className="flex flex-wrap gap-2">
              {timePresets.map((preset) => (
                <button
                  key={preset.time}
                  type="button"
                  onClick={() => applyTimePreset(preset.time)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-all ${
                    startTime === preset.time
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border bg-background text-foreground-muted hover:border-primary/50'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-foreground-muted">
                Start Time *
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => onStartTimeChange(e.target.value)}
                placeholder="09:00"
                className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-foreground transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-foreground-muted">
                End Time (Optional)
              </label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => onEndTimeChange(e.target.value)}
                placeholder="10:00"
                className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-foreground transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-foreground-muted">
                Reminder
              </label>
              <input
                type="time"
                value={reminderTime}
                onChange={(e) => onReminderTimeChange(e.target.value)}
                placeholder="08:45"
                className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-foreground transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>
        </>
      )}

      {/* Reminder only for anytime habits */}
      {!isScheduled && (
        <div className="rounded-xl border border-border bg-surface/50 p-4">
          <label className="mb-2 block text-sm font-medium text-foreground">
            Daily Reminder (Optional)
          </label>
          <p className="mb-3 text-xs text-foreground-muted">
            Get a reminder to complete this habit anytime during the day
          </p>
          <input
            type="time"
            value={reminderTime}
            onChange={(e) => onReminderTimeChange(e.target.value)}
            placeholder="09:00"
            className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-foreground transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>
      )}
    </div>
  )
}
