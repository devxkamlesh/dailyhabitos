'use client'

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'

type FAQItem = {
  question: string
  answer: string
}

const faqsLeft: FAQItem[] = [
  {
    question: 'Is Habitos really free?',
    answer: 'Yes! Habitos offers a generous free plan with unlimited habits, goals, journal entries, and focus sessions. Premium adds advanced analytics and team features.',
  },
  {
    question: 'How is Habitos different from other habit trackers?',
    answer: "Habitos doesn't punish you for missing days. We focus on consistency rates, not streaks. Plus, we include goal tracking, journaling, and focus timer—all in one app.",
  },
  {
    question: 'Can I use Habitos for goal tracking?',
    answer: 'Absolutely! Set SMART goals, break them into milestones, and track progress with beautiful visualizations. Perfect for New Year resolutions or quarterly goals.',
  },
  {
    question: 'Does Habitos have a journal feature?',
    answer: 'Yes! Daily journaling with guided prompts, gratitude tracking, mood logging, and AI-powered insights to help you reflect and grow.',
  },
]

const faqsRight: FAQItem[] = [
  {
    question: "What's the focus timer?",
    answer: 'A pomodoro-style timer for deep work sessions. Set custom durations, track focus time, and earn XP for staying focused. Great for productivity!',
  },
  {
    question: 'Can I sync across devices?',
    answer: 'Yes! Your data syncs automatically across all your devices. Start on your phone, continue on your laptop—everything stays in sync.',
  },
  {
    question: 'Is my data private and secure?',
    answer: 'Absolutely. We use industry-standard encryption and never sell your data. Your habits and journal entries are completely private.',
  },
  {
    question: 'Can I export my data?',
    answer: 'Yes! Pro and Premium users can export all their data in CSV or JSON format anytime. Your data belongs to you.',
  },
]

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.1,
    },
  },
}

const itemVariants = {
  hidden: { opacity: 0, filter: 'blur(8px)', y: 20 },
  visible: { 
    opacity: 1, 
    filter: 'blur(0px)', 
    y: 0,
    transition: {
      type: 'spring' as const,
      stiffness: 100,
      damping: 15,
    }
  },
}

export function FAQSection() {
  return (
    <section id="faq" className="py-24 px-6 bg-surface scroll-mt-20">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <motion.div 
          className="text-center mb-12"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          variants={containerVariants}
        >
          <motion.span
            variants={itemVariants}
            className="inline-block text-xs font-mono text-primary tracking-widest uppercase mb-4"
          >
            Frequently Asked Questions
          </motion.span>
          <motion.h2
            variants={itemVariants}
            className="text-3xl md:text-4xl lg:text-5xl font-bold text-foreground mb-4"
          >
            Got questions? We've got answers
          </motion.h2>
          <motion.p
            variants={itemVariants}
            className="text-lg text-foreground-muted max-w-2xl mx-auto mb-8"
          >
            Everything you need to know about Habitos. Can't find what you're looking for? Reach out to our support team.
          </motion.p>
          <motion.div variants={itemVariants}>
            <Link
              href="/help"
              className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-white font-medium rounded-full hover:bg-primary/90 transition-colors"
            >
              Browse Help Center
              <ArrowRight size={16} />
            </Link>
          </motion.div>
        </motion.div>

        {/* FAQs Grid */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-50px" }}
          variants={containerVariants}
          className="grid grid-cols-1 md:grid-cols-2 gap-8"
        >
          {[faqsLeft, faqsRight].map((faqColumn, columnIndex) => (
            <motion.div key={columnIndex} variants={itemVariants}>
              <Accordion
                type="single"
                collapsible
                className="space-y-2"
              >
                {faqColumn.map((faq, i) => (
                  <AccordionItem
                    key={i}
                    value={`item-${columnIndex}-${i}`}
                    className="bg-card rounded-xl border border-border px-5 data-[state=open]:border-primary/30"
                  >
                    <AccordionTrigger className="text-base font-medium text-foreground hover:no-underline">
                      {faq.question}
                    </AccordionTrigger>
                    <AccordionContent className="text-foreground-muted leading-relaxed">
                      {faq.answer}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}
