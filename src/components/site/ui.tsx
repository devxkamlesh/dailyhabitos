import type { ReactNode } from 'react'
import Link from 'next/link'
import type { LucideIcon } from 'lucide-react'

/** The app's accent colours, as the soft icon tiles used on its cards. */
export const TONES = {
  blue: 'bg-primary/10 text-primary',
  green: 'bg-accent-success/10 text-accent-success',
  orange: 'bg-accent-warning/10 text-accent-warning',
  purple: 'bg-accent-purple/10 text-accent-purple',
  pink: 'bg-accent-pink/10 text-accent-pink',
  cyan: 'bg-accent-cyan/15 text-accent-cyan',
} as const
export type Tone = keyof typeof TONES

export const FOCUS =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background'
export const PRIMARY = `inline-flex items-center justify-center gap-2 rounded-xl bg-primary font-medium text-white transition-opacity hover:opacity-90 ${FOCUS}`
export const SECONDARY = `inline-flex items-center justify-center gap-2 rounded-xl border border-border-hover bg-card font-medium transition-colors hover:bg-surface ${FOCUS}`
export const TEXT_LINK = 'text-foreground underline decoration-foreground/30 underline-offset-4 hover:text-primary hover:decoration-primary'
export const CARD = 'rounded-2xl border border-border bg-card'

const BANNERS = {
  blue: 'from-blue-500/20 via-cyan-500/10 to-sky-500/5',
  sunset: 'from-purple-500/20 via-pink-500/10 to-orange-500/5',
  morning: 'from-amber-500/20 via-orange-500/10 to-yellow-500/5',
}

export function IconTile({ icon: Icon, tone = 'blue', size = 'md' }: { icon: LucideIcon; tone?: Tone; size?: 'sm' | 'md' }) {
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-xl ${size === 'sm' ? 'h-9 w-9' : 'h-11 w-11'} ${TONES[tone]}`}>
      <Icon size={size === 'sm' ? 18 : 22} aria-hidden />
    </span>
  )
}

/** The banner that opens a page: the app's greeting card, scaled up. */
export function PageHero({
  title,
  children,
  aside,
  tone = 'blue',
}: {
  title: ReactNode
  /** Lead paragraph and any buttons. */
  children?: ReactNode
  aside?: ReactNode
  tone?: keyof typeof BANNERS
}) {
  return (
    <section className={`overflow-hidden rounded-2xl border border-border bg-gradient-to-r ${BANNERS[tone]} px-5 py-10 sm:px-8 md:py-14`}>
      <div className={aside ? 'grid items-center gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]' : ''}>
        <div className="max-w-2xl">
          <h1 className="text-balance text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl">{title}</h1>
          <div className="mt-5 space-y-5 text-base leading-relaxed text-foreground/75 md:text-lg">{children}</div>
        </div>
        {aside}
      </div>
    </section>
  )
}

export function SectionHead({ id, title, children }: { id?: string; title: string; children?: ReactNode }) {
  return (
    <div className="max-w-2xl">
      <h2 id={id} className="text-balance text-2xl font-bold tracking-tight md:text-3xl">{title}</h2>
      {children && <p className="mt-2 leading-relaxed text-foreground/70">{children}</p>}
    </div>
  )
}

export function CtaBand({ title, children, action = 'Create your account' }: { title: string; children?: ReactNode; action?: string }) {
  return (
    <section className={`rounded-2xl border border-border bg-gradient-to-r ${BANNERS.sunset} px-5 py-10 sm:px-8 md:flex md:items-center md:justify-between md:gap-8`}>
      <div className="max-w-xl">
        <h2 className="text-balance text-2xl font-bold tracking-tight md:text-3xl">{title}</h2>
        {children && <p className="mt-2 leading-relaxed text-foreground/75">{children}</p>}
      </div>
      <Link href="/signup" className={`${PRIMARY} mt-6 shrink-0 px-6 py-3 shadow-lg shadow-primary/20 md:mt-0`}>
        {action}
      </Link>
    </section>
  )
}

/** Centred column for pages without a sidebar. */
export function Page({ children, narrow }: { children: ReactNode; narrow?: boolean }) {
  return (
    <div className={`mx-auto w-full ${narrow ? 'max-w-3xl' : 'max-w-6xl'} space-y-12 px-4 py-6 md:space-y-16 md:px-6 md:py-8`}>
      {children}
    </div>
  )
}

/** Styles plain h2/h3/p/ul/table markup, for legal pages and articles. */
export const PROSE = [
  'text-[15px] leading-relaxed text-foreground/75 md:text-base',
  '[&_p+p]:mt-4 [&_ul+p]:mt-4 [&_p+ul]:mt-3 [&_p+ol]:mt-3 [&_p+table]:mt-5 [&_table+p]:mt-5 [&_ol+p]:mt-4 [&_strong]:font-semibold [&_strong]:text-foreground',
  '[&_h3]:mt-6 [&_h3]:mb-2 [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:text-foreground',
  '[&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5 [&_li::marker]:text-primary',
  '[&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-5',
  '[&_a]:text-foreground [&_a]:underline [&_a]:decoration-foreground/30 [&_a]:underline-offset-4 hover:[&_a]:text-primary',
  '[&_table]:w-full [&_table]:text-left [&_table]:text-sm [&_th]:border-b [&_th]:border-border-hover [&_th]:py-2 [&_th]:pr-4 [&_th]:font-semibold [&_th]:text-foreground',
  '[&_td]:border-b [&_td]:border-border [&_td]:py-2.5 [&_td]:pr-4 [&_td]:align-top',
  '[&_blockquote]:my-6 [&_blockquote]:rounded-2xl [&_blockquote]:bg-surface [&_blockquote]:p-5 [&_blockquote]:text-foreground',
  '[&_code]:rounded [&_code]:bg-surface [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-sm [&_pre]:my-6 [&_pre]:overflow-x-auto [&_pre]:rounded-2xl [&_pre]:bg-surface [&_pre]:p-4',
  '[&_img]:my-6 [&_img]:rounded-2xl [&_hr]:my-10 [&_hr]:border-border-hover',
].join(' ')

/** A blog post, on its page and in the preview of the editor. */
export const ARTICLE = `${PROSE} [&_h2]:mb-3 [&_h2]:mt-12 [&_h2]:scroll-mt-32 [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:tracking-tight [&_h2]:text-foreground lg:[&_h2]:scroll-mt-24`
