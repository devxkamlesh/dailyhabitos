import { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  const baseUrl = 'https://dailyhabitos.online'

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/api/',
          '/admin/',
          '/dashboard/',
          '/settings/',
          '/profile/',
          '/habits/',
          '/journal/',
          '/focus/',
          '/analytics/',
          '/achievements/',
          '/leaderboard/',
          '/friends/',
          '/shop/',
          '/inventory/',
          '/notifications/',
          '/subscription/',
          '/auth/',
          '/banned/',
          '/feature-disabled/',
          '/_next/',
          '/static/',
        ],
      },
      {
        userAgent: 'Googlebot',
        allow: '/',
        disallow: [
          '/api/',
          '/admin/',
          '/dashboard/',
          '/settings/',
          '/profile/',
          '/habits/',
          '/journal/',
          '/focus/',
          '/analytics/',
          '/achievements/',
          '/leaderboard/',
          '/friends/',
          '/shop/',
          '/inventory/',
          '/notifications/',
          '/subscription/',
          '/auth/',
          '/banned/',
          '/feature-disabled/',
        ],
      },
      {
        userAgent: 'Bingbot',
        allow: '/',
        disallow: [
          '/api/',
          '/admin/',
          '/dashboard/',
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  }
}
