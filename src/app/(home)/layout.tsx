import { SiteFooter } from '@/components/site/SiteFooter'
import { SiteHeader } from '@/components/site/SiteHeader'

export default function HomeLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <SiteHeader />
      <main id="main" className="flex-1">{children}</main>
      {/* Room for the bottom bar on phones. */}
      <SiteFooter className="pb-16 lg:pb-0" />
    </div>
  )
}
