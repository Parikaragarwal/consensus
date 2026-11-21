import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getPollAnalytics, updatePollStatus } from '../api/polls'
import { useToast } from '../components/ui/ToastContext'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { StatCard } from '../components/analytics/StatCard'
import { FullPictureBar } from '../components/analytics/FullPictureBar'
import { VoterAuditTable } from '../components/analytics/VoterAuditTable'
import { LiveBar } from '../components/polls/LiveBar'
import { ArrowLeft, Share2, ToggleLeft, ToggleRight, Users, CheckCircle, BarChart3, AlertCircle } from 'lucide-react'
import type { Analytics as AnalyticsType } from '../types'

export default function Analytics() {
  const { id } = useParams<{ id: string }>()
  const { toast } = useToast()

  const [data, setData] = useState<AnalyticsType | null>(null)
  const [loading, setLoading] = useState(true)
  const [isActive, setIsActive] = useState(true)
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false)

  useEffect(() => {
    if (!id) return
    let isMounted = true

    getPollAnalytics(id)
      .then(res => {
        if (!isMounted) return
        setData(res)
        if (res.is_active !== undefined) {
          setIsActive(res.is_active)
        }
      })
      .catch(err => {
        if (!isMounted) return
        toast(err.message || 'Failed to load analytics', 'error')
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [id, toast])

  const handleToggleStatus = async () => {
    if (!id || isUpdatingStatus) return
    setIsUpdatingStatus(true)
    const nextStatus = !isActive
    try {
      await updatePollStatus(id, nextStatus)
      setIsActive(nextStatus)
      toast(nextStatus ? 'Poll reopened for voting!' : 'Poll closed for voting.', 'info')
    } catch (err: any) {
      toast(err.message || 'Failed to update poll status', 'error')
    } finally {
      setIsUpdatingStatus(false)
    }
  }

  const handleCopyShare = () => {
    const url = `${window.location.origin}/polls/${id}`
    navigator.clipboard.writeText(url)
    toast('Public poll room link copied!', 'success')
  }

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!data) {
    return (
      <div className="max-w-md mx-auto pt-32 px-4 text-center">
        <AlertCircle size={40} className="mx-auto text-indigo-500 mb-4" />
        <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
          Analytics Unavailable
        </h2>
        <p className="text-xs mt-2" style={{ color: 'var(--text-secondary)' }}>
          Could not retrieve analytics data for this poll.
        </p>
        <Link to="/" className="inline-block mt-6">
          <Button variant="secondary" size="sm">
            Back to Home
          </Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-20 flex flex-col gap-8">
      {/* Navigation & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Link
          to={`/polls/${id}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium hover:opacity-80 transition-opacity"
          style={{ color: 'var(--text-secondary)' }}
        >
          <ArrowLeft size={14} />
          Back to Live Poll Room
        </Link>

        <div className="flex items-center gap-3">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleToggleStatus}
            isLoading={isUpdatingStatus}
          >
            {isActive ? <ToggleRight size={16} className="text-emerald-500" /> : <ToggleLeft size={16} />}
            {isActive ? 'Close Voting' : 'Reopen Voting'}
          </Button>

          <Button variant="primary" size="sm" onClick={handleCopyShare}>
            <Share2 size={13} />
            Copy Share Link
          </Button>
        </div>
      </div>

      {/* Metric Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Votes"
          value={(data.total_votes ?? 0).toLocaleString()}
          sublabel="Atomic Redis count"
          icon={<BarChart3 size={18} />}
        />
        <StatCard
          label="Unique Voters"
          value={(data.unique_voters ?? data.voters?.length ?? data.total_votes ?? 0).toLocaleString()}
          sublabel="Verified fingerprints"
          icon={<Users size={18} />}
        />
        <StatCard
          label="Active Status"
          value={isActive ? 'Open' : 'Closed'}
          sublabel="Accepting new votes"
          icon={<CheckCircle size={18} />}
        />
        <StatCard
          label="Completion"
          value="100%"
          sublabel="Instant single-event tally"
          icon={<BarChart3 size={18} />}
        />
      </div>

      {/* "The Full Picture" Segmented Bar */}
      <Card notched className="p-6 sm:p-8 flex flex-col gap-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--accent-text, var(--accent-primary))' }}>
            Synthesis
          </span>
          <h2 className="text-xl sm:text-2xl font-bold mt-1" style={{ color: 'var(--text-primary)' }}>
            The Full Picture
          </h2>
          <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
            Proportional consensus distribution across all choices.
          </p>
        </div>

        <FullPictureBar options={data.options || []} totalVotes={data.total_votes ?? 0} />
      </Card>

      {/* Detailed Option Breakdown */}
      <Card className="p-6 sm:p-8 flex flex-col gap-5">
        <h3 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
          Detailed Breakdown
        </h3>

        <div className="flex flex-col gap-4">
          {(data.options || []).map((opt, idx) => {
            const optId = opt.option_id || opt.id || String(idx)
            const votes = opt.votes ?? opt.vote_count ?? 0
            const pct = opt.percentage ?? 0

            return (
              <div
                key={optId}
                className="p-4 rounded-xl border flex flex-col gap-2"
                style={{
                  background: 'var(--surface-elevated)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {opt.text}
                  </span>
                  <div className="flex items-baseline gap-2 tabular">
                    <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {votes.toLocaleString()} votes
                    </span>
                    <span className="font-bold text-sm" style={{ color: 'var(--accent-text, var(--accent-primary))' }}>
                      {pct.toFixed(1)}%
                    </span>
                  </div>
                </div>
                <LiveBar percentage={pct} />
              </div>
            )
          })}
        </div>
      </Card>

      {/* Creator Voter Audit Table */}
      <Card className="p-6 sm:p-8">
        <VoterAuditTable
          voters={data.voters || []}
          isCreator={true}
          showVotersPublicly={data.show_voters ?? false}
        />
      </Card>
    </div>
  )
}
