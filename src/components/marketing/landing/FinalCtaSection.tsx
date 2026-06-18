'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { ArrowRight, CheckCircle2 } from 'lucide-react'

export function FinalCtaSection() {
  return (
    <section className="relative px-4 py-24 sm:py-28">
      <div className="mx-auto max-w-5xl">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="relative isolate overflow-hidden rounded-3xl border border-border bg-gradient-brand px-6 py-16 text-center shadow-2xl sm:px-12 sm:py-20"
        >
          {/* texture */}
          <div aria-hidden className="absolute inset-0 -z-10">
            <div className="absolute inset-0 bg-grid opacity-20 mix-blend-overlay" />
            <div className="absolute -left-10 -top-10 h-60 w-60 rounded-full bg-white/20 blur-3xl" />
            <div className="absolute -bottom-16 -right-10 h-72 w-72 rounded-full bg-black/20 blur-3xl" />
          </div>

          <h2 className="mx-auto max-w-2xl text-balance text-3xl font-bold tracking-tight text-white sm:text-5xl">
            Start building habits that stick today
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-pretty text-base leading-relaxed text-white/85 sm:text-lg">
            Join thousands of people making consistent progress with Daily Habitos. Free forever, no credit card required.
          </p>

          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/signup"
              className="group inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-white px-7 text-sm font-semibold text-[#4f46e5] shadow-lg transition-transform hover:-translate-y-0.5"
            >
              Start Free
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link
              href="/pricing"
              className="inline-flex h-12 items-center justify-center rounded-xl border border-white/30 bg-white/10 px-6 text-sm font-semibold text-white backdrop-blur transition-colors hover:bg-white/20"
            >
              Compare plans
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-white/80">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="size-4" /> Free forever plan
            </span>
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="size-4" /> No credit card
            </span>
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="size-4" /> Cancel anytime
            </span>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
