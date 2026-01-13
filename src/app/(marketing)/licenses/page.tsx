import type { Metadata } from 'next'
import { Scale, ExternalLink, Lock, CheckCircle } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Licenses - Open Source & Software Licenses',
  description: 'View the licenses for Habitos and its dependencies. The app is free to use but source code is All Rights Reserved.',
  openGraph: {
    title: 'Licenses | Habitos',
    description: 'Software licenses and open source attributions.',
  },
}

const dependencies = [
  {
    name: 'Next.js',
    version: '15.x',
    license: 'MIT',
    url: 'https://github.com/vercel/next.js',
    description: 'The React Framework for the Web'
  },
  {
    name: 'React',
    version: '19.x',
    license: 'MIT',
    url: 'https://github.com/facebook/react',
    description: 'A JavaScript library for building user interfaces'
  },
  {
    name: 'Tailwind CSS',
    version: '3.x',
    license: 'MIT',
    url: 'https://github.com/tailwindlabs/tailwindcss',
    description: 'A utility-first CSS framework'
  },
  {
    name: 'Supabase',
    version: '2.x',
    license: 'Apache-2.0',
    url: 'https://github.com/supabase/supabase',
    description: 'Open source Firebase alternative'
  },
  {
    name: 'Lucide React',
    version: '0.x',
    license: 'ISC',
    url: 'https://github.com/lucide-icons/lucide',
    description: 'Beautiful & consistent icon toolkit'
  },
  {
    name: 'Framer Motion',
    version: '11.x',
    license: 'MIT',
    url: 'https://github.com/framer/motion',
    description: 'Production-ready motion library for React'
  },
  {
    name: 'date-fns',
    version: '3.x',
    license: 'MIT',
    url: 'https://github.com/date-fns/date-fns',
    description: 'Modern JavaScript date utility library'
  },
  {
    name: 'Zustand',
    version: '4.x',
    license: 'MIT',
    url: 'https://github.com/pmndrs/zustand',
    description: 'Bear necessities for state management'
  },
  {
    name: 'React Hook Form',
    version: '7.x',
    license: 'MIT',
    url: 'https://github.com/react-hook-form/react-hook-form',
    description: 'Performant, flexible forms for React'
  },
  {
    name: 'Zod',
    version: '3.x',
    license: 'MIT',
    url: 'https://github.com/colinhacks/zod',
    description: 'TypeScript-first schema validation'
  },
]

const licenseColors: Record<string, string> = {
  'MIT': 'bg-green-500/10 text-green-400 border-green-500/20',
  'Apache-2.0': 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  'ISC': 'bg-purple-500/10 text-purple-400 border-purple-500/20',
  'BSD-3-Clause': 'bg-amber-500/10 text-amber-400 border-amber-500/20',
}

