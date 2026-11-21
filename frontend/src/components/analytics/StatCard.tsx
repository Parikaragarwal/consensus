import React from 'react'
import { Card } from '../ui/Card'

export interface StatCardProps {
  label: string
  value: string | number
  sublabel?: string
  icon?: React.ReactNode
}

export const StatCard: React.FC<StatCardProps> = ({ label, value, sublabel, icon }) => {
  return (
    <Card className="p-5 flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold tracking-wider uppercase" style={{ color: 'var(--text-secondary)' }}>
          {label}
        </span>
        {icon && <span style={{ color: 'var(--accent-primary)' }}>{icon}</span>}
      </div>

      <div className="mt-3">
        <div className="text-2xl sm:text-3xl font-extrabold tracking-tight tabular" style={{ color: 'var(--text-primary)' }}>
          {value}
        </div>
        {sublabel && (
          <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
            {sublabel}
          </p>
        )}
      </div>
    </Card>
  )
}
