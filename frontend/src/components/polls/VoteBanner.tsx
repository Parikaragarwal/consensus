import React from 'react'
import { CheckCircle2 } from 'lucide-react'

export interface VoteBannerProps {
  message: string
  actionLabel?: string
  onAction?: () => void
}

export const VoteBanner: React.FC<VoteBannerProps> = ({
  message,
  actionLabel,
  onAction,
}) => {
  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-40 border-t backdrop-blur-lg px-4 py-3 shadow-2xl transition-all duration-300"
      style={{
        background: 'var(--surface-card)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      <div className="max-w-4xl mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <CheckCircle2 size={18} className="text-emerald-500 shrink-0" />
          <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
            {message}
          </span>
        </div>
        {actionLabel && onAction && (
          <button
            onClick={onAction}
            className="text-xs font-semibold underline underline-offset-4 hover:opacity-80 transition-opacity"
            style={{ color: 'var(--accent-text, var(--accent-primary))' }}
          >
            {actionLabel}
          </button>
        )}
      </div>
    </div>
  )
}
