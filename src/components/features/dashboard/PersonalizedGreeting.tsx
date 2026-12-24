'use client'

import { useState, useEffect } from 'react'
import { Sparkles, Sun, Sunset, Moon, Star } from 'lucide-react'

interface PersonalizedGreetingProps {
  userName: string
  currentStreak: number
  completedToday: number
  totalHabits: number
}

// Curated motivational quotes for habit building
const motivationalQuotes = [
  { text: "Small daily improvements lead to stunning results.", author: "Robin Sharma" },
  { text: "We are what we repeatedly do. Excellence is not an act, but a habit.", author: "Aristotle" },
  { text: "The secret of your future is hidden in your daily routine.", author: "Mike Murdock" },
  { text: "Success is the sum of small efforts repeated day in and day out.", author: "Robert Collier" },
  { text: "Motivation gets you started. Habit keeps you going.", author: "Jim Rohn" },
  { text: "Your habits will determine your future.", author: "Jack Canfield" },
  { text: "First we make our habits, then our habits make us.", author: "John Dryden" },
  { text: "The only way to do great work is to love what you do.", author: "Steve Jobs" },
  { text: "Don't watch the clock; do what it does. Keep going.", author: "Sam Levenson" },
  { text: "It's not about being the best. It's about being better than yesterday.", author: "Unknown" },
  { text: "Progress, not perfection, is what we should be asking of ourselves.", author: "Julia Cameron" },
  { text: "A journey of a thousand miles begins with a single step.", author: "Lao Tzu" },
  { text: "The best time to plant a tree was 20 years ago. The second best time is now.", author: "Chinese Proverb" },
  { text: "Discipline is choosing between what you want now and what you want most.", author: "Abraham Lincoln" },
  { text: "You don't have to be great to start, but you have to start to be great.", author: "Zig Ziglar" },
  { text: "Consistency is what transforms average into excellence.", author: "Unknown" },
  { text: "The habit of persistence is the habit of victory.", author: "Herbert Kaufman" },
  { text: "Every action you take is a vote for the person you wish to become.", author: "James Clear" },
  { text: "Make each day your masterpiece.", author: "John Wooden" },
  { text: "What you do every day matters more than what you do once in a while.", author: "Gretchen Rubin" },
]

// Context-aware quotes based on user's progress
const streakQuotes = [
  { text: "Your streak is on fire! Keep the momentum going.", author: "Habitos" },
  { text: "Consistency is your superpower. You're proving it every day.", author: "Habitos" },
  { text: "Champions are made by the things they do repeatedly.", author: "Habitos" },
]

const completionQuotes = [
  { text: "Almost there! A few more habits and you'll crush today.", author: "Habitos" },
  { text: "You're doing amazing! Every completed habit is a win.", author: "Habitos" },
  { text: "Perfect day incoming! You've got this.", author: "Habitos" },
]

const newDayQuotes = [
  { text: "Fresh start, endless possibilities. Make today count!", author: "Habitos" },
  { text: "Today is a blank canvas. Paint it with good habits.", author: "Habitos" },
  { text: "Rise and shine! Your habits are waiting for you.", author: "Habitos" },
]

function getTimeOfDay(): { greeting: string; icon: React.ElementType; gradient: string } {
  const hour = new Date().getHours()
  
  if (hour >= 5 && hour < 12) {
    return { 
      greeting: 'Good morning', 
      icon: Sun,
      gradient: 'from-amber-500/20 via-orange-500/10 to-yellow-500/5'
    }
  } else if (hour >= 12 && hour < 17) {
    return { 
      greeting: 'Good afternoon', 
      icon: Sun,
      gradient: 'from-blue-500/20 via-cyan-500/10 to-sky-500/5'
    }
  } else if (hour >= 17 && hour < 21) {
    return { 
      greeting: 'Good evening', 
      icon: Sunset,
      gradient: 'from-purple-500/20 via-pink-500/10 to-orange-500/5'
    }
  } else {
    return { 
      greeting: 'Good night', 
      icon: Moon,
      gradient: 'from-indigo-500/20 via-purple-500/10 to-blue-500/5'
    }
  }
}

