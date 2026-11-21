import React from 'react'
import { Badge } from '../ui/Badge'
import { Radio, AlertTriangle } from 'lucide-react'

export interface LiveStatusBadgeProps {
  connected: boolean
  error?: string | null
}

export const LiveStatusBadge: React.FC<LiveStatusBadgeProps> = ({ connected, error }) => {
  if (error) {
    return (
      <Badge variant="danger">
        <AlertTriangle size={12} className="inline mr-1" />
        Disconnected
      </Badge>
    )
  }

  if (connected) {
    return <Badge variant="live">Live (SSE)</Badge>
  }

  return (
    <Badge>
      <Radio size={12} className="inline mr-1 animate-pulse" />
      Connecting...
    </Badge>
  )
}
