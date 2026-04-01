import { NextResponse } from 'next/server'

// GET /api/api-playground/endpoints - Get all available API endpoints
export async function GET() {
  try {
    const endpoints = [
      // Authentication
      { method: 'POST', path: '/api/auth/signup', category: 'Authentication', description: 'Register new user' },
      { method: 'POST', path: '/api/auth/login', category: 'Authentication', description: 'Login user' },
      { method: 'POST', path: '/api/auth/logout', category: 'Authentication', description: 'Logout user' },
      { method: 'POST', path: '/api/auth/refresh', category: 'Authentication', description: 'Refresh access token' },
      { method: 'POST', path: '/api/auth/forgot-password', category: 'Authentication', description: 'Request password reset' },
      { method: 'POST', path: '/api/auth/reset-password', category: 'Authentication', description: 'Reset password' },
      
      // User Profile
      { method: 'GET', path: '/api/profile', category: 'Profile', description: 'Get current user profile' },
      { method: 'PUT', path: '/api/profile', category: 'Profile', description: 'Update user profile' },
      { method: 'PUT', path: '/api/profile/privacy', category: 'Profile', description: 'Update privacy settings' },
      { method: 'GET', path: '/api/profile/stats', category: 'Profile', description: 'Get user statistics' },
      
      // Habits
      { method: 'GET', path: '/api/habits', category: 'Habits', description: 'List user habits' },
      { method: 'POST', path: '/api/habits', category: 'Habits', description: 'Create new habit' },
      { method: 'GET', path: '/api/habits/:id', category: 'Habits', description: 'Get habit details' },
      { method: 'PUT', path: '/api/habits/:id', category: 'Habits', description: 'Update habit' },
      { method: 'DELETE', path: '/api/habits/:id', category: 'Habits', description: 'Delete habit' },
      { method: 'POST', path: '/api/habits/:id/complete', category: 'Habits', description: 'Mark habit as completed' },
      { method: 'DELETE', path: '/api/habits/:id/complete', category: 'Habits', description: 'Uncomplete habit' },
      { method: 'GET', path: '/api/habits/:id/history', category: 'Habits', description: 'Get habit completion history' },
      
      // Templates
      { method: 'GET', path: '/api/templates', category: 'Templates', description: 'List habit templates' },
      { method: 'GET', path: '/api/templates/:id', category: 'Templates', description: 'Get template details' },
      { method: 'POST', path: '/api/templates/:id/use', category: 'Templates', description: 'Create habit from template' },
      
      // Tasks
      { method: 'GET', path: '/api/tasks', category: 'Tasks', description: 'List user tasks' },
      { method: 'POST', path: '/api/tasks', category: 'Tasks', description: 'Create new task' },
      { method: 'PATCH', path: '/api/tasks', category: 'Tasks', description: 'Update task' },
      { method: 'DELETE', path: '/api/tasks', category: 'Tasks', description: 'Delete task' },
      { method: 'POST', path: '/api/tasks/complete', category: 'Tasks', description: 'Complete task' },
      { method: 'DELETE', path: '/api/tasks/complete', category: 'Tasks', description: 'Uncomplete task' },
      
      // Streaks
      { method: 'GET', path: '/api/streaks', category: 'Streaks', description: 'Get user streaks' },
      { method: 'POST', path: '/api/streaks/sync', category: 'Streaks', description: 'Sync streak data' },
      { method: 'GET', path: '/api/streaks/milestones', category: 'Streaks', description: 'Get streak milestones' },
      { method: 'POST', path: '/api/streaks/milestones', category: 'Streaks', description: 'Claim streak milestone' },
      
      // Rewards
      { method: 'GET', path: '/api/rewards', category: 'Rewards', description: 'Get user rewards' },
      { method: 'POST', path: '/api/rewards/add-xp', category: 'Rewards', description: 'Add XP to user' },
      { method: 'POST', path: '/api/rewards/add-coins', category: 'Rewards', description: 'Add coins to user' },
      { method: 'POST', path: '/api/rewards/spend-coins', category: 'Rewards', description: 'Spend coins' },
      { method: 'GET', path: '/api/rewards/badges', category: 'Rewards', description: 'Get user badges' },
      { method: 'POST', path: '/api/rewards/badges/set-primary', category: 'Rewards', description: 'Set primary badge' },
      
      // Shop
      { method: 'GET', path: '/api/shop', category: 'Shop', description: 'List shop items' },
      { method: 'GET', path: '/api/shop/:id', category: 'Shop', description: 'Get shop item details' },
      { method: 'GET', path: '/api/shop/items', category: 'Shop', description: 'Get all shop items' },
      { method: 'POST', path: '/api/shop/purchase', category: 'Shop', description: 'Purchase shop item' },
      { method: 'GET', path: '/api/shop/badges', category: 'Shop', description: 'Get available badges' },
      { method: 'POST', path: '/api/shop/badges/purchase', category: 'Shop', description: 'Purchase badge' },
      
      // User Badges
      { method: 'GET', path: '/api/user/badges', category: 'User', description: 'Get user badges' },
      { method: 'PUT', path: '/api/user/badges/update', category: 'User', description: 'Update user badge' },
      
      // Settings
      { method: 'GET', path: '/api/settings', category: 'Settings', description: 'Get user settings' },
      { method: 'PUT', path: '/api/settings', category: 'Settings', description: 'Update user settings' },
      { method: 'POST', path: '/api/settings/password', category: 'Settings', description: 'Change password' },
      { method: 'POST', path: '/api/settings/export', category: 'Settings', description: 'Export user data' },
      { method: 'GET', path: '/api/settings/account', category: 'Settings', description: 'Get account settings' },
      { method: 'POST', path: '/api/settings/account', category: 'Settings', description: 'Update account settings' },
      { method: 'DELETE', path: '/api/settings/account', category: 'Settings', description: 'Delete account' },
      { method: 'GET', path: '/api/settings/sessions', category: 'Settings', description: 'Get active sessions' },
      { method: 'POST', path: '/api/settings/sessions/revoke', category: 'Settings', description: 'Revoke session' },
      { method: 'POST', path: '/api/settings/sessions/revoke-all', category: 'Settings', description: 'Revoke all sessions' },
      
      // Social & Leaderboard
      { method: 'GET', path: '/api/social-leaderboard', category: 'Social', description: 'Get social leaderboard' },
      { method: 'GET', path: '/api/social-leaderboard/compare/:friendId', category: 'Social', description: 'Compare with friend' },
      { method: 'GET', path: '/api/leaderboard', category: 'Social', description: 'Get global leaderboard' },
      
      // Friends
      { method: 'GET', path: '/api/friends', category: 'Friends', description: 'List friends' },
      { method: 'POST', path: '/api/friends/request', category: 'Friends', description: 'Send friend request' },
      { method: 'POST', path: '/api/friends/accept', category: 'Friends', description: 'Accept friend request' },
      { method: 'POST', path: '/api/friends/reject', category: 'Friends', description: 'Reject friend request' },
      { method: 'DELETE', path: '/api/friends/:id', category: 'Friends', description: 'Remove friend' },
      
      // Achievements
      { method: 'GET', path: '/api/achievements', category: 'Achievements', description: 'List achievements' },
      { method: 'GET', path: '/api/achievements/:id', category: 'Achievements', description: 'Get achievement details' },
      { method: 'POST', path: '/api/achievements/:id/claim', category: 'Achievements', description: 'Claim achievement reward' },
      
      // Analytics
      { method: 'GET', path: '/api/analytics/dashboard', category: 'Analytics', description: 'Get dashboard analytics' },
      { method: 'GET', path: '/api/analytics/habits', category: 'Analytics', description: 'Get habit analytics' },
      { method: 'GET', path: '/api/analytics/streaks', category: 'Analytics', description: 'Get streak analytics' },
      
      // Calendar
      { method: 'GET', path: '/api/calendar', category: 'Calendar', description: 'Get calendar data' },
      { method: 'GET', path: '/api/calendar/:date', category: 'Calendar', description: 'Get calendar for specific date' },
      
      // Focus Timer
      { method: 'GET', path: '/api/focus/sessions', category: 'Focus', description: 'Get focus sessions' },
      { method: 'POST', path: '/api/focus/sessions', category: 'Focus', description: 'Create focus session' },
      { method: 'PUT', path: '/api/focus/sessions/:id', category: 'Focus', description: 'Update focus session' },
      { method: 'DELETE', path: '/api/focus/sessions/:id', category: 'Focus', description: 'Delete focus session' },
      
      // Journal
      { method: 'GET', path: '/api/journal', category: 'Journal', description: 'List journal entries' },
      { method: 'POST', path: '/api/journal', category: 'Journal', description: 'Create journal entry' },
      { method: 'GET', path: '/api/journal/:id', category: 'Journal', description: 'Get journal entry' },
      { method: 'PUT', path: '/api/journal/:id', category: 'Journal', description: 'Update journal entry' },
      { method: 'DELETE', path: '/api/journal/:id', category: 'Journal', description: 'Delete journal entry' },
      
      // Notifications
      { method: 'GET', path: '/api/notifications', category: 'Notifications', description: 'List notifications' },
      { method: 'PUT', path: '/api/notifications/:id/read', category: 'Notifications', description: 'Mark notification as read' },
      { method: 'POST', path: '/api/notifications/read-all', category: 'Notifications', description: 'Mark all as read' },
      { method: 'DELETE', path: '/api/notifications/:id', category: 'Notifications', description: 'Delete notification' },
      
      // Billing & Subscription
      { method: 'GET', path: '/api/billing/plans', category: 'Billing', description: 'Get subscription plans' },
      { method: 'POST', path: '/api/billing/create-order', category: 'Billing', description: 'Create payment order' },
      { method: 'POST', path: '/api/billing/verify', category: 'Billing', description: 'Verify payment' },
      { method: 'GET', path: '/api/billing/subscription', category: 'Billing', description: 'Get subscription status' },
      { method: 'POST', path: '/api/billing/cancel', category: 'Billing', description: 'Cancel subscription' },
      
      // Plans
      { method: 'GET', path: '/api/plans', category: 'Plans', description: 'Get available plans' },
      { method: 'GET', path: '/api/plans/check', category: 'Plans', description: 'Check plan limits' },
      
      // Coupons
      { method: 'GET', path: '/api/coupons', category: 'Coupons', description: 'List coupons' },
      { method: 'POST', path: '/api/coupons/validate', category: 'Coupons', description: 'Validate coupon code' },
      
      // Blog
      { method: 'GET', path: '/api/blog', category: 'Blog', description: 'List blog posts' },
      { method: 'POST', path: '/api/blog', category: 'Blog', description: 'Create blog post' },
      { method: 'GET', path: '/api/blog/:slug', category: 'Blog', description: 'Get blog post' },
      { method: 'PUT', path: '/api/blog/:slug', category: 'Blog', description: 'Update blog post' },
      { method: 'DELETE', path: '/api/blog/:slug', category: 'Blog', description: 'Delete blog post' },
      
      // Feedback
      { method: 'POST', path: '/api/feedback', category: 'Feedback', description: 'Submit feedback' },
      { method: 'GET', path: '/api/feedback', category: 'Feedback', description: 'List feedback' },
      
      // Contact
      { method: 'POST', path: '/api/contact', category: 'Contact', description: 'Submit contact form' },
      
      // Newsletter
      { method: 'POST', path: '/api/newsletter/subscribe', category: 'Newsletter', description: 'Subscribe to newsletter' },
      { method: 'POST', path: '/api/newsletter/unsubscribe', category: 'Newsletter', description: 'Unsubscribe from newsletter' },
      
      // Admin - Users
      { method: 'GET', path: '/api/admin/users', category: 'Admin - Users', description: 'List all users' },
      { method: 'GET', path: '/api/admin/users/:id', category: 'Admin - Users', description: 'Get user details' },
      { method: 'PUT', path: '/api/admin/users/:id', category: 'Admin - Users', description: 'Update user' },
      { method: 'DELETE', path: '/api/admin/users/:id', category: 'Admin - Users', description: 'Delete user' },
      { method: 'POST', path: '/api/admin/users/:id/ban', category: 'Admin - Users', description: 'Ban user' },
      { method: 'POST', path: '/api/admin/users/:id/unban', category: 'Admin - Users', description: 'Unban user' },
      { method: 'GET', path: '/api/users/:id/tags', category: 'Admin - Users', description: 'Get user tags' },
      
      // Admin - Analytics
      { method: 'GET', path: '/api/admin/analytics', category: 'Admin - Analytics', description: 'Get admin analytics' },
      { method: 'GET', path: '/api/admin/analytics/users', category: 'Admin - Analytics', description: 'Get user analytics' },
      { method: 'GET', path: '/api/admin/analytics/habits', category: 'Admin - Analytics', description: 'Get habit analytics' },
      
      // Admin - Announcements
      { method: 'GET', path: '/api/admin/announcements', category: 'Admin - Announcements', description: 'List announcements' },
      { method: 'POST', path: '/api/admin/announcements', category: 'Admin - Announcements', description: 'Create announcement' },
      { method: 'PUT', path: '/api/admin/announcements/:id', category: 'Admin - Announcements', description: 'Update announcement' },
      { method: 'DELETE', path: '/api/admin/announcements/:id', category: 'Admin - Announcements', description: 'Delete announcement' },
      
      // Admin - Tags
      { method: 'GET', path: '/api/admin/tags', category: 'Admin - Tags', description: 'List custom tags' },
      { method: 'POST', path: '/api/admin/tags', category: 'Admin - Tags', description: 'Create tag' },
      { method: 'PUT', path: '/api/admin/tags/:id', category: 'Admin - Tags', description: 'Update tag' },
      { method: 'DELETE', path: '/api/admin/tags/:id', category: 'Admin - Tags', description: 'Delete tag' },
      
      // System
      { method: 'GET', path: '/api/status', category: 'System', description: 'Get system status' },
      { method: 'GET', path: '/api/health', category: 'System', description: 'Health check' },
      { method: 'GET', path: '/api/ready', category: 'System', description: 'Readiness check' },
      { method: 'GET', path: '/api/tracking-codes', category: 'System', description: 'Get tracking codes' },
      
      // API Playground
      { method: 'GET', path: '/api/api-playground/collections', category: 'API Playground', description: 'List collections' },
      { method: 'POST', path: '/api/api-playground/collections', category: 'API Playground', description: 'Create collection' },
      { method: 'PUT', path: '/api/api-playground/collections/:id', category: 'API Playground', description: 'Update collection' },
      { method: 'DELETE', path: '/api/api-playground/collections/:id', category: 'API Playground', description: 'Delete collection' },
      { method: 'POST', path: '/api/api-playground/requests', category: 'API Playground', description: 'Create request' },
      { method: 'PUT', path: '/api/api-playground/requests/:id', category: 'API Playground', description: 'Update request' },
      { method: 'DELETE', path: '/api/api-playground/requests/:id', category: 'API Playground', description: 'Delete request' },
      { method: 'GET', path: '/api/api-playground/history', category: 'API Playground', description: 'Get request history' },
      { method: 'POST', path: '/api/api-playground/history', category: 'API Playground', description: 'Add to history' },
      { method: 'DELETE', path: '/api/api-playground/history', category: 'API Playground', description: 'Clear history' },
    ]

    // Group by method
    const byMethod = endpoints.reduce((acc, endpoint) => {
      if (!acc[endpoint.method]) {
        acc[endpoint.method] = []
      }
      acc[endpoint.method].push(endpoint)
      return acc
    }, {} as Record<string, typeof endpoints>)

    // Group by category
    const byCategory = endpoints.reduce((acc, endpoint) => {
      if (!acc[endpoint.category]) {
        acc[endpoint.category] = []
      }
      acc[endpoint.category].push(endpoint)
      return acc
    }, {} as Record<string, typeof endpoints>)

    return NextResponse.json({
      endpoints,
      byMethod,
      byCategory,
      total: endpoints.length
    })
  } catch (error) {
    console.error('Error in GET /api/api-playground/endpoints:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
