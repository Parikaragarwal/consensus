import React, { forwardRef } from 'react'
import { clsx } from 'clsx'

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  hint?: string
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, className, id, ...props }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined)

    return (
      <div className="w-full flex flex-col gap-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="text-xs font-semibold tracking-wide uppercase"
            style={{ color: 'var(--text-secondary)' }}
          >
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          className={clsx(
            'w-full px-3.5 py-2.5 text-sm rounded-lg outline-none transition-all duration-150',
            'border focus:ring-2 focus:ring-indigo-500/20',
            error ? 'border-red-500/60' : 'focus:border-indigo-500',
            className
          )}
          style={{
            background: 'var(--surface-elevated)',
            borderColor: error ? '#DC2626' : 'var(--border-hairline)',
            color: 'var(--text-primary)',
          }}
          {...props}
        />
        {error && <span className="text-xs text-red-500">{error}</span>}
        {hint && !error && (
          <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            {hint}
          </span>
        )}
      </div>
    )
  }
)

Input.displayName = 'Input'
