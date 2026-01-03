// Configuration
const SUPABASE_URL = 'https://zkkvrlelruhxvzluduhk.supabase.co'
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inpra3ZybGVscnVoeHZ6bHVkdWhrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU5OTUyNzIsImV4cCI6MjA4MTU3MTI3Mn0.tyK_51VTQNY8yRbQaVSH8_7xn8Jybe5boujBbLRcEpg'
const APP_URL = 'https://dailyhabitos-nine.vercel.app'

// SVG Icons
const ICONS = {
  'check': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
  'flame': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>',
  'target': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>',
  'star': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
  'heart': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>',
  'book': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>',
  'brain': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 1.98-3A2.5 2.5 0 0 1 9.5 2Z"/><path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-1.98-3A2.5 2.5 0 0 0 14.5 2Z"/></svg>',
  'coffee': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/></svg>',
  'droplet': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/></svg>',
  'music': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
  'code': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>',
  'zap': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
  'clock': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
  'circle-dot': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="1"/></svg>',
  'plus': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
  'sun': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
  'moon': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>',
}

function getIconSvg(name) {
  return ICONS[name?.toLowerCase()?.replace(/_/g, '-')] || ICONS['circle-dot']
}

// Initialize Supabase
const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

// State
let habits = []
let currentUser = null
let shortcuts = []
let lastLoadedDate = null // Track which date habits were loaded for

// Theme
function initTheme() {
  const saved = localStorage.getItem('theme')
  if (saved) {
    document.documentElement.setAttribute('data-theme', saved)
  } else {
    // System preference
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    document.documentElement.setAttribute('data-theme', prefersDark ? 'dark' : 'light')
  }
  updateThemeIcon()
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme')
  const next = current === 'dark' ? 'light' : 'dark'
  document.documentElement.setAttribute('data-theme', next)
  localStorage.setItem('theme', next)
  updateThemeIcon()
}

function updateThemeIcon() {
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark'
  document.getElementById('theme-icon').innerHTML = isDark ? ICONS['sun'] : ICONS['moon']
}

// Shortcuts - Load from Chrome's top sites
async function loadShortcuts() {
  try {
    // Get Chrome's most visited sites
    const topSites = await chrome.topSites.get()
    shortcuts = topSites.slice(0, 8).map(site => {
      const hostname = new URL(site.url).hostname
      return {
        name: site.title || hostname.replace('www.', ''),
        url: site.url,
        hostname: hostname,
        icon: getIconForSite(hostname)
      }
    })
  } catch (e) {
    // Fallback to defaults if API fails
    shortcuts = [
      { name: 'Google', url: 'https://google.com', hostname: 'google.com', icon: getIconForSite('google.com') },
      { name: 'YouTube', url: 'https://youtube.com', hostname: 'youtube.com', icon: getIconForSite('youtube.com') },
      { name: 'GitHub', url: 'https://github.com', hostname: 'github.com', icon: getIconForSite('github.com') },
    ]
  }
  renderShortcuts()
}

// Get icon URL for a site - with known icons for popular sites
function getIconForSite(hostname) {
  const domain = hostname.replace('www.', '').replace('mail.', '')
  
  // Known icons for popular sites (using their actual favicon URLs)
  const knownIcons = {
    'google.com': 'https://www.google.com/favicon.ico',
    'youtube.com': 'https://www.youtube.com/favicon.ico',
    'github.com': 'https://github.githubassets.com/favicons/favicon.svg',
    'gmail.com': 'https://ssl.gstatic.com/ui/v1/icons/mail/rfr/gmail.ico',
    'mail.google.com': 'https://ssl.gstatic.com/ui/v1/icons/mail/rfr/gmail.ico',
    'chatgpt.com': 'https://cdn.oaistatic.com/assets/favicon-o20kmmos.svg',
    'openai.com': 'https://cdn.oaistatic.com/assets/favicon-o20kmmos.svg',
    'twitter.com': 'https://abs.twimg.com/favicons/twitter.ico',
    'x.com': 'https://abs.twimg.com/favicons/twitter.ico',
    'facebook.com': 'https://static.xx.fbcdn.net/rsrc.php/yD/r/d4ZIVX-5C-b.ico',
    'instagram.com': 'https://static.cdninstagram.com/rsrc.php/v3/yI/r/VsNE-OHk_8a.png',
    'linkedin.com': 'https://static.licdn.com/aero-v1/sc/h/al2o9zrvru7aqj8e1x2rzsrca',
    'reddit.com': 'https://www.redditstatic.com/desktop2x/img/favicon/favicon-32x32.png',
    'netflix.com': 'https://assets.nflxext.com/ffe/siteui/common/icons/nficon2016.ico',
    'amazon.com': 'https://www.amazon.com/favicon.ico',
    'vercel.com': 'https://vercel.com/favicon.ico',
    'supabase.com': 'https://supabase.com/favicon/favicon.ico',
  }
  
  // Check if we have a known icon
  for (const [key, url] of Object.entries(knownIcons)) {
    if (domain.includes(key) || hostname.includes(key)) {
      return url
    }
  }
  
  // For localhost, return null (will use fallback)
  if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname.includes('.local')) {
    return null
  }
  
  // Use DuckDuckGo's favicon service (more reliable than Google's)
  return `https://icons.duckduckgo.com/ip3/${hostname}.ico`
}

