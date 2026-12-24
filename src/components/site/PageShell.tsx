'use client'

import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { FOCUS } from './ui'

export interface ShellSection {
  title: string
  items: { id: string; label: string; icon?: ReactNode; /** Shown in the phone's bottom bar. */ bar?: boolean }[]
}

/** The section crossing the upper middle of the screen. Of two side by side, the one the visitor asked for wins. */
function useActiveSection(ids: string[]) {
  const [active, setActive] = useState(ids[0])
  useEffect(() => {
    const crossing = new Set<string>()
    const update = () => {
      const asked = window.location.hash.slice(1)
      const next = crossing.has(asked) ? asked : ids.find((id) => crossing.has(id))
      if (next) return setActive(next)
      // Above the first section nothing crosses the band, for example after pressing Home.
      const first = document.getElementById(ids[0])
      if (first && first.getBoundingClientRect().top > window.innerHeight * 0.3) setActive(ids[0])
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) crossing.add(entry.target.id)
          else crossing.delete(entry.target.id)
        }
        update()
      },
      { rootMargin: '-30% 0px -65% 0px' }
    )
    for (const id of ids) {
      const el = document.getElementById(id)
      if (el) observer.observe(el)
    }
    window.addEventListener('hashchange', update)
    return () => {
      observer.disconnect()
      window.removeEventListener('hashchange', update)
    }
  }, [ids])
  return active
}

/**
 * The signed-in layout around a long public page: the app's sidebar, listing the sections of this page.
 * Phones get the app's bottom bar when items are marked `bar`, otherwise a row of links under the header.
 */
export function PageShell({ sections, sidebarFoot, children }: { sections: ShellSection[]; sidebarFoot?: ReactNode; children: ReactNode }) {
  const items = useMemo(() => sections.flatMap((s) => s.items), [sections])
  const ids = useMemo(() => items.map((i) => i.id), [items])
  const active = useActiveSection(ids)
  const bar = items.filter((i) => i.bar)

  return (
    <div className="flex">
      <aside className="sticky top-16 hidden h-[calc(100dvh-4rem)] w-64 shrink-0 flex-col border-r border-border lg:flex">
        <nav aria-label="On this page" className="scrollbar-slim flex-1 overflow-y-auto p-3">
          {sections.map((section) => (
            <div key={section.title} className="mb-1">
              <p className={`px-3 py-2 text-xs font-semibold tracking-wide ${section.items.some((i) => i.id === active) ? 'text-primary' : 'text-foreground/65'}`}>
                {section.title}
              </p>
              <div className="space-y-0.5">
                {section.items.map((item) => (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    aria-current={active === item.id ? 'true' : undefined}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors [&_svg]:h-[18px] [&_svg]:w-[18px] [&_svg]:shrink-0 ${FOCUS} ${
                      active === item.id ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-foreground hover:bg-surface'
                    }`}
                  >
                    {item.icon}
                    {item.label}
                  </a>
                ))}
              </div>
            </div>
          ))}
        </nav>
        {sidebarFoot && <div className="border-t border-border p-5">{sidebarFoot}</div>}
      </aside>

      <div className="min-w-0 flex-1">
        {bar.length === 0 && (
          <nav aria-label="On this page" className="scrollbar-hide sticky top-16 z-30 flex gap-2 overflow-x-auto border-b border-border bg-background/95 px-4 py-2.5 backdrop-blur-xl lg:hidden">
            {items.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                aria-current={active === item.id ? 'true' : undefined}
                className={`shrink-0 rounded-xl border px-3 py-1.5 text-sm font-medium ${FOCUS} ${
                  active === item.id ? 'border-primary bg-primary/10 text-primary' : 'border-border text-foreground/70'
                }`}
              >
                {item.label}
              </a>
            ))}
          </nav>
        )}
        <div className="mx-auto w-full max-w-6xl space-y-12 px-4 py-6 md:space-y-16 md:px-6 md:py-8">{children}</div>
      </div>

      {bar.length > 0 && (
        <nav aria-label="On this page" className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur-xl lg:hidden">
          <div className="flex h-16 items-center justify-around px-2">
            {bar.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                aria-current={active === item.id ? 'true' : undefined}
                className={`relative flex h-full flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors [&_svg]:h-5 [&_svg]:w-5 ${FOCUS} ${
                  active === item.id ? 'text-primary' : 'text-foreground/65'
                }`}
              >
                {active === item.id && <span className="absolute top-0 h-0.5 w-12 rounded-full bg-primary" aria-hidden />}
                {item.icon}
                {item.label.replace(' timer', '')}
              </a>
            ))}
          </div>
        </nav>
      )}
    </div>
  )
}
