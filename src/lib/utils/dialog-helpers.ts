/**
 * Dialog Helpers
 * 
 * Provides global dialog functions that can be used anywhere in the app.
 * These replace the native alert() and confirm() functions with custom modals.
 * 
 * Usage:
 * import { showAlert, showConfirm } from '@/lib/utils/dialog-helpers'
 * 
 * await showAlert('Operation completed!')
 * const confirmed = await showConfirm('Are you sure?')
 */

// This will be set by the DialogProvider
let globalDialogContext: any = null

export function setGlobalDialogContext(context: any) {
  globalDialogContext = context
}

export async function showAlert(message: string, title?: string): Promise<void> {
  if (!globalDialogContext) {
    // Fallback to native alert if dialog context not available
    alert(message)
    return
  }
  return globalDialogContext.alert(message, title)
}

export async function showConfirm(message: string, title?: string): Promise<boolean> {
  if (!globalDialogContext) {
    // Fallback to native confirm if dialog context not available
    return confirm(message)
  }
  return globalDialogContext.confirm(message, title)
}

export async function showSuccess(message: string, title?: string): Promise<void> {
  if (!globalDialogContext) {
    alert(message)
    return
  }
  return globalDialogContext.success(message, title)
}

export async function showError(message: string, title?: string): Promise<void> {
  if (!globalDialogContext) {
    alert(message)
    return
  }
  return globalDialogContext.error(message, title)
}

export async function showWarning(message: string, title?: string): Promise<void> {
  if (!globalDialogContext) {
    alert(message)
    return
  }
  return globalDialogContext.warning(message, title)
}
