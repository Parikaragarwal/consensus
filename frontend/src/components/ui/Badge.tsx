import React from 'react'
import { clsx } from 'clsx'

export interface BadgeProps {
  variant?: 'live' | 'gold' | 'default' | 'danger'
  children: React.ReactNode
  className?: string
}

export const Badge: React.FC<BadgeProps> = ({ variant = 'default', children, className }) => {
  if (variant === 'live') {
    return (
      <span
        className={clsx(
          'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium tracking-wide uppercase',
          className
        )}
        style={{
          background: 'rgba(30, 142, 110, 0.12)',
          border: '1px solid rgba(30, 142, 110, 0.28)',
          color: 'var(--status-live)',
        }}
      >
        <span
          className="w-1.5 h-1.5 rounded-full animate-pulse"
          style={{ background: 'var(--status-live)' }}
        />
        {children}
      </span>
    )
  }

  if (variant === 'gold') {
    return (
      <span
        className={clsx(
          'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium tracking-wide',
          className
        )}
        style={{
          background: 'rgba(212, 154, 42, 0.14)',
          border: '1px solid rgba(212, 154, 42, 0.28)',
          color: 'var(--accent-gold)',
        }}
      >
        {children}
      </span>
    )
  }

  if (variant === 'danger') {
    return (
      <span
        className={clsx(
          'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium tracking-wide',
          className
        )}
        style={{
          background: 'rgba(220, 38, 38, 0.12)',
          border: '1px solid rgba(220, 38, 38, 0.25)',
          color: '#EF4444',
        }}
      >
        {children}
      </span>
    )
  }

  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium tracking-wide',
        className
      )}
      style={{
        background: 'var(--surface-card)',
        border: '1px solid var(--border-hairline)',
        color: 'var(--text-secondary)',
      }}
    >
      {children}
    </span>
  )
}
