'use client'

import { motion } from 'framer-motion'
import { Star } from 'lucide-react'
import { SectionHeading, containerVariants, itemVariants } from './primitives'
import { cn } from '@/lib/utils/cn'

type Testimonial = {
  quote: string
  author: string
  role: string
  company: string
  avatar: string
  tone: string
  featured?: boolean
}

const testimonials: Testimonial[] = [
  {
    quote:
      "Finally a habit tracker that doesn't make me feel guilty for missing a day. The Consistency Score completely changed how I think about building habits.",
    author: 'Priya Sharma',
    role: 'Software Engineer',
    company: 'Google',
    avatar: 'PS',
    tone: 'from-indigo-500 to-violet-500',
    featured: true,
  },
  {
    quote: "I've tried 10+ habit apps. Habitos is the only one that actually stuck.",
    author: 'Alex Chen',
    role: 'Founder & CEO',
    company: 'TechStart',
    avatar: 'AC',
    tone: 'from-fuchsia-500 to-pink-500',
  },
  {
    quote: 'The journal + habits combo helped me understand my patterns better than months of planning ever did.',
    author: 'Maria Rodriguez',
    role: 'Product Designer',
    company: 'Figma',
    avatar: 'MR',
    tone: 'from-cyan-500 to-blue-500',
  },
  {
    quote: "My team's productivity noticeably improved after we started using Habitos together. The shared accountability is brilliant.",
    author: 'Sarah Kim',
    role: 'Team Lead',
    company: 'Notion',
    avatar: 'SK',
    tone: 'from-emerald-500 to-teal-500',
  },
  {
    quote: 'The analytics are gorgeous and actually useful. I look forward to my weekly report every Sunday.',
    author: 'James Wilson',
    role: 'Marketing Director',
    company: 'Stripe',
    avatar: 'JW',
    tone: 'from-amber-500 to-orange-500',
  },
  {
    quote: 'Clean, fast, and genuinely calming to use. It feels like a premium product, not a chore.',
    author: 'Daniel Okafor',
    role: 'Indie Developer',
    company: 'Solo',
    avatar: 'DO',
    tone: 'from-violet-500 to-purple-500',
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
              className={cn(
                'flex flex-col rounded-2xl border border-border bg-card p-6 transition-colors hover:border-border-hover',
                t.featured && 'md:col-span-2 lg:col-span-1 lg:row-span-1'
              )}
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
                <span
                  className={cn(
                    'grid size-10 place-items-center rounded-full bg-gradient-to-br text-sm font-semibold text-white',
                    t.tone
                  )}
                >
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
