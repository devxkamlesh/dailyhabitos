'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { SectionHeading, containerVariants, itemVariants } from './primitives'

const faqs = [
  {
    q: 'Is Habitos really free?',
    a: 'Yes. The free plan includes unlimited habits, goals, journal entries, and focus sessions—forever. Pro and Premium add advanced analytics, exports, and extra perks.',
  },
  {
    q: 'How is the Consistency Score™ different from streaks?',
    a: "Streaks reset to zero the moment you miss a day, which often leads to giving up. The Consistency Score measures your overall completion rate over time, so one off day barely moves the needle and you stay motivated.",
  },
  {
    q: 'Can I track goals and journal too?',
    a: 'Absolutely. Habitos combines habit tracking, SMART goals, daily journaling, and a focus timer in one app—all feeding into your Consistency Score.',
  },
  {
    q: 'Does my data sync across devices?',
    a: 'Yes. Everything syncs automatically across web and mobile. Start on your phone and pick up on your laptop without missing a beat.',
  },
  {
    q: 'Is my data private and secure?',
    a: 'Your privacy comes first. We use industry-standard encryption, never sell your data, and let you export everything anytime in CSV or JSON.',
  },
  {
    q: 'Can I cancel or change plans anytime?',
    a: 'Of course. Upgrade, downgrade, or cancel whenever you like. Paid plans include a 7-day money-back guarantee.',
  },
]

export function FaqSection() {
  return (
    <section id="faq" className="relative px-4 py-24 scroll-mt-20 sm:py-28">
      <div className="mx-auto max-w-3xl">
        <SectionHeading
          eyebrow="FAQ"
          title="Frequently asked questions"
          description="Everything you need to know. Can't find an answer? Our team is one message away."
        />

        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-60px' }}
          variants={containerVariants}
          className="mt-12"
        >
          <Accordion type="single" collapsible className="space-y-3">
            {faqs.map((faq, i) => (
              <motion.div key={faq.q} variants={itemVariants}>
                <AccordionItem
                  value={`item-${i}`}
                  className="overflow-hidden rounded-xl border border-border bg-card px-5 transition-colors data-[state=open]:border-brand/30"
                >
                  <AccordionTrigger className="py-4 text-left text-base font-medium text-foreground hover:no-underline">
                    {faq.q}
                  </AccordionTrigger>
                  <AccordionContent className="pb-4 text-sm leading-relaxed text-foreground-muted">
                    {faq.a}
                  </AccordionContent>
                </AccordionItem>
              </motion.div>
            ))}
          </Accordion>
        </motion.div>

        <div className="mt-10 flex justify-center">
          <Link
            href="/help"
            className="inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-5 py-2.5 text-sm font-medium text-foreground backdrop-blur transition-colors hover:border-border-hover"
          >
            Browse the Help Center
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>
    </section>
  )
}
