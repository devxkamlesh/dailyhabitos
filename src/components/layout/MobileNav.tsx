'use client';

import Link from 'next/link';

interface MobileNavProps {
  isOpen: boolean;
  onClose: () => void;
}

export function MobileNav({ isOpen, onClose }: MobileNavProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50" onClick={onClose}>
      <nav className="absolute left-0 top-0 h-full w-64 bg-white p-4" onClick={e => e.stopPropagation()}>
        <div className="mb-6 flex items-center justify-between">
          <span className="text-xl font-bold">Daily Habit OS</span>
          <button onClick={onClose}>✕</button>
        </div>
        <div className="space-y-2">
          <Link href="/dashboard" className="block py-2">Dashboard</Link>
          <Link href="/habits" className="block py-2">Habits</Link>
          <Link href="/tasks" className="block py-2">Tasks</Link>
          <Link href="/projects" className="block py-2">Projects</Link>
          <Link href="/analytics" className="block py-2">Analytics</Link>
        </div>
      </nav>
    </div>
  );
}
