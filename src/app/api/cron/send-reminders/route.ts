import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { verifyCronSecret } from '@/lib/middleware/cron-auth'
import { sendNotificationToUser } from '@/lib/notifications/service'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  if (!verifyCronSecret(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json().catch(() => ({}))
    const time = body.time || 'morning' // morning, noon, evening
    
    const serviceClient = createServiceClient()
    const today = new Date().toISOString().split('T')[0]

    // Get users with active habits who haven't completed them today
    const { data: habits } = await serviceClient
      .from('user_habit')
      .select(`
        id,
        user_id,
        name,
        reminder_time,
        user:user_id (
          id
        )
      `)
      .eq('is_active', true)
      .eq('reminder_enabled', true)

    if (!habits || habits.length === 0) {
      return NextResponse.json({ success: true, message: 'No habits with reminders', sent: 0 })
    }

    // Get today's completions
    const { data: completions } = await serviceClient
      .from('habit_completion')
      .select('habit_id')
      .gte('completed_at', `${today}T00:00:00`)

    const completedHabitIds = new Set(completions?.map(c => c.habit_id) || [])

    // Filter habits that need reminders
    const habitsToRemind = habits.filter(h => {
      if (completedHabitIds.has(h.id)) return false
      
      // Check if reminder time matches current time slot
      const reminderHour = h.reminder_time ? parseInt(h.reminder_time.split(':')[0]) : 8
      if (time === 'morning' && reminderHour >= 6 && reminderHour < 12) return true
      if (time === 'noon' && reminderHour >= 12 && reminderHour < 17) return true
      if (time === 'evening' && reminderHour >= 17) return true
      return false
    })

    // Group by user
    const userHabits = new Map<string, string[]>()
    for (const habit of habitsToRemind) {
      const userId = habit.user_id
      if (!userHabits.has(userId)) userHabits.set(userId, [])
      userHabits.get(userId)!.push(habit.name)
    }

    // Send actual push notifications to each user
    let sentCount = 0
    let failedCount = 0
    const results: { userId: string; success: boolean; pushSent?: number }[] = []

    for (const [userId, habitNames] of userHabits) {
      try {
        const result = await sendNotificationToUser(
          userId,
          {
            title: '⏰ Habit Reminder',
            body: habitNames.length === 1 
              ? `Don't forget: ${habitNames[0]}`
              : `Don't forget your ${habitNames.length} habits: ${habitNames.slice(0, 3).join(', ')}${habitNames.length > 3 ? '...' : ''}`,
            icon: '/icons/icon-192x192.png',
            url: '/dashboard',
          },
          'push'
        )
        
        if (result.push && result.push > 0) {
          sentCount++
          results.push({ userId, success: true, pushSent: result.push })
        } else {
          failedCount++
          results.push({ userId, success: false })
        }
      } catch (error) {
        console.error(`Failed to send notification to user ${userId}:`, error)
        failedCount++
        results.push({ userId, success: false })
      }
    }

    return NextResponse.json({ 
      success: true, 
      time,
      usersNotified: sentCount,
      usersFailed: failedCount,
      habitsReminded: habitsToRemind.length,
      totalUsersProcessed: userHabits.size,
    })
  } catch (error) {
    console.error('Send reminders cron error:', error)
    return NextResponse.json({ success: false, error: 'Failed to send reminders' }, { status: 500 })
  }
}
