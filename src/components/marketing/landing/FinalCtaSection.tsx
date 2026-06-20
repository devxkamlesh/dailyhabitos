'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { ArrowRight, CheckCircle2 } from 'lucide-react'

export function FinalCtaSection() {
  return (
    <section className="relative px-4 py-24 sm:py-28">
      <div className="mx-auto max-w-5xl">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="relative isolate overflow-hidden rounded-3xl border border-border bg-surface px-6 py-16 text-center sm:px-12 sm:py-20"
        >
          {/* subtle, single-accent backdrop */}
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            <div className="absolute inset-0 bg-grid mask-radial-faded opacity-30" />
            <div className="absolute left-1/2 top-[-20%] h-72 w-72 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(10,132,255,0.10),transparent_65%)] blur-2xl" />
          </div>

          <h2 className="mx-auto max-w-2xl text-balance text-3xl font-bold tracking-tight text-foreground sm:text-5xl">
            Start building habits that stick today
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-pretty text-base leading-relaxed text-foreground-muted sm:text-lg">
            Join people making consistent progress with Daily Habitos. Free forever, no credit card required.
          </p>

          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/signup"
              className="group inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-7 text-sm font-semibold text-white shadow-lg shadow-primary/20 transition-transform hover:-translate-y-0.5"
            >
              Start Free
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link
              href="/pricing"
              className="inline-flex h-12 items-center justify-center rounded-xl border border-border bg-card px-6 text-sm font-semibold text-foreground transition-colors hover:border-border-hover"
            >
              Compare plans
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-foreground-muted">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="size-4 text-accent-success" /> Free forever plan
            </span>
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="size-4 text-accent-success" /> No credit card
            </span>
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="size-4 text-accent-success" /> Cancel anytime
            </span>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
