import React from 'react'
import type { OptionAnalytics } from '../../types'

export interface FullPictureBarProps {
  options: OptionAnalytics[]
  totalVotes: number
}

// Signature proportional hues cycling (Royal Crimson, Warm Saffron Honey, Botanical Emerald, Sapphire)
const SEGMENT_COLORS = [
  '#BE123C', // rich royal crimson
  '#D97706', // warm saffron honey gold
  '#059669', // botanical emerald
  '#2563EB', // sapphire slate blue
  '#7C3AED', // royal amethyst if >4 options
  '#0D9488', // verdigris teal if >5 options
]

export const FullPictureBar: React.FC<FullPictureBarProps> = ({ options, totalVotes }) => {
  if (totalVotes === 0 || options.length === 0) {
    return (
      <div className="w-full py-8 text-center text-sm" style={{ color: 'var(--text-secondary)' }}>
        No votes recorded yet.
      </div>
    )
  }

  return (
    <div className="w-full flex flex-col gap-4">
      {/* 4-hue segmented proportional bar */}
      <div className="relative w-full h-7 rounded-xl overflow-hidden flex border" style={{ borderColor: 'var(--border-hairline)' }}>
        {options.map((opt, i) => {
          const optId = opt.option_id || opt.id || String(i)
          const optVotes = opt.votes ?? opt.vote_count ?? 0
          const pct = opt.percentage || 0
          if (pct === 0) return null
          const color = SEGMENT_COLORS[i % SEGMENT_COLORS.length]
          return (
            <div
              key={optId}
              className="h-full relative group transition-all duration-300"
              style={{
                width: `${pct}%`,
                backgroundColor: color,
              }}
              title={`${opt.text}: ${optVotes} votes (${pct.toFixed(1)}%)`}
            >
              {/* Subtle divider */}
              <div className="absolute top-0 right-0 bottom-0 w-[1px] bg-white/20" />
            </div>
          )
        })}
      </div>

      {/* Segment legend */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {options.map((opt, i) => {
          const optId = opt.option_id || opt.id || String(i)
          const optVotes = opt.votes ?? opt.vote_count ?? 0
          const pct = opt.percentage || 0
          const color = SEGMENT_COLORS[i % SEGMENT_COLORS.length]
          return (
            <div
              key={optId}
              className="flex items-center gap-2.5 p-2 rounded-lg"
              style={{ background: 'var(--surface-elevated)' }}
            >
              <span
                className="w-3 h-3 rounded-full shrink-0 shadow-sm"
                style={{ backgroundColor: color }}
              />
              <div className="flex flex-col min-w-0 flex-1">
                <span className="text-xs font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                  {opt.text}
                </span>
                <span className="text-[11px] tabular" style={{ color: 'var(--text-secondary)' }}>
                  {optVotes} ({pct.toFixed(1)}%)
                </span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
