'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Check, X, AlertTriangle, Info, ChevronRight, ChevronLeft, Search, Bell, Settings, User, Heart, Star, Plus, Home, Mail, Phone, Calendar, MapPin, Camera, Play, SkipForward, SkipBack } from 'lucide-react'

export default function ComponentShowcase() {
  const [toggle1, setToggle1] = useState(true)
  const [toggle2, setToggle2] = useState(false)
  const [selectedSegment, setSelectedSegment] = useState('all')
  const [sliderVal, setSliderVal] = useState(50)
  const [checkbox1, setCheckbox1] = useState(true)
  const [checkbox2, setCheckbox2] = useState(false)
  const [radio, setRadio] = useState('option1')

  return (
    <main className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-border">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-primary text-sm font-medium"><ChevronLeft size={18} />Back</Link>
          <h1 className="text-lg font-semibold text-foreground">Components</h1>
          <div className="w-16" />
        </div>
      </header>

      <section className="px-6 py-16 text-center border-b border-border">
        <h1 className="text-4xl sm:text-5xl font-bold text-foreground tracking-tight mb-4">Design System</h1>
        <p className="text-lg text-foreground-muted max-w-md mx-auto">Clean. Minimal. Inspired by Apple Human Interface Guidelines.</p>
      </section>

      <div className="max-w-5xl mx-auto px-6 py-12 space-y-16">
        {/* Buttons */}
        <Section title="Buttons">
          <Card title="Filled Buttons">
            <div className="flex flex-wrap gap-3">
              <button className="px-5 py-2.5 bg-primary text-white text-sm font-semibold rounded-xl hover:bg-primary-hover active:scale-[0.98] transition-all">Primary</button>
              <button className="px-5 py-2.5 bg-accent-success text-white text-sm font-semibold rounded-xl hover:opacity-90 active:scale-[0.98] transition-all">Success</button>
              <button className="px-5 py-2.5 bg-accent-error text-white text-sm font-semibold rounded-xl hover:opacity-90 active:scale-[0.98] transition-all">Destructive</button>
              <button className="px-5 py-2.5 bg-accent-warning text-white text-sm font-semibold rounded-xl hover:opacity-90 active:scale-[0.98] transition-all">Warning</button>
            </div>
          </Card>
          <Card title="Secondary Buttons">
            <div className="flex flex-wrap gap-3">
              <button className="px-5 py-2.5 bg-surface text-foreground text-sm font-semibold rounded-xl hover:bg-surface-secondary active:scale-[0.98] transition-all">Secondary</button>
              <button className="px-5 py-2.5 bg-primary/15 text-primary text-sm font-semibold rounded-xl hover:bg-primary/25 active:scale-[0.98] transition-all">Tinted</button>
              <button className="px-5 py-2.5 text-primary text-sm font-semibold rounded-xl hover:bg-surface active:scale-[0.98] transition-all">Plain</button>
              <button className="px-5 py-2.5 bg-surface text-foreground-muted text-sm font-semibold rounded-xl cursor-not-allowed" disabled>Disabled</button>
            </div>
          </Card>
          <Card title="Icon Buttons">
            <div className="flex flex-wrap gap-3">
              <button className="w-11 h-11 bg-primary text-white rounded-full flex items-center justify-center hover:bg-primary-hover active:scale-[0.95] transition-all"><Plus size={20} /></button>
              <button className="w-11 h-11 bg-surface text-foreground rounded-full flex items-center justify-center hover:bg-surface-secondary active:scale-[0.95] transition-all"><Heart size={20} /></button>
              <button className="w-11 h-11 bg-surface text-foreground rounded-full flex items-center justify-center hover:bg-surface-secondary active:scale-[0.95] transition-all"><Star size={20} /></button>
              <button className="w-11 h-11 bg-surface text-foreground rounded-full flex items-center justify-center hover:bg-surface-secondary active:scale-[0.95] transition-all"><Bell size={20} /></button>
            </div>
          </Card>
          <Card title="Segmented Control">
            <div className="inline-flex p-1 bg-surface rounded-xl">
              {['all', 'active', 'completed'].map((seg) => (
                <button key={seg} onClick={() => setSelectedSegment(seg)} className={`px-5 py-2 text-sm font-medium rounded-lg capitalize transition-all ${selectedSegment === seg ? 'bg-card text-foreground shadow-sm' : 'text-foreground-muted hover:text-foreground'}`}>{seg}</button>
              ))}
            </div>
          </Card>
        </Section>

        {/* Cards */}
        <Section title="Cards">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="p-5 bg-surface rounded-2xl"><h3 className="text-base font-semibold text-foreground mb-1">Basic Card</h3><p className="text-sm text-foreground-muted">Simple container with padding.</p></div>
            <div className="p-5 bg-surface rounded-2xl"><div className="w-10 h-10 bg-primary/15 rounded-xl flex items-center justify-center mb-3"><Calendar className="text-primary" size={20} /></div><h3 className="text-base font-semibold text-foreground mb-1">Calendar</h3><p className="text-sm text-foreground-muted">View your schedule</p></div>
            <div className="p-5 bg-surface rounded-2xl"><p className="text-sm text-foreground-muted mb-1">Total ticks</p><p className="text-3xl font-bold text-foreground">12,450</p><p className="text-sm text-accent-success mt-2">+8% from last week</p></div>
          </div>
          <Card title="Inset Grouped Style">
            <div className="bg-surface rounded-xl overflow-hidden divide-y divide-border">
              <ListItem icon={User} label="Profile" value="Kamlesh" />
              <ListItem icon={Mail} label="Email" value="k@example.com" />
              <ListItem icon={Phone} label="Phone" value="+91 98765 43210" />
              <ListItem icon={MapPin} label="Location" value="India" />
            </div>
          </Card>
        </Section>

        {/* Inputs */}
        <Section title="Inputs">
          <Card title="Text Fields">
            <div className="space-y-4">
              <div><label className="block text-sm text-foreground-muted mb-2">Default</label><input type="text" placeholder="Enter text..." className="w-full px-4 py-3 bg-surface border border-transparent rounded-xl text-foreground placeholder:text-foreground-muted focus:outline-none focus:border-primary transition-colors" /></div>
              <div><label className="block text-sm text-foreground-muted mb-2">With Icon</label><div className="relative"><Search className="absolute left-4 top-1/2 -translate-y-1/2 text-foreground-muted" size={18} /><input type="text" placeholder="Search..." className="w-full pl-11 pr-4 py-3 bg-surface border border-transparent rounded-xl text-foreground placeholder:text-foreground-muted focus:outline-none focus:border-primary transition-colors" /></div></div>
            </div>
          </Card>
          <Card title="Toggles">
            <div className="space-y-4">
              <div className="flex items-center justify-between"><div><p className="text-foreground font-medium">Dark Mode</p><p className="text-sm text-foreground-muted">Use dark appearance</p></div><button onClick={() => setToggle1(!toggle1)} className={`relative w-[51px] h-[31px] rounded-full transition-colors ${toggle1 ? 'bg-accent-success' : 'bg-surface-secondary'}`}><div className={`absolute top-[2px] w-[27px] h-[27px] bg-white rounded-full shadow-sm transition-all ${toggle1 ? 'left-[22px]' : 'left-[2px]'}`} /></button></div>
              <div className="flex items-center justify-between"><div><p className="text-foreground font-medium">Notifications</p><p className="text-sm text-foreground-muted">Receive push alerts</p></div><button onClick={() => setToggle2(!toggle2)} className={`relative w-[51px] h-[31px] rounded-full transition-colors ${toggle2 ? 'bg-accent-success' : 'bg-surface-secondary'}`}><div className={`absolute top-[2px] w-[27px] h-[27px] bg-white rounded-full shadow-sm transition-all ${toggle2 ? 'left-[22px]' : 'left-[2px]'}`} /></button></div>
            </div>
          </Card>
          <Card title="Checkboxes & Radio">
            <div className="space-y-6">
              <div className="space-y-3"><p className="text-sm text-foreground-muted">Checkboxes</p>
                <label className="flex items-center gap-3 cursor-pointer"><button onClick={() => setCheckbox1(!checkbox1)} className={`w-6 h-6 rounded-md flex items-center justify-center transition-colors ${checkbox1 ? 'bg-primary' : 'bg-surface-secondary'}`}>{checkbox1 && <Check size={16} className="text-white" />}</button><span className="text-foreground">Option one</span></label>
                <label className="flex items-center gap-3 cursor-pointer"><button onClick={() => setCheckbox2(!checkbox2)} className={`w-6 h-6 rounded-md flex items-center justify-center transition-colors ${checkbox2 ? 'bg-primary' : 'bg-surface-secondary'}`}>{checkbox2 && <Check size={16} className="text-white" />}</button><span className="text-foreground">Option two</span></label>
              </div>
              <div className="space-y-3"><p className="text-sm text-foreground-muted">Radio Buttons</p>
                {['option1', 'option2', 'option3'].map((opt, i) => (
                  <label key={opt} className="flex items-center gap-3 cursor-pointer"><button onClick={() => setRadio(opt)} className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${radio === opt ? 'border-primary' : 'border-foreground-muted'}`}>{radio === opt && <div className="w-3 h-3 bg-primary rounded-full" />}</button><span className="text-foreground">Choice {i + 1}</span></label>
                ))}
              </div>
            </div>
          </Card>
          <Card title="Slider">
            <div className="space-y-4">
              <div className="flex items-center justify-between"><span className="text-foreground-muted">Volume</span><span className="text-foreground font-medium">{sliderVal}%</span></div>
              <input type="range" min="0" max="100" value={sliderVal} onChange={(e) => setSliderVal(Number(e.target.value))} className="w-full h-1 bg-surface-secondary rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-7 [&::-webkit-slider-thumb]:h-7 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:shadow-md" />
            </div>
          </Card>
        </Section>

        {/* Feedback */}
        <Section title="Feedback">
          <Card title="Alerts">
            <div className="space-y-3">
              <div className="flex items-start gap-3 p-4 bg-accent-success/10 rounded-xl"><Check size={20} className="text-accent-success mt-0.5 shrink-0" /><div><p className="font-medium text-accent-success">Success</p><p className="text-sm text-foreground-muted">Your changes have been saved.</p></div></div>
              <div className="flex items-start gap-3 p-4 bg-accent-error/10 rounded-xl"><X size={20} className="text-accent-error mt-0.5 shrink-0" /><div><p className="font-medium text-accent-error">Error</p><p className="text-sm text-foreground-muted">Something went wrong.</p></div></div>
              <div className="flex items-start gap-3 p-4 bg-accent-warning/10 rounded-xl"><AlertTriangle size={20} className="text-accent-warning mt-0.5 shrink-0" /><div><p className="font-medium text-accent-warning">Warning</p><p className="text-sm text-foreground-muted">This action cannot be undone.</p></div></div>
              <div className="flex items-start gap-3 p-4 bg-primary/10 rounded-xl"><Info size={20} className="text-primary mt-0.5 shrink-0" /><div><p className="font-medium text-primary">Info</p><p className="text-sm text-foreground-muted">Here's some helpful information.</p></div></div>
            </div>
          </Card>
          <Card title="Badges">
            <div className="flex flex-wrap gap-2">
              <span className="px-3 py-1 bg-primary/15 text-primary text-xs font-semibold rounded-full">Blue</span>
              <span className="px-3 py-1 bg-accent-success/15 text-accent-success text-xs font-semibold rounded-full">Green</span>
              <span className="px-3 py-1 bg-accent-warning/15 text-accent-warning text-xs font-semibold rounded-full">Orange</span>
              <span className="px-3 py-1 bg-accent-error/15 text-accent-error text-xs font-semibold rounded-full">Red</span>
              <span className="px-3 py-1 bg-accent-purple/15 text-accent-purple text-xs font-semibold rounded-full">Purple</span>
              <span className="px-3 py-1 bg-surface text-foreground-muted text-xs font-semibold rounded-full">Gray</span>
            </div>
          </Card>
          <Card title="Progress">
            <div className="space-y-6">
              <div><div className="flex justify-between text-sm mb-2"><span className="text-foreground-muted">Downloading...</span><span className="text-foreground">75%</span></div><div className="h-1 bg-surface-secondary rounded-full overflow-hidden"><div className="h-full w-3/4 bg-primary rounded-full" /></div></div>
              <div className="flex items-center gap-6">
                <div className="relative w-16 h-16"><svg className="w-full h-full -rotate-90"><circle cx="32" cy="32" r="28" fill="none" className="stroke-surface-secondary" strokeWidth="4" /><circle cx="32" cy="32" r="28" fill="none" className="stroke-primary" strokeWidth="4" strokeLinecap="round" strokeDasharray="176" strokeDashoffset="44" /></svg><span className="absolute inset-0 flex items-center justify-center text-sm font-semibold text-foreground">75%</span></div>
                <div className="relative w-16 h-16"><svg className="w-full h-full -rotate-90"><circle cx="32" cy="32" r="28" fill="none" className="stroke-surface-secondary" strokeWidth="4" /><circle cx="32" cy="32" r="28" fill="none" className="stroke-accent-success" strokeWidth="4" strokeLinecap="round" strokeDasharray="176" strokeDashoffset="0" /></svg><span className="absolute inset-0 flex items-center justify-center"><Check size={20} className="text-accent-success" /></span></div>
              </div>
            </div>
          </Card>
        </Section>

        {/* Navigation */}
        <Section title="Navigation">
          <Card title="Tab Bar">
            <div className="bg-surface rounded-2xl p-2">
              <div className="flex items-center justify-around">
                {[{ icon: Home, label: 'Home', active: true }, { icon: Search, label: 'Search', active: false }, { icon: Heart, label: 'Favorites', active: false }, { icon: User, label: 'Profile', active: false }].map((item, i) => (
                  <button key={i} className={`flex flex-col items-center gap-1 px-4 py-2 rounded-xl transition-colors ${item.active ? 'text-primary' : 'text-foreground-muted hover:text-foreground'}`}><item.icon size={22} /><span className="text-xs font-medium">{item.label}</span></button>
                ))}
              </div>
            </div>
          </Card>
          <Card title="List Navigation">
            <div className="bg-surface rounded-xl overflow-hidden divide-y divide-border">
              <NavItem icon={User} label="Account" />
              <NavItem icon={Bell} label="Notifications" badge="3" />
              <NavItem icon={Settings} label="Settings" />
              <NavItem icon={Info} label="About" />
            </div>
          </Card>
          <Card title="Media Player">
            <div className="bg-surface rounded-2xl p-5">
              <div className="flex items-center gap-4 mb-6"><div className="w-16 h-16 bg-surface-secondary rounded-xl flex items-center justify-center"><Camera className="text-foreground-muted" size={24} /></div><div className="flex-1 min-w-0"><p className="font-semibold text-foreground truncate">Song Title</p><p className="text-sm text-foreground-muted truncate">Artist Name</p></div></div>
              <div className="space-y-4"><div className="h-1 bg-surface-secondary rounded-full overflow-hidden"><div className="h-full w-1/3 bg-foreground rounded-full" /></div><div className="flex items-center justify-between text-xs text-foreground-muted"><span>1:23</span><span>3:45</span></div><div className="flex items-center justify-center gap-8"><button className="text-foreground hover:text-foreground-muted transition-colors"><SkipBack size={28} /></button><button className="w-14 h-14 bg-foreground text-background rounded-full flex items-center justify-center hover:opacity-90 transition-opacity"><Play size={28} className="ml-1" /></button><button className="text-foreground hover:text-foreground-muted transition-colors"><SkipForward size={28} /></button></div></div>
            </div>
          </Card>
        </Section>
      </div>

      <footer className="border-t border-border py-8 px-6"><p className="text-center text-sm text-foreground-muted">Inspired by Apple Human Interface Guidelines</p></footer>
    </main>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <section><h2 className="text-2xl font-bold text-foreground mb-6">{title}</h2><div className="space-y-4">{children}</div></section>
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="p-5 bg-card border border-border rounded-2xl"><h3 className="text-xs font-semibold text-foreground-muted uppercase tracking-wider mb-4">{title}</h3>{children}</div>
}

function ListItem({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return <div className="flex items-center gap-4 px-4 py-3"><div className="w-8 h-8 bg-surface-secondary rounded-lg flex items-center justify-center"><Icon size={16} className="text-foreground-muted" /></div><span className="flex-1 text-foreground">{label}</span><span className="text-foreground-muted">{value}</span></div>
}

function NavItem({ icon: Icon, label, badge }: { icon: any; label: string; badge?: string }) {
  return <button className="w-full flex items-center gap-4 px-4 py-3.5 hover:bg-surface-secondary transition-colors text-left"><div className="w-8 h-8 bg-primary/15 rounded-lg flex items-center justify-center"><Icon size={16} className="text-primary" /></div><span className="flex-1 text-foreground">{label}</span>{badge && <span className="px-2 py-0.5 bg-accent-error text-white text-xs font-semibold rounded-full">{badge}</span>}<ChevronRight size={18} className="text-foreground-muted" /></button>
}
