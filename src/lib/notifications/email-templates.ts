/**
 * Email Templates for Daily Habit OS
 * Beautiful, responsive email templates
 */

// Get app URL from environment or default to production domain
function getAppUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL || 'https://dailyhabitos.online'
}

const baseStyles = `
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  background: #f5f5f7;
  padding: 40px 20px;
  margin: 0;
`

const cardStyles = `
  max-width: 480px;
  margin: 0 auto;
  background: white;
  border-radius: 16px;
  padding: 32px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.08);
`

const buttonStyles = `
  display: inline-block;
  background: #6366f1;
  color: white;
  padding: 12px 24px;
  border-radius: 8px;
  text-decoration: none;
  font-weight: 500;
`

const footerStyles = `
  margin: 32px 0 0;
  padding-top: 24px;
  border-top: 1px solid #e5e5e7;
  font-size: 12px;
  color: #86868b;
  text-align: center;
`

export function generateHabitReminderEmail(data: {
  name: string
  habitName: string
  streak: number
  habitIcon?: string
}): string {
  return `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
    <body style="${baseStyles}">
      <div style="${cardStyles}">
        <div style="text-align: center; margin-bottom: 24px;">
          <div style="font-size: 48px; margin-bottom: 8px;">${data.habitIcon || '⏰'}</div>
          <h1 style="margin: 0; font-size: 22px; color: #1d1d1f;">Time for ${data.habitName}</h1>
        </div>
        
        <p style="margin: 0 0 16px; font-size: 16px; color: #6e6e73; line-height: 1.5; text-align: center;">
          Hey ${data.name}! ${data.streak > 0 
            ? `Don't break your <strong style="color: #f59e0b;">${data.streak}-day streak</strong>!` 
            : 'Start building your streak today!'}
        </p>
        
        ${data.streak > 0 ? `
        <div style="background: linear-gradient(135deg, #fef3c7, #fde68a); border-radius: 12px; padding: 16px; margin: 24px 0; text-align: center;">
          <span style="font-size: 24px;">🔥</span>
          <p style="margin: 8px 0 0; font-size: 14px; color: #92400e; font-weight: 500;">${data.streak} Day Streak</p>
        </div>
        ` : ''}

        <div style="text-align: center;">
          <a href="${getAppUrl()}/habits" style="${buttonStyles}">Complete Now</a>
        </div>
        
        <div style="${footerStyles}">
          Daily Habit OS • <a href="${getAppUrl()}/settings" style="color: #6366f1;">Manage notifications</a>
        </div>
      </div>
    </body>
    </html>
  `
}

export function generateStreakAlertEmail(data: {
  name: string
  habits: { name: string; streak: number }[]
}): string {
  const habitList = data.habits.slice(0, 5).map(h => 
    `<li style="margin: 8px 0; color: #1d1d1f;">${h.name} <span style="color: #f59e0b;">(${h.streak} days)</span></li>`
  ).join('')

  return `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
    <body style="${baseStyles}">
      <div style="${cardStyles}">
        <div style="text-align: center; margin-bottom: 24px;">
          <div style="font-size: 48px; margin-bottom: 8px;">⚠️</div>
          <h1 style="margin: 0; font-size: 22px; color: #1d1d1f;">Streak at Risk!</h1>
        </div>
        
        <p style="margin: 0 0 16px; font-size: 16px; color: #6e6e73; line-height: 1.5; text-align: center;">
          Hey ${data.name}, these habits need your attention before midnight:
        </p>
        
        <div style="background: #fef2f2; border-radius: 12px; padding: 16px; margin: 24px 0;">
          <ul style="margin: 0; padding-left: 20px; font-size: 14px;">
            ${habitList}
          </ul>
        </div>

        <div style="text-align: center;">
          <a href="${getAppUrl()}/habits" style="${buttonStyles}">Complete Now</a>
        </div>
        
        <div style="${footerStyles}">
          Daily Habit OS • <a href="${getAppUrl()}/settings" style="color: #6366f1;">Manage notifications</a>
        </div>
      </div>
    </body>
    </html>
  `
}


export function generateWeeklySummaryEmail(data: {
  name: string
  completions: number
  xp: number
  streak: number
  habitCount: number
  perfectDays?: number
}): string {
  const completionRate = data.habitCount > 0 
    ? Math.round((data.completions / (data.habitCount * 7)) * 100) 
    : 0

  return `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
    <body style="${baseStyles}">
      <div style="${cardStyles}">
        <div style="text-align: center; margin-bottom: 24px;">
          <div style="font-size: 48px; margin-bottom: 8px;">📊</div>
          <h1 style="margin: 0; font-size: 22px; color: #1d1d1f;">Your Week in Review</h1>
          <p style="margin: 8px 0 0; font-size: 14px; color: #6e6e73;">Hey ${data.name}!</p>
        </div>
        
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin: 24px 0;">
          <div style="background: #f5f5f7; border-radius: 12px; padding: 16px; text-align: center;">
            <div style="font-size: 28px; font-weight: 600; color: #1d1d1f;">${data.completions}</div>
            <div style="font-size: 11px; color: #6e6e73; margin-top: 4px;">Completions</div>
          </div>
          <div style="background: #f5f5f7; border-radius: 12px; padding: 16px; text-align: center;">
            <div style="font-size: 28px; font-weight: 600; color: #6366f1;">${data.xp}</div>
            <div style="font-size: 11px; color: #6e6e73; margin-top: 4px;">XP Earned</div>
          </div>
          <div style="background: #f5f5f7; border-radius: 12px; padding: 16px; text-align: center;">
            <div style="font-size: 28px; font-weight: 600; color: #f59e0b;">🔥 ${data.streak}</div>
            <div style="font-size: 11px; color: #6e6e73; margin-top: 4px;">Best Streak</div>
          </div>
        </div>

        ${completionRate >= 80 ? `
        <div style="background: linear-gradient(135deg, #dcfce7, #bbf7d0); border-radius: 12px; padding: 16px; margin: 24px 0; text-align: center;">
          <span style="font-size: 24px;">🏆</span>
          <p style="margin: 8px 0 0; font-size: 14px; color: #166534; font-weight: 500;">
            Amazing! ${completionRate}% completion rate this week!
          </p>
        </div>
        ` : completionRate >= 50 ? `
        <div style="background: linear-gradient(135deg, #fef3c7, #fde68a); border-radius: 12px; padding: 16px; margin: 24px 0; text-align: center;">
          <span style="font-size: 24px;">💪</span>
          <p style="margin: 8px 0 0; font-size: 14px; color: #92400e; font-weight: 500;">
            Good progress! ${completionRate}% completion rate. Keep pushing!
          </p>
        </div>
        ` : `
        <div style="background: #f5f5f7; border-radius: 12px; padding: 16px; margin: 24px 0; text-align: center;">
          <span style="font-size: 24px;">🌱</span>
          <p style="margin: 8px 0 0; font-size: 14px; color: #6e6e73; font-weight: 500;">
            Every step counts! Let's make this week even better.
          </p>
        </div>
        `}

        <div style="text-align: center;">
          <a href="${getAppUrl()}/dashboard" style="${buttonStyles}">View Dashboard</a>
        </div>
        
        <div style="${footerStyles}">
          Daily Habit OS • <a href="${getAppUrl()}/settings" style="color: #6366f1;">Manage notifications</a>
        </div>
      </div>
    </body>
    </html>
  `
}

export function generateStreakMilestoneEmail(data: {
  name: string
  habitName: string
  days: number
  habitIcon?: string
}): string {
  const milestoneEmoji = data.days >= 365 ? '👑' : data.days >= 100 ? '🏆' : data.days >= 30 ? '⭐' : '🎉'
  const milestoneMessage = data.days >= 365 
    ? 'ONE YEAR! You are a legend!' 
    : data.days >= 100 
    ? 'Triple digits! Incredible dedication!' 
    : data.days >= 30 
    ? 'One month strong! You\'re building a real habit.' 
    : 'One week of consistency! Amazing start!'

  return `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
    <body style="${baseStyles}">
      <div style="${cardStyles}">
        <div style="text-align: center; margin-bottom: 24px;">
          <div style="font-size: 64px; margin-bottom: 8px;">${milestoneEmoji}</div>
          <h1 style="margin: 0; font-size: 28px; color: #1d1d1f;">${data.days} Day Streak!</h1>
        </div>
        
        <p style="margin: 0 0 16px; font-size: 16px; color: #6e6e73; line-height: 1.5; text-align: center;">
          Congratulations ${data.name}! ${milestoneMessage}
        </p>
        
        <div style="background: linear-gradient(135deg, #fef3c7, #fde68a); border-radius: 16px; padding: 24px; margin: 24px 0; text-align: center;">
          <div style="font-size: 32px; margin-bottom: 8px;">${data.habitIcon || '🔥'}</div>
          <p style="margin: 0; font-size: 18px; color: #92400e; font-weight: 600;">${data.habitName}</p>
          <p style="margin: 8px 0 0; font-size: 14px; color: #b45309;">${data.days} consecutive days</p>
        </div>

        <div style="text-align: center;">
          <a href="${getAppUrl()}/achievements" style="${buttonStyles}">View Achievements</a>
        </div>
        
        <div style="${footerStyles}">
          Daily Habit OS • <a href="${getAppUrl()}/settings" style="color: #6366f1;">Manage notifications</a>
        </div>
      </div>
    </body>
    </html>
  `
}

export function generateWelcomeEmail(data: { name: string }): string {
  return `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
    <body style="${baseStyles}">
      <div style="${cardStyles}">
        <div style="text-align: center; margin-bottom: 24px;">
          <div style="font-size: 64px; margin-bottom: 8px;">🎯</div>
          <h1 style="margin: 0; font-size: 24px; color: #1d1d1f;">Welcome to Daily Habit OS!</h1>
        </div>
        
        <p style="margin: 0 0 16px; font-size: 16px; color: #6e6e73; line-height: 1.6; text-align: center;">
          Hey ${data.name}! You're about to transform your daily routine into a powerful system for growth.
        </p>
        
        <div style="background: #f5f5f7; border-radius: 12px; padding: 20px; margin: 24px 0;">
          <p style="margin: 0 0 12px; font-size: 14px; color: #1d1d1f; font-weight: 500;">Get started:</p>
          <ul style="margin: 0; padding-left: 20px; font-size: 14px; color: #6e6e73; line-height: 1.8;">
            <li>Create your first habit</li>
            <li>Set reminder times</li>
            <li>Build streaks & earn XP</li>
            <li>Level up your life!</li>
          </ul>
        </div>

        <div style="text-align: center;">
          <a href="${getAppUrl()}/habits/new" style="${buttonStyles}">Create First Habit</a>
        </div>
        
        <div style="${footerStyles}">
          Daily Habit OS • <a href="${getAppUrl()}" style="color: #6366f1;">dailyhabitos.online</a>
        </div>
      </div>
    </body>
    </html>
  `
}

export function generateInactivityEmail(data: { name: string; days: number; lastHabit?: string }): string {
  return `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
    <body style="${baseStyles}">
      <div style="${cardStyles}">
        <div style="text-align: center; margin-bottom: 24px;">
          <div style="font-size: 64px; margin-bottom: 8px;">👋</div>
          <h1 style="margin: 0; font-size: 24px; color: #1d1d1f;">We miss you!</h1>
        </div>
        
        <p style="margin: 0 0 16px; font-size: 16px; color: #6e6e73; line-height: 1.6; text-align: center;">
          Hey ${data.name}, it's been ${data.days} days since your last activity. Your habits are waiting for you!
        </p>
        
        ${data.lastHabit ? `
        <div style="background: #f5f5f7; border-radius: 12px; padding: 16px; margin: 24px 0; text-align: center;">
          <p style="margin: 0; font-size: 14px; color: #6e6e73;">Last completed:</p>
          <p style="margin: 8px 0 0; font-size: 16px; color: #1d1d1f; font-weight: 500;">${data.lastHabit}</p>
        </div>
        ` : ''}

        <p style="margin: 0 0 24px; font-size: 14px; color: #6e6e73; line-height: 1.5; text-align: center;">
          Remember: Small consistent actions lead to big results. Even one habit today makes a difference!
        </p>

        <div style="text-align: center;">
          <a href="${getAppUrl()}/dashboard" style="${buttonStyles}">Get Back on Track</a>
        </div>
        
        <div style="${footerStyles}">
          Daily Habit OS • <a href="${getAppUrl()}/settings" style="color: #6366f1;">Manage notifications</a>
        </div>
      </div>
    </body>
    </html>
  `
}
