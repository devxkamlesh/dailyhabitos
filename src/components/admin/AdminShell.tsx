'use client'

import { useState } from 'react'
import { AdminSidebar } from '@/components/admin/AdminSidebar'
import { AdminHeader } from '@/components/admin/AdminHeader'
import { X } from 'lucide-react'

interface AdminShellProps {
  children: React.ReactNode
}

export function AdminShell({ children }: AdminShellProps) {
  const [showMobileNav, setShowMobileNav] = useState(false)

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Desktop Sidebar */}
      <AdminSidebar />
      
      {/* Mobile Sidebar */}
      {showMobileNav && (
        <>
          <div 
            className="fixed inset-0 z-40 bg-black/50 lg:hidden" 
            onClick={() => setShowMobileNav(false)} 
          />
          <div className="fixed inset-y-0 left-0 z-50 w-72 lg:hidden">
            <div className="h-full bg-card border-r border-border shadow-2xl">
              <div className="flex h-14 items-center justify-between border-b border-border px-4">
                <span className="text-lg font-semibold text-foreground">Admin Menu</span>
                <button 
                  onClick={() => setShowMobileNav(false)} 
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-foreground-muted hover:bg-surface"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <AdminSidebar isMobile onNavigate={() => setShowMobileNav(false)} />
            </div>
          </div>
        </>
      )}
      
      <div className="flex flex-1 flex-col overflow-hidden">
        <AdminHeader onMenuClick={() => setShowMobileNav(true)} />
        <main className="flex-1 overflow-y-auto bg-background p-4 md:p-6">{children}</main>
      </div>
    </div>
  )
}
