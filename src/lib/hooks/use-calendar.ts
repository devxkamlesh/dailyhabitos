'use client'

import { useState, useEffect, useCallback } from 'react'
import { api } from '@/lib/api/client'

export interface CalendarDayData {
  completed: number
  total: number
  completionRate: number
  isPerfectDay: boolean
  habits?: {
    id: string
    name: string
    icon: string
    completed: boolean
    value?: number
    target?: number
  }[]
}

export interface CalendarData {
  [date: string]: CalendarDayData
}

export interface CalendarStats {
  totalDays: number
  completedDays: number
  perfectDays: number
  averageCompletion: number
}

export function useCalendar() {
  const [year, setYear] = useState(new Date().getFullYear())
  const [month, setMonth] = useState(new Date().getMonth())
  const [data, setData] = useState<CalendarData>({})
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [dayDetails, setDayDetails] = useState<CalendarDayData | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadingDay, setLoadingDay] = useState(false)

  // Fetch calendar data for month
  const fetchCalendarData = useCallback(async () => {
    setLoading(true)
    try {
      const result = await api.calendar.getData(year, month)
      if (result.success && result.data) {
        // Transform API data to include completion rates
        const transformed: CalendarData = {}
        const rawData = result.data.data
        
        Object.entries(rawData).forEach(([date, dayData]) => {
          const completionRate = dayData.total > 0 
            ? Math.round((dayData.completed / dayData.total) * 100) 
            : 0
          transformed[date] = {
            completed: dayData.completed,
            total: dayData.total,
            completionRate,
            isPerfectDay: dayData.total > 0 && dayData.completed === dayData.total,
          }
        })
        setData(transformed)
      }
    } catch (error) {
      console.error('Failed to fetch calendar data:', error)
    } finally {
      setLoading(false)
    }
  }, [year, month])

  // Fetch day details
  const fetchDayDetails = useCallback(async (date: string) => {
    setLoadingDay(true)
    try {
      const result = await api.calendar.getDayDetails(date)
      
      if (result.success && result.data) {
        setDayDetails({
          completed: result.data.completed,
          total: result.data.total,
          completionRate: result.data.completionRate,
          isPerfectDay: result.data.isPerfectDay,
          habits: result.data.habits.map((h) => ({
            id: h.id,
            name: h.name,
            icon: h.icon || 'check',
            completed: h.completed,
            value: h.value,
            target: h.target,
          })),
        })
      } else {
        // Fallback to calendar data
        if (data[date]) {
          setDayDetails(data[date])
        } else {
          setDayDetails(null)
        }
      }
    } catch (error) {
      console.error('Failed to fetch day details:', error)
      // Fallback to calendar data
      if (data[date]) {
        setDayDetails(data[date])
      } else {
        setDayDetails(null)
      }
    } finally {
      setLoadingDay(false)
    }
  }, [data])

  // Calculate stats
  const stats: CalendarStats = {
    totalDays: Object.keys(data).length,
    completedDays: Object.values(data).filter(d => d.completed > 0).length,
    perfectDays: Object.values(data).filter(d => d.isPerfectDay).length,
    averageCompletion: Object.values(data).length > 0
      ? Math.round(Object.values(data).reduce((sum, d) => sum + d.completionRate, 0) / Object.values(data).length)
      : 0,
  }

  // Navigation
  const goToPrevMonth = () => {
    if (month === 0) {
      setYear(year - 1)
      setMonth(11)
    } else {
      setMonth(month - 1)
    }
  }

  const goToNextMonth = () => {
    if (month === 11) {
      setYear(year + 1)
      setMonth(0)
    } else {
      setMonth(month + 1)
    }
  }

  const goToToday = () => {
    const today = new Date()
    setYear(today.getFullYear())
    setMonth(today.getMonth())
    setSelectedDate(today.toISOString().split('T')[0])
  }

  // Select date
  const selectDate = (date: string) => {
    setSelectedDate(date)
    fetchDayDetails(date)
  }

  // Fetch data when month/year changes
  useEffect(() => {
    fetchCalendarData()
  }, [fetchCalendarData])

  return {
    year,
    month,
    data,
    stats,
    selectedDate,
    dayDetails,
    loading,
    loadingDay,
    goToPrevMonth,
    goToNextMonth,
    goToToday,
    selectDate,
    refresh: fetchCalendarData,
  }
}
