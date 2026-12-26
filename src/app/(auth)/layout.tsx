import Link from 'next/link';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { Logo } from '@/components/shared/Logo';
import { HabitsVisual, MonthVisual } from '@/components/site/visuals';
import { BreadcrumbSchema } from '@/components/seo/BreadcrumbSchema';

/**
 * Auth layout: a two-column split on desktop, a single column on mobile.
 *
 * The left panel is decorative and hidden below `lg`, so on a phone the form is
 * the first thing on screen rather than something you scroll past marketing copy
 * to reach. It is marked aria-hidden for the same reason: a screen reader user
 * arriving at /login wants the form, not the feature list.
 */

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <BreadcrumbSchema />

      <div className="flex min-h-screen flex-col lg:flex-row">
        {/* Brand panel */}
        <aside
          aria-label="Habitos"
          className="hidden border-r border-border bg-gradient-to-br from-blue-500/20 via-cyan-500/10 to-sky-500/5 lg:flex lg:w-[46%] lg:flex-col lg:justify-between lg:p-12"
        >
          <Logo href="/" size="md" />

          <div className="mx-auto w-full max-w-md">
            <p className="text-5xl font-bold leading-[1.05] tracking-tight xl:text-6xl">
              Miss a day. <span className="block text-primary">Keep the year.</span>
            </p>
            <div className="mt-10 space-y-3">
              <HabitsVisual />
              <MonthVisual />
            </div>
          </div>

          <p className="text-sm text-foreground/70">Free, with no adverts.</p>
        </aside>

        {/* Form panel */}
        <main className="flex flex-1 flex-col">
          <header className="flex h-16 shrink-0 items-center justify-between px-5 lg:justify-end lg:px-8">
            <div className="lg:hidden">
              <Logo href="/" size="sm" />
            </div>
            <ThemeToggle />
          </header>

          <div className="flex flex-1 items-center justify-center px-5 pb-12 pt-2 sm:px-8">
            <div className="w-full max-w-[400px]">{children}</div>
          </div>

          <footer className="shrink-0 px-5 pb-8 sm:px-8">
            <p className="text-center text-xs text-foreground/65">
              <Link href="/privacy" className="transition-colors hover:text-foreground">
                Privacy
              </Link>
              <span className="mx-3" />
              <Link href="/terms" className="transition-colors hover:text-foreground">
                Terms
              </Link>
            </p>
          </footer>
        </main>
      </div>
    </div>
  );
}
