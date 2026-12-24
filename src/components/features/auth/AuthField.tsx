'use client'

import { useId, useState } from 'react'
import { Eye, EyeOff, type LucideIcon } from 'lucide-react'

interface AuthFieldProps {
  label: string
  type: 'text' | 'email' | 'password'
  value: string
  onChange: (value: string) => void
  icon: LucideIcon
  placeholder?: string
  autoComplete?: string
  required?: boolean
  disabled?: boolean
  autoFocus?: boolean
  inputMode?: 'numeric' | 'text'
  minLength?: number
  /** Rendered to the right of the label, e.g. a "Forgot?" link. */
  action?: React.ReactNode
  /** Persistent helper text below the field. */
  hint?: string
  /** Marks the field invalid for assistive tech and points at the form error. */
  invalid?: boolean
  errorId?: string
}

/**
 * Labelled input used across every auth screen.
 *
 * Password fields get a reveal toggle. It is a real accessibility win rather than
 * decoration: typing a long password blind on a phone is the main reason people
 * mistype it and then blame the login form.
 */
export function AuthField({
  label,
  type,
  value,
  onChange,
  icon: Icon,
  placeholder,
  autoComplete,
  required,
  disabled,
  autoFocus,
  inputMode,
  minLength,
  action,
  hint,
  invalid,
  errorId,
}: AuthFieldProps) {
  const id = useId()
  const hintId = `${id}-hint`
  const [revealed, setRevealed] = useState(false)

  const isPassword = type === 'password'
  const inputType = isPassword && revealed ? 'text' : type

  const describedBy = [hint ? hintId : null, invalid && errorId ? errorId : null]
    .filter(Boolean)
    .join(' ')

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium text-foreground">
          {label}
        </label>
        {action}
      </div>

      <div className="relative">
        <Icon
          className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-foreground-muted"
          aria-hidden="true"
        />
        <input
          id={id}
          type={inputType}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required={required}
          disabled={disabled}
          autoFocus={autoFocus}
          minLength={minLength}
          inputMode={inputMode}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy || undefined}
          className={`w-full rounded-xl border bg-background py-3 pl-11 text-[15px] text-foreground transition-colors placeholder:text-foreground-muted/60 focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 ${
            isPassword ? 'pr-11' : 'pr-4'
          } ${
            invalid
              ? 'border-accent-error/50 focus:border-accent-error focus:ring-accent-error/20'
              : 'border-border focus:border-primary focus:ring-primary/20'
          }`}
        />

        {isPassword && (
          <button
            type="button"
            onClick={() => setRevealed((current) => !current)}
            // Not in the tab order: it sits between the password field and the
            // submit button, so keyboard users would hit it on every sign-in.
            tabIndex={-1}
            aria-label={revealed ? 'Hide password' : 'Show password'}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-foreground-muted transition-colors hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            {revealed ? (
              <EyeOff className="h-[18px] w-[18px]" aria-hidden="true" />
            ) : (
              <Eye className="h-[18px] w-[18px]" aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      {hint && (
        <p id={hintId} className="text-xs text-foreground-muted">
          {hint}
        </p>
      )}
    </div>
  )
}
