'use client'

/** The server rejects anything shorter. Kept in one place so they cannot drift. */
export const MIN_PASSWORD_LENGTH = 10

interface Strength {
  score: 0 | 1 | 2 | 3 | 4
  label: string
  bar: string
  text: string
}

/**
 * Scores a password by length first, variety second.
 *
 * Length is weighted deliberately: a long passphrase beats a short password with
 * a symbol bolted on, which is what current NIST guidance says and what composition
 * rules get wrong.
 */
export function scorePassword(password: string): Strength {
  if (!password) {
    return { score: 0, label: '', bar: 'bg-foreground-muted/20', text: 'text-foreground-muted' }
  }

  if (password.length < MIN_PASSWORD_LENGTH) {
    return {
      score: 1,
      label: `Too short — ${MIN_PASSWORD_LENGTH - password.length} more to go`,
      bar: 'bg-accent-error',
      text: 'text-accent-error',
    }
  }

  const variety =
    Number(/[a-z]/.test(password)) +
    Number(/[A-Z]/.test(password)) +
    Number(/[0-9]/.test(password)) +
    Number(/[^A-Za-z0-9]/.test(password))

  if (password.length >= 16 || (password.length >= 12 && variety >= 3)) {
    return { score: 4, label: 'Strong', bar: 'bg-accent-success', text: 'text-accent-success' }
  }

  if (password.length >= 12 || variety >= 3) {
    return { score: 3, label: 'Good', bar: 'bg-primary', text: 'text-primary' }
  }

  return { score: 2, label: 'Fair', bar: 'bg-accent-warning', text: 'text-accent-warning' }
}

export function PasswordStrength({ password }: { password: string }) {
  const strength = scorePassword(password)

  if (!password) return null

  return (
    <div className="space-y-1.5">
      <div className="flex gap-1" aria-hidden="true">
        {[1, 2, 3, 4].map((segment) => (
          <span
            key={segment}
            className={`h-1 flex-1 rounded-full transition-colors ${
              segment <= strength.score ? strength.bar : 'bg-foreground-muted/20'
            }`}
          />
        ))}
      </div>
      {/* aria-live so the strength is announced as it changes, not just painted. */}
      <p className="text-xs text-foreground-muted" aria-live="polite">
        Password strength: <span className={strength.text}>{strength.label}</span>
      </p>
    </div>
  )
}
