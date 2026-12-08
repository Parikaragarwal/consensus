import React, { forwardRef } from 'react'
import { clsx } from 'clsx'

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg'
  isLoading?: boolean
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', isLoading = false, className, children, disabled, ...props }, ref) => {
    const baseClasses = 'inline-flex items-center justify-center font-medium rounded-lg transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-rose-500/30 disabled:opacity-50 disabled:cursor-not-allowed select-none'

    const sizeClasses = {
      sm: 'px-2.5 py-1.5 text-xs gap-1.5',
      md: 'px-4 py-2 text-sm gap-2',
      lg: 'px-5 py-2.5 text-base gap-2.5',
    }[size]

    const variantStyles = {
      primary: {
        background: 'var(--accent-primary)',
        color: '#FFFFFF',
        fontWeight: '600',
        textShadow: '0 1px 2px rgba(0, 0, 0, 0.32)',
        boxShadow: '0 2px 10px rgba(0, 0, 0, 0.16)',
        letterSpacing: '0.01em',
      },
      secondary: {
        background: 'var(--surface-elevated)',
        border: '1.5px solid var(--border-hairline)',
        color: 'var(--text-primary)',
        fontWeight: '600',
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)',
      },
      ghost: {
        background: 'transparent',
        color: 'var(--text-secondary)',
      },
      danger: {
        background: '#DC2626',
        color: '#FFFFFF',
      },
    }[variant]

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={clsx(baseClasses, sizeClasses, className, 'active:scale-[0.98]')}
        style={variantStyles}
        {...props}
      >
        {isLoading && (
          <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-1" />
        )}
        {children}
      </button>
    )
  }
)

Button.displayName = 'Button'
