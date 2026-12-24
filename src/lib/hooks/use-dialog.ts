import { useEffect, useRef } from 'react'

/** Keeps the keyboard inside an open dialog, closes it with Escape, and puts the focus back afterwards. */
export function useDialog(onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null)
  const close = useRef(onClose)
  useEffect(() => {
    close.current = onClose
  })

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    ref.current?.focus()

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close.current()
      if (event.key !== 'Tab' || !ref.current) return
      const items = ref.current.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), a[href], select, textarea')
      const [first, last] = [items[0], items[items.length - 1]]
      const { activeElement } = document
      if (event.shiftKey && (activeElement === first || activeElement === ref.current)) {
        event.preventDefault()
        last?.focus()
      } else if (!event.shiftKey && activeElement === last) {
        event.preventDefault()
        first?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      before?.focus()
    }
  }, [])

  return ref
}
