import { OfflineApp } from '@/components/features/phone/OfflineApp'

export const metadata = { title: 'No internet', robots: { index: false, follow: false } }

/** Kept on the device by public/sw.js and shown when a page of the app cannot be loaded. It has nobody's data in it. */
export default function OfflinePage() {
  return <OfflineApp />
}
