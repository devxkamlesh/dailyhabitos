/**
 * Accessibility Utilities
 * Helper functions for improving accessibility
 */

// ============================================
// ARIA Utilities
// ============================================

/**
 * Generate unique IDs for ARIA attributes
 */
let idCounter = 0
export function generateId(prefix = 'id'): string {
  idCounter += 1
  return `${prefix}-${idCounter}-${Date.now()}`
}

/**
 * Create ARIA label props
 */
export function createAriaLabel(label: string, describedBy?: string) {
  return {
    'aria-label': label,
    ...(describedBy && { 'aria-describedby': describedBy }),
  }
}

/**
 * Create ARIA live region props
 */
export function createLiveRegion(politeness: 'polite' | 'assertive' = 'polite', atomic = true) {
  return {
    'aria-live': politeness,
    'aria-atomic': atomic,
    role: 'status',
  }
}

// ============================================
// Keyboard Navigation
// ============================================

/**
 * Handle keyboard navigation for lists
 */
export function handleListKeyboard(
  event: React.KeyboardEvent,
  currentIndex: number,
  itemCount: number,
  onSelect: (index: number) => void,
  options: {
    loop?: boolean
    horizontal?: boolean
  } = {}
) {
  const { loop = true, horizontal = false } = options
  const keys = horizontal ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown']
  const [prevKey, nextKey] = keys

  let newIndex = currentIndex

  switch (event.key) {
    case prevKey:
      event.preventDefault()
      newIndex = currentIndex - 1
      if (newIndex < 0) {
        newIndex = loop ? itemCount - 1 : 0
      }
      onSelect(newIndex)
      break

    case nextKey:
      event.preventDefault()
      newIndex = currentIndex + 1
      if (newIndex >= itemCount) {
        newIndex = loop ? 0 : itemCount - 1
      }
      onSelect(newIndex)
      break

    case 'Home':
      event.preventDefault()
      onSelect(0)
      break

    case 'End':
      event.preventDefault()
      onSelect(itemCount - 1)
      break

    case 'Enter':
    case ' ':
      event.preventDefault()
      onSelect(currentIndex)
      break
  }
}

/**
 * Trap focus within a container
 */
export function trapFocus(container: HTMLElement) {
  const focusableElements = container.querySelectorAll<HTMLElement>(
    'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
  )

  const firstElement = focusableElements[0]
  const lastElement = focusableElements[focusableElements.length - 1]

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key !== 'Tab') return

    if (event.shiftKey) {
      // Shift + Tab
      if (document.activeElement === firstElement) {
        event.preventDefault()
        lastElement?.focus()
      }
    } else {
      // Tab
      if (document.activeElement === lastElement) {
        event.preventDefault()
        firstElement?.focus()
      }
    }
  }

  container.addEventListener('keydown', handleKeyDown)

  // Focus first element
  firstElement?.focus()

  // Return cleanup function
  return () => {
    container.removeEventListener('keydown', handleKeyDown)
  }
}

// ============================================
// Screen Reader Utilities
// ============================================

/**
 * Announce message to screen readers
 */
export function announceToScreenReader(message: string, politeness: 'polite' | 'assertive' = 'polite') {
  const announcement = document.createElement('div')
  announcement.setAttribute('role', 'status')
  announcement.setAttribute('aria-live', politeness)
  announcement.setAttribute('aria-atomic', 'true')
  announcement.className = 'sr-only'
  announcement.textContent = message

  document.body.appendChild(announcement)

  // Remove after announcement
  setTimeout(() => {
    document.body.removeChild(announcement)
  }, 1000)
}

/**
 * Create visually hidden element (screen reader only)
 */
export function createScreenReaderOnly(text: string): HTMLSpanElement {
  const span = document.createElement('span')
  span.className = 'sr-only'
  span.textContent = text
  return span
}

// ============================================
// Focus Management
// ============================================

/**
 * Save and restore focus
 */
export class FocusManager {
  private previousFocus: HTMLElement | null = null

  save() {
    this.previousFocus = document.activeElement as HTMLElement
  }

  restore() {
    if (this.previousFocus && typeof this.previousFocus.focus === 'function') {
      this.previousFocus.focus()
    }
  }

  clear() {
    this.previousFocus = null
  }
}

