import type { Metadata } from 'next'
import { PricingSection } from '@/components/marketing/PricingSection'

export const metadata: Metadata = {
  title: 'Pricing - Habitos | Simple, Transparent Plans',
  description: 'Choose the perfect Habitos plan for your habit building journey. Start free, upgrade when you need more. No hidden fees, cancel anytime.',
  openGraph: {
    title: 'Pricing - Habitos',
    description: 'Simple, transparent pricing. Start free, upgrade when you need more.',
  },
}

export default function PricingPage() {
  return (
    <main className="min-h-screen bg-background">
      <PricingSection />
    </main>
  )
}
