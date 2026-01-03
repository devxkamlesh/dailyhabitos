'use client'

import { useEffect, useState } from 'react'
import Script from 'next/script'

interface TrackingCode {
  code_type: string
  tracking_id: string | null
  script_code: string | null
  placement: string
}

// Check if tracking is enabled via environment variable
const TRACKING_ENABLED = process.env.NEXT_PUBLIC_TRACKING_ENABLED === 'true'

export function TrackingScripts() {
  const [codes, setCodes] = useState<TrackingCode[]>([])
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    // Don't fetch if tracking is disabled or already loaded
    if (!TRACKING_ENABLED || loaded) return

    const controller = new AbortController()
    
    fetch('/api/tracking-codes', { signal: controller.signal })
      .then(res => {
        if (!res.ok) return { success: false, data: [] }
        return res.json()
      })
      .then(data => {
        if (data.success && data.data?.length > 0) {
          setCodes(data.data)
        }
        setLoaded(true)
      })
      .catch((err) => {
        // Silently fail - tracking is optional
        if (err.name !== 'AbortError') {
          setLoaded(true)
        }
      })

    return () => controller.abort()
  }, [loaded])

  // Don't render anything if tracking disabled or no codes
  if (!TRACKING_ENABLED || codes.length === 0) return null

  return (
    <>
      {codes.map((code, index) => {
        // Google Analytics
        if (code.code_type === 'google_analytics' && code.tracking_id) {
          return (
            <div key={`ga-${index}`}>
              <Script
                src={`https://www.googletagmanager.com/gtag/js?id=${code.tracking_id}`}
                strategy="afterInteractive"
              />
              <Script id={`ga-init-${index}`} strategy="afterInteractive">
                {`
                  window.dataLayer = window.dataLayer || [];
                  function gtag(){dataLayer.push(arguments);}
                  gtag('js', new Date());
                  gtag('config', '${code.tracking_id}');
                `}
              </Script>
            </div>
          )
        }

        // Google Tag Manager
        if (code.code_type === 'google_tag_manager' && code.tracking_id) {
          return (
            <Script key={`gtm-${index}`} id={`gtm-${index}`} strategy="afterInteractive">
              {`
                (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
                new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
                j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
                'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
                })(window,document,'script','dataLayer','${code.tracking_id}');
              `}
            </Script>
          )
        }

        // Google Ads Conversion Tracking
        if (code.code_type === 'google_ads' && code.tracking_id) {
          // Check if it's AdSense (ca-pub-) or Ads conversion (AW-)
          if (code.tracking_id.startsWith('ca-pub-')) {
            return (
              <Script
                key={`adsense-${index}`}
                src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${code.tracking_id}`}
                crossOrigin="anonymous"
                strategy="afterInteractive"
              />
            )
          } else {
            return (
              <div key={`gads-${index}`}>
                <Script
                  src={`https://www.googletagmanager.com/gtag/js?id=${code.tracking_id}`}
                  strategy="afterInteractive"
                />
                <Script id={`gads-init-${index}`} strategy="afterInteractive">
                  {`
                    window.dataLayer = window.dataLayer || [];
                    function gtag(){dataLayer.push(arguments);}
                    gtag('js', new Date());
                    gtag('config', '${code.tracking_id}');
                  `}
                </Script>
              </div>
            )
          }
        }

        // Google Search Console (meta tag verification)
        if (code.code_type === 'google_search_console' && code.tracking_id) {
          // This should be added as a meta tag in head, handled separately
          return null
        }

        // Facebook Pixel
        if (code.code_type === 'facebook_pixel' && code.tracking_id) {
          return (
            <Script key={`fbp-${index}`} id={`fbp-${index}`} strategy="afterInteractive">
              {`
                !function(f,b,e,v,n,t,s)
                {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
                n.callMethod.apply(n,arguments):n.queue.push(arguments)};
                if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
                n.queue=[];t=b.createElement(e);t.async=!0;
                t.src=v;s=b.getElementsByTagName(e)[0];
                s.parentNode.insertBefore(t,s)}(window, document,'script',
                'https://connect.facebook.net/en_US/fbevents.js');
                fbq('init', '${code.tracking_id}');
                fbq('track', 'PageView');
              `}
            </Script>
          )
        }

        // Custom Script
        if (code.code_type === 'custom' && code.script_code) {
          return (
            <Script key={`custom-${index}`} id={`custom-${index}`} strategy="afterInteractive">
              {code.script_code}
            </Script>
          )
        }

        return null
      })}
    </>
  )
}

// Server component for meta tags (GSC verification)
export function TrackingMetaTags({ codes }: { codes: TrackingCode[] }) {
  return (
    <>
      {codes
        .filter(c => c.code_type === 'google_search_console' && c.tracking_id)
        .map((code, index) => {
          // Extract verification code from full meta tag or just the code
          let content = code.tracking_id!
          if (content.includes('content="')) {
            const match = content.match(/content="([^"]+)"/)
            if (match) content = match[1]
          }
          return (
            <meta key={`gsc-${index}`} name="google-site-verification" content={content} />
          )
        })}
    </>
  )
}