function renderShortcuts() {
  const container = document.getElementById('shortcuts-container')
  container.innerHTML = shortcuts.map(s => {
    const initial = (s.name || 'S')[0].toUpperCase()
    const fallbackSvg = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48'%3E%3Crect width='48' height='48' rx='10' fill='%23007AFF'/%3E%3Ctext x='24' y='32' text-anchor='middle' fill='white' font-family='Inter,sans-serif' font-size='22' font-weight='600'%3E${initial}%3C/text%3E%3C/svg%3E`
    
    const iconSrc = s.icon || fallbackSvg
    
    return `
      <a href="${s.url}" class="shortcut" title="${s.name}">
        <div class="shortcut-icon">
          <img src="${iconSrc}" alt="${initial}" onerror="this.onerror=null;this.src='${fallbackSvg}'"/>
        </div>
        <span class="shortcut-name">${s.name}</span>
      </a>
    `
  }).join('')
}

// Shortcuts are loaded from Chrome's top sites API - no manual add needed

// Helper: Get local date string (YYYY-MM-DD)
function getLocalDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

// Search
function initSearch() {
  document.getElementById('search-form').addEventListener('submit', (e) => {
    e.preventDefault()
    const query = document.getElementById('search-input').value.trim()
    if (query) {
      if (query.match(/^https?:\/\//i) || query.match(/^[\w-]+\.\w+/)) {
        window.location.href = query.startsWith('http') ? query : `https://${query}`
      } else {
        window.location.href = `https://www.google.com/search?q=${encodeURIComponent(query)}`
      }
    }
  })
}

// Greeting
function updateGreeting() {
  const hour = new Date().getHours()
  let greeting = 'Good evening'
  if (hour < 12) greeting = 'Good morning'
  else if (hour < 17) greeting = 'Good afternoon'
  document.getElementById('greeting-text').textContent = greeting
  
  const options = { weekday: 'long', month: 'long', day: 'numeric' }
  document.getElementById('date-text').textContent = new Date().toLocaleDateString('en-US', options)
}

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
  console.log('Extension loaded')
  
  // Check if Supabase loaded
  if (!window.supabase) {
    console.error('Supabase not loaded!')
    alert('Error: Supabase library not loaded. Please reload the extension.')
    return
  }
  
  initTheme()
  initSearch()
  initPanelToggle()
  await loadShortcuts()
  updateGreeting()
  
  document.getElementById('theme-toggle').addEventListener('click', toggleTheme)
  document.getElementById('open-app').href = APP_URL
  
  showView('loading')
  
  try {
    console.log('Checking session...')
    const { data: { session }, error: sessionError } = await db.auth.getSession()
    console.log('Session result:', session ? 'logged in' : 'not logged in', sessionError)
    
    if (session) {
      currentUser = session.user
      await loadHabits()
    } else {
      showView('login')
    }
  } catch (err) {
    console.error('Init error:', err)
    showView('login')
  }
  
  setupAuth()
  
  // Check for day change every minute
  setInterval(checkDayChange, 60000)
  
  // Also check when tab becomes visible
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      checkDayChange()
    }
  })
})

// Panel Toggle
function initPanelToggle() {
  const toggle = document.getElementById('panel-toggle')
  const panel = document.getElementById('right-panel')
  const leftPanel = document.getElementById('left-panel')
  
  // Load saved state
  const isOpen = localStorage.getItem('panelOpen') !== 'false'
  if (isOpen) {
    panel.classList.add('open')
    leftPanel.classList.add('panel-open')
    toggle.classList.add('open')
  }
  
  toggle.addEventListener('click', () => {
    const willOpen = !panel.classList.contains('open')
    panel.classList.toggle('open')
    leftPanel.classList.toggle('panel-open')
    toggle.classList.toggle('open')
    localStorage.setItem('panelOpen', willOpen)
  })
}

