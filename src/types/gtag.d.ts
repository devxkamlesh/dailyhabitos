/**
 * TypeScript declarations for Google Analytics gtag.js
 */

interface GtagEventParams {
  [key: string]: unknown
}

interface GtagConfigParams {
  page_path?: string
  page_title?: string
  page_location?: string
  user_id?: string | null
  send_page_view?: boolean
  [key: string]: unknown
}

interface Window {
  gtag: (
    command: 'config' | 'event' | 'js' | 'set' | 'consent',
    targetIdOrAction: string | Date,
    config?: GtagEventParams | GtagConfigParams
  ) => void
  dataLayer: unknown[]
}

declare function gtag(
  command: 'config',
  targetId: string,
  config?: GtagConfigParams
): void

declare function gtag(
  command: 'event',
  action: string,
  params?: GtagEventParams
): void

declare function gtag(
  command: 'js',
  date: Date
): void

declare function gtag(
  command: 'set',
  targetIdOrParams: string | GtagEventParams,
  params?: GtagEventParams
): void

declare function gtag(
  command: 'consent',
  action: 'default' | 'update',
  params: {
    analytics_storage?: 'granted' | 'denied'
    ad_storage?: 'granted' | 'denied'
    ad_user_data?: 'granted' | 'denied'
    ad_personalization?: 'granted' | 'denied'
  }
): void
