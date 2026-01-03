'use client'

import { useState, useEffect, useCallback, useRef } from 'react'

interface SidebarFeature {
  id: string
  key: string
  name: string
  route: string | null
  enabled: boolean
  required_plan: string | null
  show_in_sidebar: boolean
}

interface FeatureData {
  enabledRoutes: Set<string>
  managedRoutes: Set<string>
  planTags: Map<string, 'pro' | 'premium' | null>
  proRoutes: Set<string>
  premiumRoutes: Set<string>
}

// Global cache to share between components
let globalCache: FeatureData | null = null
let globalLastFetch = 0
let globalFetchPromise: Promise<FeatureData | null> | null = null
const CACHE_DURATION = 5 * 60 * 1000 // 5 minutes

async function fetchFeaturesFromAPI(): Promise<FeatureData | null> {
  try {
    const res = await fetch('/api/features/sidebar')
    const json = await res.json()

    if (json.success && json.data) {
      const features: SidebarFeature[] = json.data
      const enabledRoutes = new Set<string>()
      const managedRoutes = new Set<string>()
      const planTags = new Map<string, 'pro' | 'premium' | null>()
      const proRoutes = new Set<string>()
      const premiumRoutes = new Set<string>()

      features.forEach((f) => {
        if (f.route) {
          managedRoutes.add(f.route)
          if (f.enabled && f.show_in_sidebar !== false) {
            enabledRoutes.add(f.route)
          }
          if (f.required_plan === 'pro') {
            planTags.set(f.route, 'pro')
            proRoutes.add(f.route)
          } else if (f.required_plan === 'premium') {
            planTags.set(f.route, 'premium')
            premiumRoutes.add(f.route)
          } else {
            planTags.set(f.route, null)
          }
        }
      })

      return { enabledRoutes, managedRoutes, planTags, proRoutes, premiumRoutes }
    }
    return null
  } catch (error) {
    console.error('Failed to fetch sidebar features:', error)
    return null
  }
}

export function useSidebarFeatures() {
  const [featureData, setFeatureData] = useState<FeatureData>(() => 
    globalCache || {
      enabledRoutes: new Set<string>(),
      managedRoutes: new Set<string>(),
      planTags: new Map<string, 'pro' | 'premium' | null>(),
      proRoutes: new Set<string>(),
      premiumRoutes: new Set<string>(),
    }
  )
  const [loading, setLoading] = useState(!globalCache)

  const fetchFeatures = useCallback(async (force = false) => {
    const now = Date.now()
    
    // Return cached data if still valid
    if (!force && globalCache && now - globalLastFetch < CACHE_DURATION) {
      setFeatureData(globalCache)
      setLoading(false)
      return
    }

    // If already fetching, wait for that promise
    if (globalFetchPromise) {
      const result = await globalFetchPromise
      if (result) {
        setFeatureData(result)
      }
      setLoading(false)
      return
    }

    // Start new fetch
    setLoading(true)
    globalFetchPromise = fetchFeaturesFromAPI()
    
    const result = await globalFetchPromise
    globalFetchPromise = null
    
    if (result) {
      globalCache = result
      globalLastFetch = now
      setFeatureData(result)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    fetchFeatures()
  }, [fetchFeatures])

  return {
    ...featureData,
    loading,
    refetch: () => fetchFeatures(true)
  }
}