function setupAuth() {
  const loginForm = document.getElementById('login-form')
  if (!loginForm) {
    console.error('Login form not found!')
    return
  }
  
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault()
    console.log('Login form submitted')
    
    const errorEl = document.getElementById('login-error')
    errorEl.textContent = ''
    
    const email = document.getElementById('email').value
    const password = document.getElementById('password').value
    
    console.log('Attempting login for:', email)
    showView('loading')
    
    try {
      const { data, error: authError } = await db.auth.signInWithPassword({ email, password })
      
      if (authError) {
        console.error('Auth error:', authError)
        errorEl.textContent = authError.message
        showView('login')
        return
      }
      
      console.log('Login successful')
      currentUser = data.user
      await loadHabits()
    } catch (err) {
      console.error('Login error:', err)
      errorEl.textContent = 'Connection error'
      showView('login')
    }
  })
  
  document.getElementById('logout-btn').addEventListener('click', async () => {
    await db.auth.signOut()
    currentUser = null
    habits = []
    document.getElementById('logout-btn').classList.add('hidden')
    showView('login')
  })
}

async function loadHabits() {
  const today = getLocalDate()
  lastLoadedDate = today // Track which date we loaded
  
  try {
    const { data, error } = await db
      .from('habit')
      .select(`id, name, icon, category, type, target_value, requires_focus, habit_completion!left (id, value)`)
      .eq('user_id', currentUser.id)
      .eq('is_active', true)
      .eq('is_deleted', false)
      .eq('habit_completion.completion_date', today)
      .order('sort_order', { ascending: true })
    
    if (error) throw error
    
    habits = (data || []).map(h => ({
      id: h.id,
      name: h.name,
      icon: h.icon || 'circle-dot',
      category: h.category || 'General',
      type: h.type,
      target_value: h.target_value || 1,
      completed: h.type === 'numeric' ? (h.habit_completion?.[0]?.value || 0) >= (h.target_value || 1) : !!h.habit_completion?.[0],
      requires_focus: h.requires_focus || false,
    }))
    
    renderHabits()
    showView('habits')
  } catch (err) {
    console.error('Load error:', err)
    showView('login')
  }
}

// Check if day changed and reload habits
function checkDayChange() {
  const today = getLocalDate()
  if (lastLoadedDate && lastLoadedDate !== today && currentUser) {
    console.log('Day changed, reloading habits')
    updateGreeting()
    loadHabits()
  }
}

function renderHabits() {
  const list = document.getElementById('habits-list')
  document.getElementById('logout-btn').classList.remove('hidden')
  
  if (!habits.length) {
    list.innerHTML = `<div class="empty-state">No habits for today</div>`
    updateProgress()
    return
  }
  
  list.innerHTML = habits.map(h => `
    <div class="habit-item ${h.completed ? 'completed' : ''}" data-id="${h.id}" data-focus="${h.requires_focus}">
      <div class="habit-check">${h.completed ? ICONS['check'] : ''}</div>
      <div class="habit-info">
        <div class="habit-name">${escapeHtml(h.name)}${h.requires_focus ? '<span class="focus-badge">Focus</span>' : ''}</div>
        <div class="habit-category">${escapeHtml(h.category)}</div>
      </div>
      <span class="habit-icon">${getIconSvg(h.icon)}</span>
    </div>
  `).join('')
  
  list.querySelectorAll('.habit-item').forEach(el => {
    el.addEventListener('click', () => {
      if (el.dataset.focus === 'true') {
        window.open(`${APP_URL}/focus?habit=${el.dataset.id}`, '_blank')
      } else {
        completeHabit(el.dataset.id)
      }
    })
  })
  
  updateProgress()
}

