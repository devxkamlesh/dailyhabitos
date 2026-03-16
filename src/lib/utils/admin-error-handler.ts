/**
 * Admin Error Handler Utility
 * Handles common admin API errors with user-friendly messages
 */

export interface AdminApiResponse<T = any> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

/**
 * Handle admin API response and show appropriate error messages
 * @param response - Fetch response object
 * @param options - Configuration options
 * @returns Parsed response data or null if error
 */
export async function handleAdminResponse<T = any>(
  response: Response,
  options: {
    onSuccess?: (data: T) => void
    on2FARequired?: () => void
    onError?: (error: string) => void
    showAlerts?: boolean
  } = {}
): Promise<AdminApiResponse<T> | null> {
  const {
    onSuccess,
    on2FARequired,
    onError,
    showAlerts = true,
  } = options

  try {
    const data: AdminApiResponse<T> = await response.json()

    if (response.ok && data.success) {
      if (onSuccess && data.data) {
        onSuccess(data.data)
      }
      return data
    }

    // Handle specific error cases
    if (data.error === '2FA_REQUIRED') {
      if (showAlerts) {
        alert(
          '⚠️ Two-Factor Authentication Required\n\n' +
          'You must enable 2FA to access admin features.\n\n' +
          'Please go to Settings → Security to set up 2FA.'
        )
      }
      if (on2FARequired) {
        on2FARequired()
      } else {
        // Default: redirect to settings
        window.location.href = '/settings'
      }
      return null
    }

    // Handle other errors
    const errorMessage = data.error || data.message || 'Unknown error occurred'
    if (showAlerts) {
      alert(`Error: ${errorMessage}`)
    }
    if (onError) {
      onError(errorMessage)
    }
    return null

  } catch (error) {
    console.error('Failed to parse admin API response:', error)
    if (showAlerts) {
      alert('Failed to process request. Please try again.')
    }
    if (onError) {
      onError('Failed to process request')
    }
    return null
  }
}

/**
 * Check if user has 2FA enabled before accessing admin features
 * Shows a warning message if 2FA is not enabled
 */
export function check2FAStatus(): boolean {
  // This would typically check the user's 2FA status from context/state
  // For now, we'll rely on the API to enforce this
  return true
}

/**
 * Show 2FA required dialog with redirect option
 */
export function show2FARequiredDialog(redirectToSettings = true): void {
  const message =
    '⚠️ Two-Factor Authentication Required\n\n' +
    'Admin access requires 2FA to be enabled for security.\n\n' +
    'Would you like to go to Settings to enable 2FA now?'

  if (confirm(message) && redirectToSettings) {
    window.location.href = '/settings'
  }
}

/**
 * Wrapper for admin API calls with automatic error handling
 */
export async function adminFetch<T = any>(
  url: string,
  options: RequestInit = {},
  errorHandlerOptions: Parameters<typeof handleAdminResponse>[1] = {}
): Promise<AdminApiResponse<T> | null> {
  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    })

    return await handleAdminResponse<T>(response, errorHandlerOptions)
  } catch (error) {
    console.error('Admin API call failed:', error)
    if (errorHandlerOptions.showAlerts !== false) {
      alert('Network error. Please check your connection and try again.')
    }
    return null
  }
}
