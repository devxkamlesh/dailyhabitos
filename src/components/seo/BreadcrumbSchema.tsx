'use client'

import { usePathname } from 'next/navigation'
import Script from 'next/script'

interface BreadcrumbItem {
  name: string
  url: string
}

const SITE_URL = 'https://dailyhabitos.online'

// Map paths to readable names
const pathNames: Record<string, string> = {
  '': 'Home',
  'features': 'Features',
  'habits': 'Habit Tracking',
  'goals': 'Goal Tracking',
  'pricing': 'Pricing',
  'about': 'About Us',
  'contact': 'Contact',
  'community': 'Community',
  'blog': 'Blog',
  'help': 'Help Center',
  'press': 'Press Kit',
  'privacy': 'Privacy Policy',
  'terms': 'Terms of Service',
  'cookies': 'Cookie Policy',
  'licenses': 'Licenses',
  'status': 'Status',
  'changelog': 'Changelog',
  'roadmap': 'Roadmap',
  'docs': 'Documentation',
  'careers': 'Careers',
  'gdpr': 'GDPR',
  'login': 'Login',
  'signup': 'Sign Up',
  'forgot-password': 'Forgot Password',
  'reset-password': 'Reset Password',
  'verify': 'Verify Email',
  // Blog posts
  'daily-habit-tracker-guide': 'Daily Habit Tracker Guide',
  'monthly-habit-tracker-guide': 'Monthly Habit Tracker Guide',
}

export function BreadcrumbSchema() {
  const pathname = usePathname()
  
  // Don't render for app routes (dashboard, settings, etc.)
  if (pathname?.startsWith('/dashboard') || 
      pathname?.startsWith('/settings') || 
      pathname?.startsWith('/admin') ||
      pathname?.startsWith('/habits') ||
      pathname?.startsWith('/journal') ||
      pathname?.startsWith('/focus') ||
      pathname?.startsWith('/analytics') ||
      pathname?.startsWith('/achievements') ||
      pathname?.startsWith('/profile')) {
    return null
  }

  // Build breadcrumb items from path
  const pathSegments = pathname?.split('/').filter(Boolean) || []
  
  const breadcrumbItems: BreadcrumbItem[] = [
    { name: 'Home', url: SITE_URL }
  ]

  let currentPath = ''
  pathSegments.forEach((segment) => {
    currentPath += `/${segment}`
    const name = pathNames[segment] || segment.charAt(0).toUpperCase() + segment.slice(1).replace(/-/g, ' ')
    breadcrumbItems.push({
      name,
      url: `${SITE_URL}${currentPath}`
    })
  })

  // Don't render if only home
  if (breadcrumbItems.length <= 1) {
    return null
  }

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: breadcrumbItems.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  }

  return (
    <Script
      id="breadcrumb-schema"
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
    />
  )
}