export default function LicensesPage() {
  return (
    <div className="min-h-screen py-16 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-6">
            <Scale className="h-4 w-4" />
            Licenses
          </div>
          <h1 className="text-4xl font-bold text-foreground mb-4">Licenses & Attribution</h1>
          <p className="text-foreground-muted max-w-2xl mx-auto">
            Information about Daily Habit OS licensing and the open source software we use.
          </p>
        </div>

        {/* Project License - ARR */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold text-foreground mb-6">Daily Habit OS License</h2>
          
          <div className="bg-card border border-border rounded-2xl overflow-hidden">
            <div className="p-6 border-b border-border bg-surface/50">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-red-500/10 rounded-lg">
                  <Lock className="h-6 w-6 text-red-400" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-foreground">All Rights Reserved (ARR)</h3>
                  <p className="text-sm text-foreground-muted">Proprietary Software</p>
                </div>
              </div>
            </div>
            
            <div className="p-6 space-y-6">
              <div>
                <h4 className="font-semibold text-foreground mb-3 flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-green-400" />
                  What You CAN Do
                </h4>
                <ul className="space-y-2 text-foreground-muted">
                  <li className="flex items-start gap-2">
                    <span className="text-green-400">✓</span>
                    Use Daily Habit OS for free (Free plan)
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-green-400">✓</span>
                    Subscribe to paid plans for premium features
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-green-400">✓</span>
                    Use the app for personal or commercial habit tracking
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-green-400">✓</span>
                    Access your data and export it anytime
                  </li>
                </ul>
              </div>

              <div>
                <h4 className="font-semibold text-foreground mb-3 flex items-center gap-2">
                  <Lock className="h-5 w-5 text-red-400" />
                  What You CANNOT Do
                </h4>
                <ul className="space-y-2 text-foreground-muted">
                  <li className="flex items-start gap-2">
                    <span className="text-red-400">✗</span>
                    Copy, modify, or distribute the source code
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-red-400">✗</span>
                    Reverse engineer or decompile the application
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-red-400">✗</span>
                    Create derivative works based on our code
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-red-400">✗</span>
                    Use our code to build competing products
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-red-400">✗</span>
                    Sublicense or sell access to our codebase
                  </li>
                </ul>
              </div>

              <div className="p-4 bg-surface rounded-xl">
                <p className="text-sm text-foreground-muted">
                  <strong className="text-foreground">Note:</strong> Daily Habit OS is an independent 
                  project created and maintained by an individual developer, not a registered company. 
                  The application is completely free to use. However, the source code, design, 
                  and intellectual property are proprietary and protected by copyright law. 
                  All rights are reserved.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* License Summary */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
          <div className="bg-card border border-border rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-green-400 mb-1">Free</p>
            <p className="text-sm text-foreground-muted">To Use</p>
          </div>
          <div className="bg-card border border-border rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-primary mb-1">Pro</p>
            <p className="text-sm text-foreground-muted">Plans Available</p>
          </div>
          <div className="bg-card border border-border rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-red-400 mb-1">ARR</p>
            <p className="text-sm text-foreground-muted">Source Code</p>
          </div>
          <div className="bg-card border border-border rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-foreground mb-1">©2025</p>
            <p className="text-sm text-foreground-muted">Copyright</p>
          </div>
        </div>

        {/* Open Source Dependencies */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold text-foreground mb-4">Open Source Dependencies</h2>
          <p className="text-foreground-muted mb-6">
            While our application code is proprietary, we gratefully use these open source libraries:
          </p>
          
          <div className="space-y-3">
            {dependencies.map((dep, i) => (
              <div key={i} className="bg-card border border-border rounded-xl p-4 hover:border-primary/50 transition-colors">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-1">
                      <h3 className="font-semibold text-foreground">{dep.name}</h3>
                      <span className="text-xs text-foreground-muted bg-surface px-2 py-0.5 rounded">
                        v{dep.version}
                      </span>
                      <span className={`text-xs px-2 py-0.5 rounded border ${licenseColors[dep.license] || 'bg-gray-500/10 text-gray-400 border-gray-500/20'}`}>
                        {dep.license}
                      </span>
                    </div>
                    <p className="text-sm text-foreground-muted">{dep.description}</p>
                  </div>
                  <a
                    href={dep.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sm text-primary hover:underline whitespace-nowrap"
                  >
                    View on GitHub
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Copyright Notice */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold text-foreground mb-6">Copyright Notice</h2>
          <div className="bg-card border border-border rounded-xl p-6">
            <pre className="text-sm text-foreground-muted whitespace-pre-wrap font-mono leading-relaxed">
{`Copyright © 2025 Daily Habit OS. All Rights Reserved.

Daily Habit OS is an independent project created and maintained by
an individual developer. This is NOT a registered company.

This software and its source code are proprietary and confidential.
Unauthorized copying, modification, distribution, or use of this
software, via any medium, is strictly prohibited.

The application is FREE to use through our official website at
https://dailyhabitos.online. Users may access and use the application
for personal or commercial habit tracking purposes.

The software is provided for use under the terms of service available
at https://dailyhabitos.online/terms.

For licensing inquiries, please contact: legal@dailyhabitos.online`}
            </pre>
          </div>
        </div>

        {/* Attribution */}
        <div className="bg-gradient-to-r from-primary/10 via-purple-500/10 to-pink-500/10 border border-white/10 rounded-2xl p-8 text-center">
          <h2 className="text-xl font-bold text-foreground mb-3">Thank You, Open Source Community! 🙏</h2>
          <p className="text-foreground-muted max-w-xl mx-auto">
            While our application is proprietary, we deeply appreciate the open source 
            libraries that make our work possible. We support open source through contributions 
            and sponsorships.
          </p>
        </div>
      </div>
    </div>
  )
}