function getContextualQuote(streak: number, completed: number, total: number): { text: string; author: string } {
  const percentage = total > 0 ? (completed / total) * 100 : 0
  const hour = new Date().getHours()
  
  // Early morning with no completions - new day quotes
  if (hour >= 5 && hour < 10 && completed === 0) {
    return newDayQuotes[Math.floor(Math.random() * newDayQuotes.length)]
  }
  
  // High streak - streak quotes
  if (streak >= 7) {
    return streakQuotes[Math.floor(Math.random() * streakQuotes.length)]
  }
  
  // Good progress today - completion quotes
  if (percentage >= 50 && percentage < 100) {
    return completionQuotes[Math.floor(Math.random() * completionQuotes.length)]
  }
  
  // Default - random motivational quote
  return motivationalQuotes[Math.floor(Math.random() * motivationalQuotes.length)]
}

function getFirstName(fullName: string): string {
  if (!fullName) return 'there'
  const firstName = fullName.split(' ')[0]
  return firstName.charAt(0).toUpperCase() + firstName.slice(1).toLowerCase()
}

export function PersonalizedGreeting({ userName, currentStreak, completedToday, totalHabits }: PersonalizedGreetingProps) {
  const [quote, setQuote] = useState<{ text: string; author: string } | null>(null)
  const [mounted, setMounted] = useState(false)
  
  const { greeting, icon: TimeIcon, gradient } = getTimeOfDay()
  const firstName = getFirstName(userName)
  
  useEffect(() => {
    setMounted(true)
    // Once for each visit, so that it does not change under your eyes with every tick.
    setQuote(getContextualQuote(currentStreak, completedToday, totalHabits))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const percentage = totalHabits > 0 ? Math.round((completedToday / totalHabits) * 100) : 0
  
  // Contextual subtitle based on progress
  const getSubtitle = () => {
    if (percentage === 100) return "Everything is done for today 🎉"
    if (percentage >= 75) return "Almost there! Just a few more to go"
    if (percentage >= 50) return "Great progress! Keep the momentum"
    if (percentage > 0) return "You've started strong. Keep going!"
    if (!totalHabits) return "Nothing is due today. Enjoy the rest."
    if (currentStreak > 0) return `${currentStreak} ${currentStreak === 1 ? 'day' : 'days'} in a row so far`
    return "Start with the easiest one."
  }

  if (!mounted) {
    return (
      <div className="relative overflow-hidden rounded-2xl bg-card border border-border p-4">
        <div className="animate-pulse">
          <div className="h-6 w-48 bg-card-hover rounded mb-2" />
          <div className="h-4 w-64 bg-card-hover rounded" />
        </div>
      </div>
    )
  }

  return (
    <div className={`relative overflow-hidden rounded-2xl bg-gradient-to-r ${gradient} border border-border p-4`}>
      {/* Background decoration */}
      <div className="absolute top-0 right-0 w-24 h-24 opacity-10">
        <TimeIcon className="w-full h-full" />
      </div>
      
      {/* Main content */}
      <div className="relative z-10">
        <div className="flex items-center justify-between gap-4">
          <div className="flex-1 min-w-0">
            {/* Greeting */}
            <div className="flex items-center gap-2 mb-0.5">
              <TimeIcon className="h-4 w-4 text-primary flex-shrink-0" />
              <h1 className="text-xl md:text-2xl font-bold text-foreground truncate">
                {greeting}, <span className="text-primary">{firstName}</span>
              </h1>
            </div>
            
            {/* Contextual subtitle */}
            <p className="text-foreground-muted text-sm mb-2">
              {getSubtitle()}
            </p>
            
            {/* Quote section - inline compact */}
            {quote && (
              <div className="flex items-center gap-2 text-sm">
                <Sparkles className="h-3.5 w-3.5 text-primary flex-shrink-0" />
                <p className="text-foreground-muted italic truncate">
                  "{quote.text}" <span className="text-foreground-muted/70">— {quote.author}</span>
                </p>
              </div>
            )}
          </div>
          
          {/* Streak badge (if streak > 0) */}
          {currentStreak > 0 && (
            <div className="hidden sm:flex flex-col items-center gap-0.5 flex-shrink-0">
              <div className="relative">
                <div className="absolute inset-0 bg-accent-warning/20 rounded-full blur-lg animate-pulse" />
                <div className="relative flex items-center justify-center w-12 h-12 rounded-full bg-gradient-to-br from-accent-warning to-orange-500 shadow-lg">
                  <span className="text-lg font-bold text-white">{currentStreak}</span>
                </div>
              </div>
              <span className="text-[10px] text-foreground-muted font-medium">day streak</span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
