import React from 'react'

export interface LiveBarProps {
  percentage: number
  color?: string
}

export const LiveBar: React.FC<LiveBarProps> = ({ percentage, color }) => {
  // Clamp between 0 and 1
  const ratio = Math.max(0, Math.min(1, percentage / 100))

  return (
    <div
      className="relative w-full h-2 rounded-full overflow-hidden"
      style={{ background: 'var(--border-hairline)' }}
    >
      <div
        className="absolute top-0 left-0 bottom-0 w-full rounded-full transition-transform duration-500 ease-out"
        style={{
          transformOrigin: 'left',
          transform: `scaleX(${ratio})`,
          background: color || 'linear-gradient(90deg, var(--accent-primary) 0%, var(--accent-gold) 100%)',
          willChange: 'transform',
        }}
      />
    </div>
  )
}
