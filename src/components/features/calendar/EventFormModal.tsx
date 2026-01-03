'use client'

import { useState } from 'react'
import { X, Save, Loader2, Trash2, Clock, MapPin, AlignLeft, Bell, PlusCircle, Minus, Type, ChevronDown, Check, Calendar as CalendarIcon } from 'lucide-react'
import { EventFormData, GoogleCalendarEvent, eventColors, reminderOptions } from './types'

interface EventFormModalProps {
  formData: EventFormData
  setFormData: (data: EventFormData) => void
  editingEvent: GoogleCalendarEvent | null
  saving: boolean
  deleting: boolean
  onSave: () => void
  onDelete: () => void
  onClose: () => void
}

function SmoothSelect({ value, onChange, options, className = '' }: { 
  value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; className?: string 
}) {
  const [isOpen, setIsOpen] = useState(false)
  const selected = options.find(o => o.value === value)
  
  return (
    <div className={`relative ${className}`}>
      <button type="button" onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between gap-2 px-3 py-2.5 bg-surface border border-border rounded-lg hover:border-primary/50 focus:outline-none focus:ring-2 focus:ring-primary transition text-sm text-left">
        <span className={selected ? 'text-foreground' : 'text-foreground-muted'}>{selected?.label || 'Select...'}</span>
        <ChevronDown size={16} className={`text-foreground-muted transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>
      {isOpen && (
        <div className="absolute z-10 w-full mt-1 py-1 bg-card border border-border rounded-xl shadow-lg max-h-60 overflow-y-auto">
          {options.map(opt => (
            <button key={opt.value} type="button" onClick={() => { onChange(opt.value); setIsOpen(false) }}
              className={`w-full flex items-center justify-between px-3 py-2 text-sm text-left hover:bg-surface transition ${value === opt.value ? 'text-primary bg-primary/5' : 'text-foreground'}`}>
              <span>{opt.label}</span>
              {value === opt.value && <Check size={14} className="text-primary" />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export function EventFormModal({ formData, setFormData, editingEvent, saving, deleting, onSave, onDelete, onClose }: EventFormModalProps) {
  return (
    <div className="fixed inset-0 flex items-center justify-center z-40 p-4 bg-black/50">
      <div className="bg-card rounded-2xl border border-border w-full max-w-xl max-h-[90vh] overflow-hidden shadow-xl">
        {/* Header */}
        <div className="relative bg-surface px-4 py-3 border-b border-border">
          <button onClick={onClose} className="absolute top-2.5 right-3 p-1.5 hover:bg-card rounded-full transition">
            <X size={18} />
          </button>
          <div className="flex items-center gap-2.5">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${eventColors[formData.colorId]?.bg || 'bg-primary/10'}`}>
              <CalendarIcon size={18} className={eventColors[formData.colorId]?.text || 'text-primary'} />
            </div>
            <div>
              <h2 className="text-base font-semibold text-foreground">{editingEvent ? 'Edit Event' : 'New Event'}</h2>
              <p className="text-xs text-foreground-muted">
                {formData.startDate ? new Date(formData.startDate).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) : 'Select date'}
              </p>
            </div>
          </div>
        </div>
        
        <div className="p-4 space-y-4 max-h-[65vh] overflow-y-auto">
          {/* Title */}
          <div className="relative">
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted"><Type size={16} /></div>
            <input type="text" value={formData.summary} onChange={(e) => setFormData({ ...formData, summary: e.target.value })}
              placeholder="Add title" className="w-full pl-10 pr-3 py-2.5 bg-surface border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary font-medium placeholder:text-foreground-muted transition text-sm" />
          </div>

          {/* All Day Toggle */}
          <div className="flex items-center justify-between p-3 bg-surface rounded-lg border border-border">
            <div className="flex items-center gap-2"><Clock size={16} className="text-foreground-muted" /><span className="text-sm font-medium text-foreground">All day</span></div>
            <button onClick={() => setFormData({ ...formData, allDay: !formData.allDay })}
              className={`relative w-10 h-6 rounded-full transition ${formData.allDay ? 'bg-primary' : 'bg-border'}`}>
              <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow-md transition-transform ${formData.allDay ? 'translate-x-5' : 'translate-x-1'}`} />
            </button>
          </div>

          {/* Date & Time */}
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1.5">
              <label className="text-[10px] font-semibold text-foreground-muted uppercase tracking-wide">Start</label>
              <input type="date" value={formData.startDate} onChange={(e) => setFormData({ ...formData, startDate: e.target.value, endDate: formData.endDate || e.target.value })}
                className="w-full px-3 py-2 bg-surface border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary transition text-sm" />
              {!formData.allDay && (
                <input type="time" value={formData.startTime} onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                  className="w-full px-3 py-2 bg-surface border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary transition text-sm" />
              )}
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-semibold text-foreground-muted uppercase tracking-wide">End</label>
              <input type="date" value={formData.endDate} onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                className="w-full px-3 py-2 bg-surface border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary transition text-sm" />
              {!formData.allDay && (
                <input type="time" value={formData.endTime} onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                  className="w-full px-3 py-2 bg-surface border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary transition text-sm" />
              )}
            </div>
          </div>

          {/* Location */}
          <div className="relative">
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted"><MapPin size={16} /></div>
            <input type="text" value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              placeholder="Add location" className="w-full pl-10 pr-3 py-2.5 bg-surface border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary transition text-sm" />
          </div>

          {/* Description */}
          <div className="relative">
            <div className="absolute left-3 top-3 text-foreground-muted"><AlignLeft size={16} /></div>
            <textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Add description" rows={2} className="w-full pl-10 pr-3 py-2.5 bg-surface border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary resize-none transition text-sm" />
          </div>

          {/* Reminders */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-xs font-semibold text-foreground-muted uppercase tracking-wide"><Bell size={14} /> Reminders</label>
              {formData.reminders.length < 5 && (
                <button onClick={() => setFormData({ ...formData, reminders: [...formData.reminders, '30'] })}
                  className="flex items-center gap-1 text-xs text-primary hover:underline"><PlusCircle size={14} /> Add</button>
              )}
            </div>
            <div className="space-y-2">
              {formData.reminders.map((reminder, index) => (
                <div key={index} className="flex items-center gap-2">
                  <SmoothSelect value={reminder} onChange={(value) => {
                    const newReminders = [...formData.reminders]; newReminders[index] = value
                    setFormData({ ...formData, reminders: newReminders })
                  }} options={reminderOptions} className="flex-1" />
                  {formData.reminders.length > 1 && (
                    <button onClick={() => setFormData({ ...formData, reminders: formData.reminders.filter((_, i) => i !== index) })}
                      className="p-2 text-accent-error hover:bg-accent-error/10 rounded-lg transition"><Minus size={16} /></button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Color Picker */}
          <div className="space-y-2">
            <label className="text-[10px] font-semibold text-foreground-muted uppercase tracking-wide">Color</label>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(eventColors).map(([id, color]) => (
                <button key={id} onClick={() => setFormData({ ...formData, colorId: id })}
                  className={`relative w-7 h-7 rounded-lg border transition ${color.bg} 
                    ${formData.colorId === id ? 'ring-2 ring-primary scale-110 border-primary/30' : 'border-transparent hover:scale-105'}`}
                  title={color.name}>
                  {formData.colorId === id && <div className="absolute inset-0 flex items-center justify-center"><div className="w-1.5 h-1.5 bg-foreground rounded-full" /></div>}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-4 py-3 border-t border-border bg-surface">
          <div>
            {editingEvent && (
              <button onClick={onDelete} disabled={deleting}
                className="flex items-center gap-1.5 px-3 py-2 bg-accent-error/10 border border-accent-error/30 text-accent-error rounded-lg hover:bg-accent-error/20 transition disabled:opacity-50 text-sm font-medium">
                {deleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />} Delete
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button onClick={onClose} className="px-4 py-2 bg-card border border-border rounded-lg hover:bg-surface transition text-sm font-medium">Cancel</button>
            <button onClick={onSave} disabled={saving || !formData.summary.trim()}
              className="flex items-center gap-1.5 px-4 py-2 bg-primary text-white rounded-lg hover:opacity-90 transition disabled:opacity-50 text-sm font-medium">
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} {editingEvent ? 'Save' : 'Create'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
