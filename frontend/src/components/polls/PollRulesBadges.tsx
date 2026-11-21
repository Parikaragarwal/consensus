import React from 'react'
import { Badge } from '../ui/Badge'
import { Users, Lock, Unlock, CheckSquare, Clock } from 'lucide-react'

export interface PollRulesBadgesProps {
  allowMultiple?: boolean
  authRequired?: boolean
  showVoters?: boolean
  expiresAt?: string
}

export const PollRulesBadges: React.FC<PollRulesBadgesProps> = ({
  allowMultiple,
  authRequired,
  showVoters,
  expiresAt,
}) => {
  const isExpired = expiresAt ? new Date(expiresAt).getTime() < Date.now() : false

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Badge>
        <CheckSquare size={12} className="inline mr-1" />
        {allowMultiple ? 'Multiple Choice' : 'Single Choice'}
      </Badge>

      <Badge>
        {authRequired ? (
          <>
            <Lock size={12} className="inline mr-1 text-amber-500" />
            Sign-in Required
          </>
        ) : (
          <>
            <Unlock size={12} className="inline mr-1 text-emerald-500" />
            Guest Voting Allowed
          </>
        )}
      </Badge>

      <Badge>
        <Users size={12} className="inline mr-1" />
        {showVoters ? 'Public Voters' : 'Anonymous Poll'}
      </Badge>

      {expiresAt && (
        <Badge variant={isExpired ? 'danger' : 'gold'}>
          <Clock size={12} className="inline mr-1" />
          {isExpired
            ? 'Closed'
            : `Ends ${new Date(expiresAt).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
              })}`}
        </Badge>
      )}
    </div>
  )
}
