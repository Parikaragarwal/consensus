import React from 'react'
import { clsx } from 'clsx'
import { Check } from 'lucide-react'
import type { PollOption } from '../../types'
import { LiveBar } from './LiveBar'

export interface OptionCardProps {
  option: PollOption
  isSelected: boolean
  onSelect: () => void
  percentage: number
  voteCount: number
  totalVotes: number
  disabled?: boolean
  isMultiple?: boolean
  index?: number
}

export const OptionCard: React.FC<OptionCardProps> = ({
  option,
  isSelected,
  onSelect,
  percentage,
  voteCount,
  disabled = false,
  isMultiple = false,
  index,
}) => {
  const hotkey = index !== undefined && index < 9 ? index + 1 : null

  return (
    <div
      onClick={() => !disabled && onSelect()}
      role="button"
      tabIndex={disabled ? -1 : 0}
      onKeyDown={e => {
        if (!disabled && (e.key === ' ' || e.key === 'Enter')) {
          e.preventDefault()
          onSelect()
        }
      }}
      className={clsx(
        'magnetic-option-card group relative p-4 pl-6 rounded-xl border select-none outline-none transition-all duration-200',
        disabled ? 'cursor-not-allowed opacity-80' : 'cursor-pointer hover:border-rose-500/50 hover:shadow-md',
        isSelected ? 'is-selected border-rose-500 shadow-sm' : ''
      )}
      style={{
        background: isSelected ? 'var(--accent-soft)' : 'var(--surface-elevated)',
        borderColor: isSelected ? 'var(--accent-primary)' : 'var(--border-hairline)',
      }}
    >
      {/* ========================================================
          MAGNETIC PUZZLE NOTCH (Left-Edge Die-Cut Tab)
          ======================================================== */}
      <div
        className={clsx(
          'absolute -left-2.5 top-1/2 -translate-y-1/2 w-5 h-8 flex items-center justify-center transition-all duration-300 pointer-events-none',
          isSelected ? 'translate-x-0 opacity-100 scale-100' : '-translate-x-1 opacity-0 group-hover:opacity-60 group-hover:translate-x-0'
        )}
      >
        <svg width="18" height="28" viewBox="0 0 18 28" fill="none">
          {/* Authentic puzzle male tab locking flush into card */}
          <path
            d="M2 3C2 3 5 3 7 4C9 5 10 7 10 9C10 11 15 11 16 14C15 17 10 17 10 19C10 21 9 23 7 24C5 25 2 25 2 25"
            fill="currentColor"
            stroke="currentColor"
            strokeWidth="1.5"
            className={isSelected ? 'text-rose-500' : 'text-amber-500/60'}
          />
        </svg>
      </div>

      <div className="flex items-center justify-between gap-3 mb-2">
        <div className="flex items-center gap-3 min-w-0">
          {/* Option Check or Hotkey Pill */}
          <div
            className={clsx(
              'w-6 h-6 flex items-center justify-center transition-all duration-200 shrink-0 text-xs font-semibold',
              isMultiple ? 'rounded-md' : 'rounded-full',
              isSelected ? 'text-white' : 'border'
            )}
            style={{
              background: isSelected ? 'var(--accent-primary)' : 'var(--surface-sunken)',
              borderColor: isSelected ? 'var(--accent-primary)' : 'var(--border-hairline)',
              color: isSelected ? '#FFFFFF' : 'var(--text-secondary)',
            }}
          >
            {isSelected ? (
              <Check size={14} strokeWidth={3} className="animate-in zoom-in-75 duration-150" />
            ) : hotkey ? (
              <span className="text-[10px] font-mono">{hotkey}</span>
            ) : null}
          </div>

          <span
            className="font-medium text-sm sm:text-base leading-snug truncate"
            style={{ color: 'var(--text-primary)' }}
          >
            {option.text}
          </span>
        </div>

        <div className="flex items-baseline gap-2 shrink-0">
          <span
            className="text-xs font-semibold tabular"
            style={{ color: 'var(--text-secondary)' }}
          >
            {(voteCount ?? 0).toLocaleString()} {voteCount === 1 ? 'vote' : 'votes'}
          </span>
          <span
            className="text-sm font-bold tabular"
            style={{ color: isSelected ? 'var(--accent-text, var(--accent-primary))' : 'var(--text-primary)' }}
          >
            {(percentage ?? 0).toFixed(1)}%
          </span>
        </div>
      </div>

      <LiveBar percentage={percentage} />
    </div>
  )
}
