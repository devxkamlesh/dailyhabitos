import { HomeShell } from '@/components/home/HomeShell'
import { Footer } from '@/components/layout/Footer'

/** The home page wears the signed-in app's layout, so it sits outside (marketing) and its shared header. */
export default function HomeLayout({ children }: { children: React.ReactNode }) {
  return (
    <HomeShell>
      {children}
      {/* Room for the bottom bar on phones. */}
      <div className="pb-16 lg:pb-0">
        <Footer />
      </div>
    </HomeShell>
  )
}