/**
 * Move focus to element
 */
export function moveFocusTo(selector: string | HTMLElement) {
  const element = typeof selector === 'string' ? document.querySelector<HTMLElement>(selector) : selector

  if (element && typeof element.focus === 'function') {
    element.focus()
    return true
  }

  return false
}

// ============================================
// Color Contrast
// ============================================

/**
 * Calculate relative luminance
 */
function getLuminance(r: number, g: number, b: number): number {
  const [rs, gs, bs] = [r, g, b].map((c) => {
    c = c / 255
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs
}

/**
 * Calculate contrast ratio between two colors
 */
export function getContrastRatio(color1: string, color2: string): number {
  // Parse hex colors
  const hex1 = color1.replace('#', '')
  const hex2 = color2.replace('#', '')

  const r1 = parseInt(hex1.substr(0, 2), 16)
  const g1 = parseInt(hex1.substr(2, 2), 16)
  const b1 = parseInt(hex1.substr(4, 2), 16)

  const r2 = parseInt(hex2.substr(0, 2), 16)
  const g2 = parseInt(hex2.substr(2, 2), 16)
  const b2 = parseInt(hex2.substr(4, 2), 16)

  const lum1 = getLuminance(r1, g1, b1)
  const lum2 = getLuminance(r2, g2, b2)

  const brightest = Math.max(lum1, lum2)
  const darkest = Math.min(lum1, lum2)

  return (brightest + 0.05) / (darkest + 0.05)
}

/**
 * Check if contrast ratio meets WCAG standards
 */
export function meetsContrastRequirement(
  color1: string,
  color2: string,
  level: 'AA' | 'AAA' = 'AA',
  size: 'normal' | 'large' = 'normal'
): boolean {
  const ratio = getContrastRatio(color1, color2)

  if (level === 'AAA') {
    return size === 'large' ? ratio >= 4.5 : ratio >= 7
  }

  return size === 'large' ? ratio >= 3 : ratio >= 4.5
}

// ============================================
// Reduced Motion
// ============================================

/**
 * Check if user prefers reduced motion
 */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Get animation duration based on user preference
 */
export function getAnimationDuration(defaultDuration: number): number {
  return prefersReducedMotion() ? 0 : defaultDuration
}

// ============================================
// Skip Links
// ============================================

/**
 * Create skip link for keyboard navigation
 */
export function createSkipLink(targetId: string, label: string): HTMLAnchorElement {
  const link = document.createElement('a')
  link.href = `#${targetId}`
  link.className = 'skip-link sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-primary focus:text-primary-foreground focus:rounded-lg'
  link.textContent = label

  link.addEventListener('click', (e) => {
    e.preventDefault()
    const target = document.getElementById(targetId)
    if (target) {
      target.focus()
      target.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  })

  return link
}

// ============================================
// Form Accessibility
// ============================================

/**
 * Associate label with input
 */
export function associateLabelWithInput(labelId: string, inputId: string) {
  return {
    label: { id: labelId, htmlFor: inputId },
    input: { id: inputId, 'aria-labelledby': labelId },
  }
}

/**
 * Create error message props
 */
export function createErrorMessageProps(errorId: string, hasError: boolean) {
  return {
    container: {
      id: errorId,
      role: 'alert',
      'aria-live': 'polite' as const,
    },
    input: {
      'aria-invalid': hasError,
      'aria-describedby': hasError ? errorId : undefined,
    },
  }
}

// ============================================
// Modal Accessibility
// ============================================

/**
 * Handle modal accessibility
 */
export function setupModalAccessibility(modalElement: HTMLElement) {
  // Set ARIA attributes
  modalElement.setAttribute('role', 'dialog')
  modalElement.setAttribute('aria-modal', 'true')

  // Trap focus
  const cleanup = trapFocus(modalElement)

  // Prevent body scroll
  const originalOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'

  // Return cleanup function
  return () => {
    cleanup()
    document.body.style.overflow = originalOverflow
  }
}

// ============================================
// Tooltip Accessibility
// ============================================

/**
 * Create accessible tooltip props
 */
export function createTooltipProps(tooltipId: string) {
  return {
    trigger: {
      'aria-describedby': tooltipId,
    },
    tooltip: {
      id: tooltipId,
      role: 'tooltip',
    },
  }
}
