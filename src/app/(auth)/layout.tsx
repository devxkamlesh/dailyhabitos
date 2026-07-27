'use client';

import Link from 'next/link';
import { CalendarCheck, Flame, ShieldCheck, Trophy } from 'lucide-react';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { Logo } from '@/components/shared/Logo';
import { BreadcrumbSchema } from '@/components/seo/BreadcrumbSchema';

/**
 * Auth layout: a two-column split on desktop, a single column on mobile.
 *
 * The left panel is decorative and hidden below `lg`, so on a phone the form is
 * the first thing on screen rather than something you scroll past marketing copy
 * to reach. It is marked aria-hidden for the same reason: a screen reader user
 * arriving at /login wants the form, not the feature list.
 */

const HIGHLIGHTS = [
  { icon: CalendarCheck, title: 'Daily streaks', body: 'Track habits and tasks in one place.' },
  { icon: Flame, title: 'Focus sessions', body: 'Timed deep work with XP for finishing.' },
  { icon: Trophy, title: 'Levels and badges', body: 'Progress you can actually see.' },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <BreadcrumbSchema />

      <div className="flex min-h-screen flex-col lg:flex-row">
        {/* Brand panel */}
        <aside
          aria-hidden="true"
          className="relative hidden overflow-hidden border-r border-border bg-surface lg:flex lg:w-[46%] lg:flex-col lg:justify-between lg:p-12"
        >
          <div
            className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_left,rgba(10,132,255,0.16),transparent_60%)]"
          />
          <div
            className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_bottom_right,rgba(175,82,222,0.14),transparent_60%)]"
          />

          <Logo href="/" size="md" />

          <div className="max-w-md space-y-8">
            <div className="space-y-3">
              <h2 className="text-3xl font-semibold leading-tight tracking-tight text-foreground">
                Build the habits.
                <br />
                The system does the remembering.
              </h2>
              <p className="text-[15px] leading-relaxed text-foreground-muted">
                Habits, tasks, focus timers, journalling and progress, in one place.
              </p>
            </div>

            <ul className="space-y-5">
              {HIGHLIGHTS.map(({ icon: Icon, title, body }) => (
                <li key={title} className="flex gap-3.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-card">
                    <Icon className="h-[18px] w-[18px] text-primary" />
                  </span>
                  <div className="space-y-0.5">
                    <p className="text-sm font-medium text-foreground">{title}</p>
                    <p className="text-sm text-foreground-muted">{body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <p className="flex items-center gap-2 text-xs text-foreground-muted">
            <ShieldCheck className="h-4 w-4" />
            Sessions are server-side and revocable. Passwords are hashed with scrypt.
          </p>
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
            <p className="text-center text-xs text-foreground-muted">
              <Link href="/privacy" className="transition-colors hover:text-foreground">
                Privacy
              </Link>
              <span className="mx-2 opacity-40">·</span>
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
