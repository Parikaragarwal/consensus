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
}

export const OptionCard: React.FC<OptionCardProps> = ({
  option,
  isSelected,
  onSelect,
  percentage,
  voteCount,
  disabled = false,
  isMultiple = false,
}) => {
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
        'group relative p-4 rounded-xl border transition-all duration-150 select-none outline-none',
        disabled ? 'cursor-not-allowed opacity-80' : 'cursor-pointer hover:border-rose-500/50',
        isSelected ? 'border-rose-500 shadow-sm' : ''
      )}
      style={{
        background: isSelected ? 'var(--accent-soft)' : 'var(--surface-elevated)',
        borderColor: isSelected ? 'var(--accent-primary)' : 'var(--border-hairline)',
      }}
    >
      <div className="flex items-center justify-between gap-3 mb-2">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={clsx(
              'w-5 h-5 flex items-center justify-center transition-all duration-150 shrink-0',
              isMultiple ? 'rounded-md' : 'rounded-full',
              isSelected ? 'text-white' : 'border'
            )}
            style={{
              background: isSelected ? 'var(--accent-primary)' : 'transparent',
              borderColor: isSelected ? 'var(--accent-primary)' : 'var(--border-hairline)',
            }}
          >
            {isSelected && <Check size={12} strokeWidth={3} />}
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
            {voteCount.toLocaleString()} {voteCount === 1 ? 'vote' : 'votes'}
          </span>
          <span
            className="text-sm font-bold tabular"
            style={{ color: isSelected ? 'var(--accent-text, var(--accent-primary))' : 'var(--text-primary)' }}
          >
            {percentage.toFixed(1)}%
          </span>
        </div>
      </div>

      <LiveBar percentage={percentage} />
    </div>
  )
}
