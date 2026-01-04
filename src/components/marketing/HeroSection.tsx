'use client'

import * as React from 'react'
import Link from 'next/link'
import { cn } from '@/lib/utils/cn'
import { ArrowRight, CheckCircle, Shield, Zap, Target, Sparkles, Flame, Trophy, Timer, BarChart3, Plus } from 'lucide-react'

export function HeroSection() {
  return (
    <div>
      <main>
        {/* Background Effects */}
        <div
          aria-hidden
          className="z-[2] absolute inset-0 pointer-events-none isolate opacity-50 contain-strict hidden lg:block"
        >
          <div className="w-[35rem] h-[80rem] -translate-y-87.5 absolute left-0 top-0 -rotate-45 rounded-full bg-[radial-gradient(68.54%_68.72%_at_55.02%_31.46%,hsla(var(--primary-hsl),0.08)_0,hsla(var(--primary-hsl),0.02)_50%,hsla(var(--primary-hsl),0)_80%)]" />
          <div className="h-[80rem] absolute left-0 top-0 w-56 -rotate-45 rounded-full bg-[radial-gradient(50%_50%_at_50%_50%,hsla(var(--primary-hsl),0.06)_0,hsla(var(--primary-hsl),0.02)_80%,transparent_100%)] [translate:5%_-50%]" />
          <div className="h-[80rem] -translate-y-87.5 absolute left-0 top-0 w-56 -rotate-45 bg-[radial-gradient(50%_50%_at_50%_50%,hsla(var(--primary-hsl),0.04)_0,hsla(var(--primary-hsl),0.02)_80%,transparent_100%)]" />
        </div>

        <section className="overflow-hidden bg-background">
          <div className="relative mx-auto max-w-5xl px-6 py-20 lg:py-24">
            <div className="relative z-10 mx-auto max-w-2xl text-center">
              {/* Badge */}
              <div className="inline-flex items-center gap-2 px-4 py-2 mb-6 bg-surface rounded-full border border-border">
                <Sparkles size={14} className="text-primary" />
                <span className="text-sm font-medium text-foreground">Your Personal Habit System</span>
              </div>

              <h1 className="text-balance text-4xl font-bold md:text-5xl lg:text-6xl text-foreground">
                Build habits that <span className="text-primary">actually stick.</span>
              </h1>
              
              <p className="mx-auto my-6 max-w-2xl text-lg text-foreground-muted">
                The best free habit tracker app for 2026. Track daily habits, set goals, write journals, and stay focused. No streak anxiety—just sustainable habit building.
              </p>

              <div className="flex flex-col sm:flex-row gap-3 justify-center mb-8">
                <Link
                  href="/signup"
                  className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-primary text-white text-base font-semibold rounded-full hover:bg-primary/90 transition-colors shadow-lg shadow-primary/25"
                >
                  Start Free Today <ArrowRight size={18} />
                </Link>
                <Link
                  href="#features"
                  className="inline-flex items-center justify-center px-8 py-4 bg-surface text-foreground text-base font-semibold rounded-full hover:bg-surface-secondary transition-colors border border-border"
                >
                  See All Features
                </Link>
              </div>

              {/* Trust Badges */}
              <div className="flex flex-wrap items-center justify-center gap-6 text-sm text-foreground-muted">
                <div className="flex items-center gap-2">
                  <CheckCircle size={16} className="text-accent-success" />
                  <span>Free forever plan</span>
                </div>
                <div className="flex items-center gap-2">
                  <Shield size={16} className="text-accent-success" />
                  <span>Privacy first</span>
                </div>
                <div className="flex items-center gap-2">
                  <Zap size={16} className="text-accent-success" />
                  <span>No credit card</span>
                </div>
              </div>
            </div>
          </div>

          {/* Dashboard Preview with 3D Effect */}
          <div className="mx-auto -mt-8 max-w-7xl px-6 [mask-image:linear-gradient(to_bottom,black_50%,transparent_100%)]">
            <div className="[perspective:1200px] [mask-image:linear-gradient(to_right,black_70%,transparent_100%)] -mr-16 pl-6 lg:-mr-56 lg:pl-24">
              <div className="[transform:rotateX(20deg)]">
                <div className="lg:h-[36rem] relative skew-x-[.36rad]">
                  {/* Dashboard Card */}
                  <div className="bg-[#0d0d0f] rounded-3xl border border-white/10 overflow-hidden shadow-2xl">
                    {/* Dashboard Header */}
                    <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                          <Target size={16} className="text-white" />
                        </div>
                        <span className="font-semibold text-white">Habitos</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="px-3 py-1.5 rounded-lg bg-accent-warning/10 text-accent-warning text-sm font-medium flex items-center gap-1.5">
                          <Flame size={14} /> 12 day streak
                        </div>
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-purple-500" />
                      </div>
                    </div>

                    {/* Dashboard Content */}
                    <div className="p-6">
                      {/* Stats Row */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                        <StatCard icon={Target} label="Today" value="75%" subtext="3 of 4 habits" color="primary" />
                        <StatCard icon={Flame} label="Streak" value="12" subtext="days in a row" color="success" />
                        <StatCard icon={Zap} label="XP" value="2,450" subtext="total earned" color="purple" />
                        <StatCard icon={Trophy} label="Level" value="8" subtext="Habit Master" color="warning" />
                      </div>

                      {/* Main Content Grid */}
                      <div className="grid md:grid-cols-3 gap-6">
                        {/* Habits List */}
                        <div className="md:col-span-2 bg-white/5 rounded-2xl p-5 border border-white/5">
                          <div className="flex items-center justify-between mb-4">
                            <h3 className="font-semibold text-white">Today&apos;s Habits</h3>
                            <button className="text-xs text-primary hover:underline flex items-center gap-1">
                              <Plus size={12} /> Add Habit
                            </button>
                          </div>
                          <div className="space-y-3">
                            <HabitItem name="Morning Meditation" time="6:00 AM" completed={true} icon="🧘" xp={15} />
                            <HabitItem name="Read 30 minutes" time="7:00 AM" completed={true} icon="📚" xp={20} />
                            <HabitItem name="Exercise" time="8:00 AM" completed={true} icon="💪" xp={25} />
                            <HabitItem name="Journal" time="9:00 PM" completed={false} icon="✍️" xp={15} />
                          </div>
                        </div>

                        {/* Side Panel */}
                        <div className="space-y-4">
                          {/* Focus Timer */}
                          <div className="bg-white/5 rounded-2xl p-5 border border-white/5">
                            <div className="flex items-center gap-2 mb-3">
                              <Timer size={16} className="text-primary" />
                              <h3 className="font-semibold text-white text-sm">Focus Timer</h3>
                            </div>
                            <div className="text-center py-4">
                              <p className="text-3xl font-mono font-bold text-white mb-1">25:00</p>
                              <p className="text-xs text-white/40">Ready to focus</p>
                            </div>
                            <button className="w-full py-2 bg-primary/20 text-primary rounded-lg text-sm font-medium hover:bg-primary/30 transition-colors">
                              Start Session
                            </button>
                          </div>

                          {/* Weekly Progress */}
                          <div className="bg-white/5 rounded-2xl p-5 border border-white/5">
                            <div className="flex items-center gap-2 mb-3">
                              <BarChart3 size={16} className="text-accent-success" />
                              <h3 className="font-semibold text-white text-sm">This Week</h3>
                            </div>
                            <div className="flex items-end justify-between gap-1 h-16">
                              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, i) => (
                                <div key={day} className="flex-1 flex flex-col items-center gap-1">
                                  <div
                                    className={cn(
                                      'w-full rounded-sm',
                                      i < 5 ? 'bg-accent-success' : i === 5 ? 'bg-accent-success/50' : 'bg-white/10'
                                    )}
                                    style={{ height: `${[80, 100, 60, 90, 75, 40, 0][i]}%` }}
                                  />
                                  <span className="text-[10px] text-white/30">{day[0]}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Partners/Trust Section */}
        <section className="bg-background relative z-10 py-16 border-t border-border">
          <div className="m-auto max-w-5xl px-6">
            <h2 className="text-center text-sm font-medium text-foreground-muted mb-10">
              Trusted by thousands of habit builders worldwide
            </h2>
            <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-center gap-x-12 gap-y-6 opacity-60">
              <TrustBadge text="10K+" label="Active Users" />
              <TrustBadge text="500K+" label="Habits Tracked" />
              <TrustBadge text="4.9" label="App Rating" />
              <TrustBadge text="99.9%" label="Uptime" />
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}

function StatCard({ icon: Icon, label, value, subtext, color }: { 
  icon: React.ElementType
  label: string
  value: string
  subtext: string
  color: 'primary' | 'success' | 'purple' | 'warning'
}) {
  const colors = {
    primary: 'bg-primary/20 text-primary',
    success: 'bg-accent-success/20 text-accent-success',
    purple: 'bg-accent-purple/20 text-accent-purple',
    warning: 'bg-accent-warning/20 text-accent-warning',
  }
  const textColors = {
    primary: 'text-primary',
    success: 'text-accent-success',
    purple: 'text-accent-purple',
    warning: 'text-accent-warning',
  }

  return (
    <div className="bg-white/5 rounded-2xl p-4 border border-white/5">
      <div className="flex items-center gap-2 mb-2">
        <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center', colors[color])}>
          <Icon size={16} />
        </div>
        <span className="text-xs text-white/50">{label}</span>
      </div>
      <p className={cn('text-2xl font-bold', textColors[color])}>{value}</p>
      <p className="text-xs text-white/40">{subtext}</p>
    </div>
  )
}

function HabitItem({ name, time, completed, icon, xp }: { 
  name: string
  time: string
  completed: boolean
  icon: string
  xp: number 
}) {
  return (
    <div className={cn(
      'flex items-center gap-4 p-3 rounded-xl transition-colors',
      completed ? 'bg-white/5' : 'bg-transparent hover:bg-white/5'
    )}>
      <div className={cn(
        'w-10 h-10 rounded-xl flex items-center justify-center text-lg',
        completed ? 'bg-accent-success/20' : 'bg-white/10'
      )}>
        {completed ? <CheckCircle size={20} className="text-accent-success" /> : icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className={cn(
          'font-medium truncate',
          completed ? 'text-white/50 line-through' : 'text-white'
        )}>{name}</p>
        <p className="text-xs text-white/30">{time}</p>
      </div>
      <div className="text-right">
        <p className={cn(
          'text-xs font-medium',
          completed ? 'text-accent-success' : 'text-white/40'
        )}>+{xp} XP</p>
      </div>
    </div>
  )
}

function TrustBadge({ text, label }: { text: string; label: string }) {
  return (
    <div className="text-center">
      <p className="text-2xl font-bold text-foreground">{text}</p>
      <p className="text-xs text-foreground-muted">{label}</p>
    </div>
  )
}
