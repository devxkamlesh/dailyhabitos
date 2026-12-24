import type { Viewport } from 'next'
import { Archivo } from 'next/font/google'
import { Footer } from '@/components/layout/Footer'
import { HomeHeader } from '@/components/home/HomeHeader'
import './home.css'

/** One family for everything. The width axis (62-125%) does the work a second font would. */
const archivo = Archivo({
  subsets: ['latin'],
  axes: ['wdth'],
  display: 'swap',
  variable: '--font-archivo',
})

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f7dbe2' },
    { media: '(prefers-color-scheme: dark)', color: '#0d1046' },
  ],
}

/** The home page has its own look, so it sits outside (marketing) and its shared header. */
export default function HomeLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`hm ${archivo.variable}`}>
      <HomeHeader />
      {children}
      <Footer />
    </div>
  )
}
