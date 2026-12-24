'use client'

import { Suspense, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { KeyRound, ShieldCheck } from 'lucide-react'
import { AuthAlert, AuthField, AuthHeading, AuthSubmit } from '@/components/features/auth'
import { useAuth } from '@/components/providers/AuthProvider'
import { safePath } from '@/lib/auth/safe-path'

function CodeForm() {
  const router = useRouter()
  const next = safePath(useSearchParams().get('redirect'))
  const { signInWithCode } = useAuth()

  const [code, setCode] = useState('')
  const [backup, setBackup] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setPending(true)
    setError(null)
    const result = await signInWithCode(code)
    if (!result.success) {
      setError(result.error ?? 'That did not work. Try again.')
      setCode('')
      setPending(false)
      return
    }
    router.push(next)
    router.refresh()
  }

  return (
    <div className="space-y-7">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-card">
        <ShieldCheck className="h-6 w-6 text-primary" aria-hidden="true" />
      </div>
      <AuthHeading
        title="Enter your code"
        subtitle={backup ? 'Use one of the backup codes you saved. Each works once.' : 'Open your authenticator app and type the 6 digits for Habitos.'}
        backTo="/login"
        backLabel="Back to login"
      />

      {error && (
        <AuthAlert tone="error">
          <span id="code-error">{error}</span>
        </AuthAlert>
      )}

      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <AuthField
          key={backup ? 'backup' : 'app'}
          label={backup ? 'Backup code' : '6-digit code'}
          type="text"
          inputMode={backup ? 'text' : 'numeric'}
          value={code}
          onChange={setCode}
          icon={KeyRound}
          placeholder={backup ? 'XXXXX-XXXXX' : '123456'}
          autoComplete="one-time-code"
          required
          autoFocus
          disabled={pending}
          invalid={Boolean(error)}
          errorId="code-error"
        />
        <AuthSubmit pending={pending} pendingLabel="Checking..." disabled={!code.trim()}>
          Log in
        </AuthSubmit>
      </form>

      <button
        type="button"
        onClick={() => {
          setBackup(!backup)
          setCode('')
          setError(null)
        }}
        className="w-full text-center text-sm font-medium text-primary transition-opacity hover:opacity-80"
      >
        {backup ? 'Use the code from my app' : 'I do not have my phone'}
      </button>
    </div>
  )
}

export default function CodePage() {
  return (
    <Suspense fallback={<AuthHeading title="Enter your code" subtitle="Loading..." />}>
      <CodeForm />
    </Suspense>
  )
}
