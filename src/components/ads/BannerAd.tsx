'use client'

import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'

const ADSENSE_CLIENT = 'ca-pub-9040114877467261'

interface BannerAdProps {
  slot?: string
  className?: string
  dismissible?: boolean
  onDismiss?: () => void
}

export function BannerAd({ 
  slot = '1234567890', 
  className = '',
  dismissible = false,
  onDismiss 
}: BannerAdProps) {
  const adRef = useRef<HTMLModElement>(null)
  const [dismissed, setDismissed] = useState(false)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    if (dismissed || loaded) return

    try {
      const adsbygoogle = (window as any).adsbygoogle || []
      adsbygoogle.push({})
      setLoaded(true)
    } catch (error) {
      console.error('Banner ad error:', error)
    }
  }, [dismissed, loaded])

  const handleDismiss = () => {
    setDismissed(true)
    onDismiss?.()
  }

  if (dismissed) return null

  return (
    <div className={`relative w-full overflow-hidden rounded-lg border border-border bg-surface/30 ${className}`}>
      {dismissible && (
        <button
          onClick={handleDismiss}
          className="absolute right-2 top-2 z-10 rounded-full bg-background/80 p-1 text-foreground-muted hover:bg-background hover:text-foreground"
          aria-label="Dismiss ad"
        >
          <X size={14} />
        </button>
      )}
      <ins
        ref={adRef}
        className="adsbygoogle"
        style={{ display: 'block', width: '100%', height: '90px' }}
        data-ad-client={ADSENSE_CLIENT}
        data-ad-slot={slot}
        data-ad-format="horizontal"
        data-full-width-responsive="true"
      />
    </div>
  )
}
