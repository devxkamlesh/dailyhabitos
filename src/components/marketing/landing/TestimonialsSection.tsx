'use client'

import { motion } from 'framer-motion'
import { Star } from 'lucide-react'
import { SectionHeading, containerVariants, itemVariants } from './primitives'

type Testimonial = {
  quote: string
  author: string
  role: string
  company: string
  avatar: string
}

const testimonials: Testimonial[] = [
  {
    quote:
      "Finally a habit tracker that doesn't make me feel guilty for missing a day. The Consistency Score completely changed how I think about building habits.",
    author: 'Priya Sharma',
    role: 'Software Engineer',
    company: 'Girnar Software',
    avatar: 'PS',
  },
  {
    quote: "I've tried a bunch of habit apps. Daily Habitos is the only one that actually stuck.",
    author: 'Rahul Meena',
    role: 'Frontend Developer',
    company: 'Auriga IT',
    avatar: 'RM',
  },
  {
    quote: 'The journal + habits combo helped me understand my patterns better than months of planning ever did.',
    author: 'Anjali Agarwal',
    role: 'Product Designer',
    company: 'Celebal Technologies',
    avatar: 'AA',
  },
  {
    quote: "My team's productivity noticeably improved after we started using it together. The shared accountability is brilliant.",
    author: 'Vikram Singh',
    role: 'Team Lead',
    company: 'Metacube Software',
    avatar: 'VS',
  },
  {
    quote: 'The analytics are clean and actually useful. I look forward to my weekly report every Sunday.',
    author: 'Sneha Gupta',
    role: 'Marketing Associate',
    company: 'Dotsquares',
    avatar: 'SG',
  },
  {
    quote: 'Simple, fast, and genuinely calming to use. It feels like a polished product, not a chore.',
    author: 'Aditya Jain',
    role: 'Final-year Student',
    company: 'MNIT Jaipur',
    avatar: 'AJ',
  },
]

export function TestimonialsSection() {
  return (
    <section className="relative px-4 py-24 sm:py-28">
      <div className="mx-auto max-w-6xl">
        <SectionHeading
          eyebrow="Loved by builders"
          title="Success stories from real people"
          description="Join thousands who replaced streak anxiety with steady, compounding progress."
        />

        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-60px' }}
          variants={containerVariants}
          className="mt-14 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
        >
          {testimonials.map((t) => (
            <motion.figure
              key={t.author}
              variants={itemVariants}
              className="flex flex-col rounded-2xl border border-border bg-card p-6 transition-colors hover:border-border-hover"
            >
              <div className="flex items-center gap-1 text-accent-warning">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="size-4 fill-current" />
                ))}
              </div>
              <blockquote className="mt-4 flex-1 text-pretty text-sm leading-relaxed text-foreground">
                “{t.quote}”
              </blockquote>
              <figcaption className="mt-6 flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-full bg-primary text-sm font-semibold text-white">
                  {t.avatar}
                </span>
                <div>
                  <p className="text-sm font-medium text-foreground">{t.author}</p>
                  <p className="text-xs text-foreground-muted">
                    {t.role} · {t.company}
                  </p>
                </div>
              </figcaption>
            </motion.figure>
          ))}
        </motion.div>
      </div>
    </section>
  )
}
