import { useState, useEffect, useCallback } from 'react'
import { useParams, Link, useSearchParams, useNavigate } from 'react-router-dom'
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
import { RoomSharePass } from '../components/polls/RoomSharePass'
import { PollSettingsModal } from '../components/polls/PollSettingsModal'
import { BarChart3, AlertCircle, QrCode, ArrowLeft, Clock, Settings } from 'lucide-react'
import type { Poll } from '../types'

// Distinct vibrant palette for interlocking mosaic pieces
const MOSAIC_COLORS = [
  '#F66151', // Consensus Rose/Coral
  '#F59E0B', // Sunburst Amber
  '#10B981', // Botanical Emerald
  '#6366F1', // Indigo Slate
  '#EC4899', // Crimson Orchid
  '#06B6D4', // Deep Cyan
  '#8B5CF6', // Purple Twilight
]

export default function PollView() {
  const { id } = useParams<{ id: string }>()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { toast } = useToast()

  const [initialPoll, setInitialPoll] = useState<Poll | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedOptions, setSelectedOptions] = useState<string[]>([])
  const [isVoting, setIsVoting] = useState(false)
  const [hasVoted, setHasVoted] = useState(false)
  const [cooldownSeconds, setCooldownSeconds] = useState<number | null>(null)
  const [voteMessage, setVoteMessage] = useState<string | null>(null)
  const [isSharePassOpen, setIsSharePassOpen] = useState(false)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)

  // Live SSE stream
  const streamState = usePollStream(id || '')

  // Initial fetch of full poll definition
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

  // Open RoomSharePass if redirected from creation (?created=1)
  useEffect(() => {
    if (searchParams.get('created') === '1') {
      setIsSharePassOpen(true)
    }
  }, [searchParams])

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
      } catch (err: unknown) {
        const error = err as { status?: number; message?: string }
        if (error.status === 429) {
          setCooldownSeconds(5)
          toast('Rate limit reached: Please wait 5 seconds before voting again.', 'error')
        } else {
          toast(error.message || 'Failed to cast vote', 'error')
        }
      } finally {
        setIsVoting(false)
      }
    },
    [id, poll, isVoting, user, toast]
  )

  const handleSelectOption = useCallback(
    (optionId: string) => {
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
    },
    [poll, cooldownSeconds, selectedOptions, handleVoteSubmit]
  )

  // Keyboard shortcut listener: 1-9 for voting options, Q for QR Pass
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if typing in an input or textarea
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) {
        return
      }

      if (e.key === 'q' || e.key === 'Q') {
        setIsSharePassOpen(prev => !prev)
        return
      }

      const digit = parseInt(e.key, 10)
      if (!isNaN(digit) && digit >= 1 && digit <= 9 && poll && poll.options) {
        const option = poll.options[digit - 1]
        if (option) {
          handleSelectOption(option.id)
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [poll, handleSelectOption])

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
          {/* Host Control Panel Button for Room Creator */}
          {user && poll.creator_id === user.id && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIsSettingsOpen(true)}
              title="Host Controls & Settings"
              className="gap-1.5 border-rose-500/40 text-rose-500 hover:bg-rose-500/10 font-semibold text-xs"
            >
              <Settings size={13} />
              <span>Host Controls</span>
            </Button>
          )}

          <Button
            variant="secondary"
            size="sm"
            onClick={() => setIsSharePassOpen(true)}
            title="Open Room Share Pass (Hotkey: Q)"
            className="gap-1.5"
          >
            <QrCode size={13} />
            <span>QR · Share</span>
            <kbd className="hidden sm:inline-block px-1 py-0.2 rounded text-[10px] font-mono border ml-1 opacity-75">Q</kbd>
          </Button>

          <Link to={`/polls/${id}/analytics`}>
            <Button variant="secondary" size="sm">
              <BarChart3 size={13} />
              Analytics
            </Button>
          </Link>
        </div>
      </div>

      <Card notched className="overflow-hidden p-0 flex flex-col border shadow-xl">
        {/* ========================================================
            INTERLOCKING MOSAIC QUORUM STRIP (Top 6px Proportional Bar)
            Separated by notched / angled puzzle seams
            ======================================================== */}
        <div className="w-full h-1.5 bg-black/10 dark:bg-white/5 flex overflow-hidden relative">
          {totalVotes === 0 ? (
            <div className="w-full h-full opacity-30 bg-gradient-to-r from-rose-500/20 via-amber-500/20 to-rose-500/20 animate-pulse" />
          ) : (
            poll.options.map((option, idx) => {
              const count = (poll.tallies && poll.tallies[option.id]) || 0
              const percentage = (count / totalVotes) * 100
              if (percentage <= 0) return null

              return (
                <div
                  key={option.id}
                  className="h-full relative transition-all duration-300"
                  style={{
                    width: `${percentage}%`,
                    background: MOSAIC_COLORS[idx % MOSAIC_COLORS.length],
                  }}
                  title={`${option.text}: ${percentage.toFixed(1)}%`}
                >
                  {/* Angled notch seam divider */}
                  <div className="absolute right-0 top-0 bottom-0 w-[1.5px] bg-white/40 dark:bg-black/40 rotate-12" />
                </div>
              )
            })
          )}
        </div>

        {/* Card Body */}
        <div className="p-6 sm:p-8 flex flex-col gap-6">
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

            <div className="flex items-center justify-between text-xs font-semibold tabular pt-2 border-t" style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}>
              <span>
                Total Voices: <strong style={{ color: 'var(--text-primary)' }}>{totalVotes.toLocaleString()}</strong>
              </span>
              <span className="text-[11px] font-normal" style={{ color: 'var(--text-secondary)' }}>
                Press keys <kbd className="px-1 py-0.2 rounded border font-mono">1</kbd>–<kbd className="px-1 py-0.2 rounded border font-mono">{Math.min(9, poll.options.length)}</kbd> to quick-vote
              </span>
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

          {/* Magnetic Notch Options List */}
          <div className="flex flex-col gap-3">
            {poll.options.map((option, idx) => {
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
                  index={idx}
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
        </div>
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

      {/* Branded Room Share Pass Modal */}
      <RoomSharePass
        pollId={poll.id}
        pollTitle={poll.title}
        totalVotes={totalVotes}
        isOpen={isSharePassOpen}
        onClose={() => setIsSharePassOpen(false)}
      />

      {/* Host Control Panel Modal */}
      {isSettingsOpen && (
        <PollSettingsModal
          poll={poll}
          isOpen={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
          onUpdated={updated => setInitialPoll(updated)}
          onDeleted={() => navigate('/profile')}
        />
      )}
    </div>
  )
}
