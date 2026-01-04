'use client'

import { useEffect, useRef, useState } from 'react'

const ADSENSE_CLIENT = 'ca-pub-9040114877467261'

interface NativeAdProps {
  slot?: string
  className?: string
}

export function NativeAd({ slot = '1234567891', className = '' }: NativeAdProps) {
  const adRef = useRef<HTMLModElement>(null)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    if (loaded) return

    try {
      const adsbygoogle = (window as any).adsbygoogle || []
      adsbygoogle.push({})
      setLoaded(true)
    } catch (error) {
      console.error('Native ad error:', error)
    }
  }, [loaded])

  return (
    <div className={`overflow-hidden rounded-xl border border-border bg-surface p-4 ${className}`}>
      <div className="mb-2 text-xs text-foreground-muted">Sponsored</div>
      <ins
        ref={adRef}
        className="adsbygoogle"
        style={{ display: 'block', width: '100%', minHeight: '120px' }}
        data-ad-client={ADSENSE_CLIENT}
        data-ad-slot={slot}
        data-ad-format="fluid"
        data-ad-layout-key="-6t+ed+2i-1n-4w"
      />
    </div>
  )
}
