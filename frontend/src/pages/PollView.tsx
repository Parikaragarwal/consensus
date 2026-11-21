import { useState, useEffect, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getPoll, castVote } from '../api/polls'
import { usePollStream } from '../hooks/usePollStream'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../components/ui/ToastContext'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { OptionCard } from '../components/polls/OptionCard'
import { LiveStatusBadge } from '../components/polls/LiveStatusBadge'
import { PollRulesBadges } from '../components/polls/PollRulesBadges'
import { VoteBanner } from '../components/polls/VoteBanner'
import { BarChart3, AlertCircle, Share2, ArrowLeft, Clock } from 'lucide-react'
import type { Poll } from '../types'

export default function PollView() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()
  const { toast } = useToast()

  const [initialPoll, setInitialPoll] = useState<Poll | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedOptions, setSelectedOptions] = useState<string[]>([])
  const [isVoting, setIsVoting] = useState(false)
  const [hasVoted, setHasVoted] = useState(false)
  const [cooldownSeconds, setCooldownSeconds] = useState<number | null>(null)
  const [voteMessage, setVoteMessage] = useState<string | null>(null)

  // Live SSE stream
  const streamState = usePollStream(id || '')

  // Initial fetch of full poll definition (including options metadata)
  useEffect(() => {
    if (!id) return
    let isMounted = true
    getPoll(id)
      .then(p => {
        if (!isMounted) return
        setInitialPoll(p)
        if (p.user_votes && p.user_votes.length > 0) {
          setSelectedOptions(p.user_votes)
          setHasVoted(true)
          setVoteMessage('Your vote has been recorded.')
        }
      })
      .catch(err => {
        if (!isMounted) return
        toast(err.message || 'Failed to load poll', 'error')
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })
    return () => {
      isMounted = false
    }
  }, [id, toast])

  // Merge stream tallies with initial poll metadata
  const poll = initialPoll
    ? {
        ...initialPoll,
        is_active: streamState.poll ? streamState.poll.is_active : initialPoll.is_active,
        tallies: Object.keys(streamState.tallies).length > 0 ? streamState.tallies : initialPoll.tallies || {},
        total_votes: streamState.totalVotes > 0 ? streamState.totalVotes : initialPoll.total_votes || 0,
      }
    : null

  // Cooldown timer ticker
  useEffect(() => {
    if (cooldownSeconds === null || cooldownSeconds <= 0) return
    const timer = setInterval(() => {
      setCooldownSeconds(prev => (prev && prev > 1 ? prev - 1 : null))
    }, 1000)
    return () => clearInterval(timer)
  }, [cooldownSeconds])

  const handleVoteSubmit = useCallback(
    async (optionIds: string[]) => {
      if (!id || !poll || isVoting) return

      if (poll.auth_required && !user) {
        toast('Please sign in to vote in this room.', 'info')
        return
      }

      setIsVoting(true)
      try {
        await castVote(id, optionIds)
        setHasVoted(true)
        setSelectedOptions(optionIds)

        const optionNames = poll.options
          .filter(o => optionIds.includes(o.id))
          .map(o => o.text)
          .join(', ')

        setVoteMessage(
          optionIds.length > 1
            ? `Vote recorded for: ${optionNames}`
            : `Vote recorded for: ${optionNames}`
        )
        toast('Vote confirmed!', 'success')
      } catch (err: any) {
        if (err.status === 429) {
          setCooldownSeconds(5)
          toast('Rate limit reached: Please wait 5 seconds before voting again.', 'error')
        } else {
          toast(err.message || 'Failed to cast vote', 'error')
        }
      } finally {
        setIsVoting(false)
      }
    },
    [id, poll, isVoting, user, toast]
  )

  const handleSelectOption = (optionId: string) => {
    if (!poll || !poll.is_active || cooldownSeconds !== null) return

    if (poll.allow_multiple) {
      const next = selectedOptions.includes(optionId)
        ? selectedOptions.filter(o => o !== optionId)
        : [...selectedOptions, optionId]
      setSelectedOptions(next)
    } else {
      setSelectedOptions([optionId])
      void handleVoteSubmit([optionId])
    }
  }

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href)
    toast('Poll link copied to clipboard!', 'success')
  }

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!poll) {
    return (
      <div className="max-w-md mx-auto pt-32 px-4 text-center">
        <AlertCircle size={40} className="mx-auto text-indigo-500 mb-4" />
        <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
          Poll Not Found
        </h2>
        <p className="text-xs mt-2" style={{ color: 'var(--text-secondary)' }}>
          This room may have been deleted or the link is incorrect.
        </p>
        <Link to="/" className="inline-block mt-6">
          <Button variant="secondary" size="sm">
            Back to Home
          </Button>
        </Link>
      </div>
    )
  }

  const totalVotes = poll.total_votes || 0

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-28">
      {/* Top navigation row */}
      <div className="flex items-center justify-between mb-6">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium hover:opacity-80 transition-opacity"
          style={{ color: 'var(--text-secondary)' }}
        >
          <ArrowLeft size={14} />
          Consensus Rooms
        </Link>

        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={handleCopyLink} title="Share poll link">
            <Share2 size={13} />
            Share
          </Button>

          <Link to={`/polls/${id}/analytics`}>
            <Button variant="secondary" size="sm">
              <BarChart3 size={13} />
              Analytics
            </Button>
          </Link>
        </div>
      </div>

      <Card notched className="p-6 sm:p-8 flex flex-col gap-6">
        {/* Header section */}
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <LiveStatusBadge connected={streamState.connected} error={streamState.error} />
            <PollRulesBadges
              allowMultiple={poll.allow_multiple}
              authRequired={poll.auth_required}
              showVoters={poll.show_voters}
              expiresAt={poll.expires_at}
            />
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-1" style={{ color: 'var(--text-primary)' }}>
            {poll.title}
          </h1>

          {poll.description && (
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {poll.description}
            </p>
          )}

          <div className="flex items-center gap-4 text-xs font-semibold tabular pt-1 border-t" style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}>
            <span>
              Total Votes: <strong style={{ color: 'var(--text-primary)' }}>{totalVotes.toLocaleString()}</strong>
            </span>
            {!poll.is_active && (
              <span className="text-amber-500 font-bold uppercase tracking-wider">
                ● Voting Closed
              </span>
            )}
          </div>
        </div>

        {/* Cooldown notification if 429 */}
        {cooldownSeconds !== null && (
          <div
            className="p-3 rounded-xl border flex items-center gap-2.5 text-xs font-medium animate-pulse"
            style={{
              background: 'rgba(217, 107, 30, 0.10)',
              borderColor: 'var(--accent-primary)',
              color: 'var(--accent-primary)',
            }}
          >
            <Clock size={14} />
            <span>Rate limiter active: Wait {cooldownSeconds}s before swapping votes.</span>
          </div>
        )}

        {/* Options list */}
        <div className="flex flex-col gap-3">
          {poll.options.map(option => {
            const count = (poll.tallies && poll.tallies[option.id]) || 0
            const percentage = totalVotes > 0 ? (count / totalVotes) * 100 : 0
            const isSelected = selectedOptions.includes(option.id)

            return (
              <OptionCard
                key={option.id}
                option={option}
                isSelected={isSelected}
                onSelect={() => handleSelectOption(option.id)}
                percentage={percentage}
                voteCount={count}
                totalVotes={totalVotes}
                disabled={!poll.is_active || isVoting || cooldownSeconds !== null}
                isMultiple={poll.allow_multiple}
              />
            )
          })}
        </div>

        {/* Multi-vote submit button */}
        {poll.allow_multiple && poll.is_active && (
          <div className="flex items-center justify-end pt-2">
            <Button
              size="md"
              disabled={selectedOptions.length === 0 || isVoting || cooldownSeconds !== null}
              isLoading={isVoting}
              onClick={() => handleVoteSubmit(selectedOptions)}
            >
              Submit Selection ({selectedOptions.length})
            </Button>
          </div>
        )}

        {/* Auth prompt if required and not logged in */}
        {poll.auth_required && !user && (
          <div
            className="p-4 rounded-xl border text-center flex flex-col items-center gap-3"
            style={{
              background: 'var(--surface-elevated)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              This poll requires authentication to verify unique voter identity.
            </span>
            <Link to="/login">
              <Button size="sm">Sign In to Cast Vote</Button>
            </Link>
          </div>
        )}
      </Card>

      {/* Bottom Vote Confirmation Banner */}
      {hasVoted && voteMessage && (
        <VoteBanner
          message={voteMessage}
          actionLabel={poll.is_active ? 'Change Vote' : undefined}
          onAction={() => {
            window.scrollTo({ top: 120, behavior: 'smooth' })
          }}
        />
      )}
    </div>
  )
}
