'use client'

import { useRouter } from 'next/navigation'
import { CheckCircle2, Coins, Sparkles, Package, ArrowRight } from 'lucide-react'
import { motion } from 'framer-motion'
import type { PurchaseResult } from '@/lib/hooks/use-shop'

interface PurchaseSuccessModalProps {
  result: PurchaseResult
  onClose: () => void
}

export function PurchaseSuccessModal({ result, onClose }: PurchaseSuccessModalProps) {
  const router = useRouter()

  const handleViewInventory = () => {
    onClose()
    router.push('/inventory')
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <motion.div
        className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
      >
        {/* Success Icon */}
        <motion.div
          className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-accent-success/10"
          initial={{ scale: 0, rotate: -180 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 200, damping: 15 }}
        >
          <CheckCircle2 size={40} className="text-accent-success" />
        </motion.div>

        {/* Title */}
        <h2 className="mb-2 text-2xl font-bold text-foreground">Purchase Complete!</h2>
        <p className="mb-6 text-foreground-muted">
          {result.item.name} has been added to your inventory
        </p>

        {/* Stats */}
        <motion.div
          className="mb-6 space-y-3"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <div className="flex items-center justify-between rounded-xl bg-surface p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <Sparkles size={20} className="text-primary" />
              </div>
              <span className="font-medium text-foreground">Icons Unlocked</span>
            </div>
            <span className="text-xl font-bold text-primary">+{result.unlocked_count}</span>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-surface p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-warning/10">
                <Coins size={20} className="text-accent-warning" />
              </div>
              <span className="font-medium text-foreground">Coins Spent</span>
            </div>
            <span className="text-xl font-bold text-accent-warning">-{result.coins_spent}</span>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-surface p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-success/10">
                <Coins size={20} className="text-accent-success" />
              </div>
              <span className="font-medium text-foreground">New Balance</span>
            </div>
            <span className="text-xl font-bold text-foreground">{result.new_balance.coins}</span>
          </div>
        </motion.div>

        {/* Actions */}
        <motion.div
          className="flex gap-3"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <button
            onClick={onClose}
            className="flex-1 rounded-xl border-2 border-border bg-background py-3 font-medium text-foreground transition hover:border-foreground-muted hover:bg-surface"
          >
            Continue Shopping
          </button>
          <button
            onClick={handleViewInventory}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary py-3 font-semibold text-white transition hover:opacity-90"
          >
            <Package size={18} />
            <span>View Inventory</span>
            <ArrowRight size={16} />
          </button>
        </motion.div>
      </motion.div>
    </div>
  )
}
