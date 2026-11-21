import React from 'react'
import { clsx } from 'clsx'

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  elevated?: boolean
  notched?: boolean
  children: React.ReactNode
}

export const Card: React.FC<CardProps> = ({
  elevated = false,
  notched = false,
  children,
  className,
  style,
  ...props
}) => {
  return (
    <div
      className={clsx(
        'relative rounded-2xl transition-all duration-200 overflow-hidden',
        elevated ? 'shadow-xl' : 'backdrop-blur-md shadow-sm',
        className
      )}
      style={{
        background: elevated ? 'var(--surface-elevated)' : 'var(--surface-card)',
        border: '1px solid var(--border-hairline)',
        ...style,
      }}
      {...props}
    >
      {notched && (
        <div
          aria-hidden="true"
          className="absolute top-0 right-0 w-8 h-8 pointer-events-none opacity-20"
          style={{
            background: 'radial-gradient(circle at 100% 0%, var(--accent-primary) 0%, transparent 70%)',
          }}
        />
      )}
      {children}
    </div>
  )
}