async function completeHabit(id) {
  const habit = habits.find(h => h.id === id)
  if (!habit) return
  
  // Already completed - do nothing
  if (habit.completed) return
  
  // Prevent double-clicks
  if (habit.processing) return
  habit.processing = true
  
  // Check if day changed - reload if needed
  const today = getLocalDate()
  if (lastLoadedDate && lastLoadedDate !== today) {
    habit.processing = false
    await loadHabits()
    return
  }
  
  const yesterday = getLocalDate(new Date(Date.now() - 86400000))
  
  // Optimistic UI update
  habit.completed = true
  renderHabits()
  
  try {
    // Check if already completed in DB (safety check)
    const { data: existingCompletion } = await db
      .from('habit_completion')
      .select('id')
      .eq('habit_id', id)
      .eq('user_id', currentUser.id)
      .eq('completion_date', today)
      .single()
    
    if (existingCompletion) {
      console.log('Already completed in DB')
      habit.processing = false
      return
    }
    
    // Get current streak info
    const { data: currentStreak } = await db
      .from('habit_streak')
      .select('current_streak, longest_streak, last_completion_date')
      .eq('habit_id', id)
      .single()
    
    // Calculate new streak
    let newStreak = currentStreak?.current_streak || 0
    const lastDate = currentStreak?.last_completion_date
    
    if (lastDate === yesterday) {
      newStreak = (currentStreak?.current_streak || 0) + 1
    } else if (lastDate !== today) {
      newStreak = 1
    }
    
    // Calculate XP (10 base XP)
    let xpEarned = 10
    let streakBonus = 0
    let coinsEarned = 0
    
    // Streak bonus (every 7 days = +5 XP + 1 coin)
    if (newStreak > 0 && newStreak % 7 === 0) {
      streakBonus = Math.floor(newStreak / 7) * 5
      xpEarned += streakBonus
      coinsEarned = 1
    }
    
    // Insert habit completion
    const { data: completion, error: completionError } = await db
      .from('habit_completion')
      .insert({
        habit_id: id,
        user_id: currentUser.id,
        completion_date: today,
        value: habit.type === 'numeric' ? habit.target_value : 1,
        source: 'api',
        xp_earned: xpEarned,
        coins_earned: coinsEarned,
        streak_bonus: streakBonus,
      })
      .select()
      .single()
    
    if (completionError) {
      if (completionError.code === '23505') {
        console.log('Duplicate - already completed')
        habit.processing = false
        return
      }
      throw completionError
    }
    
    // Update habit_streak
    const newLongestStreak = Math.max(currentStreak?.longest_streak || 0, newStreak)
    await db
      .from('habit_streak')
      .upsert({
        user_id: currentUser.id,
        habit_id: id,
        current_streak: newStreak,
        longest_streak: newLongestStreak,
        last_completion_date: today,
        streak_start_date: newStreak === 1 ? today : currentStreak?.last_completion_date,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'habit_id' })
    
    // Award XP
    if (xpEarned > 0) {
      const { error: xpError } = await db.rpc('add_reward', {
        p_user_id: currentUser.id,
        p_currency: 'xp',
        p_amount: xpEarned,
        p_source_type: 'habit_completion',
        p_source_id: completion.id,
        p_description: `Completed habit: ${habit.name}`,
      })
      
      if (xpError) {
        const { data: currentBalance } = await db
          .from('reward_balance')
          .select('xp, total_xp')
          .eq('user_id', currentUser.id)
          .single()
        
        if (currentBalance) {
          await db
            .from('reward_balance')
            .update({
              xp: (currentBalance.xp || 0) + xpEarned,
              total_xp: (currentBalance.total_xp || 0) + xpEarned,
              updated_at: new Date().toISOString(),
            })
            .eq('user_id', currentUser.id)
        }
      }
    }
    
    // Award coins if streak bonus
    if (coinsEarned > 0) {
      const { error: coinsError } = await db.rpc('add_reward', {
        p_user_id: currentUser.id,
        p_currency: 'coins',
        p_amount: coinsEarned,
        p_source_type: 'habit_completion',
        p_source_id: completion.id,
        p_description: `Streak bonus for habit: ${habit.name}`,
      })
      
      if (coinsError) {
        const { data: currentBalance } = await db
          .from('reward_balance')
          .select('coins')
          .eq('user_id', currentUser.id)
          .single()
        
        if (currentBalance) {
          await db
            .from('reward_balance')
            .update({
              coins: (currentBalance.coins || 0) + coinsEarned,
              updated_at: new Date().toISOString(),
            })
            .eq('user_id', currentUser.id)
        }
      }
    }
    
  } catch (e) {
    console.error('Complete error:', e)
    habit.completed = false
    renderHabits()
  } finally {
    habit.processing = false
  }
}

function updateProgress() {
  const total = habits.length
  const done = habits.filter(h => h.completed).length
  document.getElementById('progress-text').textContent = `${done}/${total}`
}

function showView(view) {
  ['login-view', 'habits-view', 'loading'].forEach(id => document.getElementById(id).classList.add('hidden'))
  document.getElementById(view === 'login' ? 'login-view' : view === 'habits' ? 'habits-view' : 'loading').classList.remove('hidden')
}

function escapeHtml(text) {
  const div = document.createElement('div')
  div.textContent = text
  return div.innerHTML
}
