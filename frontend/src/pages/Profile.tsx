import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { getHistory } from '../api/users'
import { getMyPolls } from '../api/polls'
import { useToast } from '../components/ui/ToastContext'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { PollSettingsModal } from '../components/polls/PollSettingsModal'
import {
  Shield,
  Clock,
  ExternalLink,
  Vote,
  ArrowLeft,
  Settings,
  BarChart3,
  Layers,
} from 'lucide-react'
import type { VoteHistory, Poll } from '../types'

function GoogleIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"/>
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335"/>
    </svg>
  )
}

function GithubIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
      <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
    </svg>
  )
}

export default function Profile() {
  const { user, logout } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()

  const [activeTab, setActiveTab] = useState<'hosted' | 'votes'>('hosted')
  const [createdPolls, setCreatedPolls] = useState<Poll[]>([])
  const [history, setHistory] = useState<VoteHistory[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedPollForEdit, setSelectedPollForEdit] = useState<Poll | null>(null)

  useEffect(() => {
    let isMounted = true
    Promise.all([
      getMyPolls().catch(() => []),
      getHistory().catch(() => []),
    ])
      .then(([polls, hist]) => {
        if (!isMounted) return
        setCreatedPolls(Array.isArray(polls) ? polls : [])
        setHistory(Array.isArray(hist) ? hist : [])
      })
      .catch(err => {
        if (!isMounted) return
        toast(err.message || 'Failed to load profile data', 'error')
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })
    return () => {
      isMounted = false
    }
  }, [toast])

  const renderProviderIcon = (provider?: string) => {
    switch (provider?.toLowerCase()) {
      case 'google':
        return <GoogleIcon />
      case 'github':
        return <GithubIcon />
      case 'shomei':
        return <Shield size={14} className="text-emerald-500" />
      default:
        return <Shield size={14} className="text-amber-500" />
    }
  }

  const handlePollUpdated = (updated: Poll) => {
    setCreatedPolls(prev => prev.map(p => (p.id === updated.id ? updated : p)))
  }

  const handlePollDeleted = (deletedId: string) => {
    setCreatedPolls(prev => prev.filter(p => p.id !== deletedId))
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-20 flex flex-col gap-8">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs font-medium hover:opacity-80 transition-opacity"
        style={{ color: 'var(--text-secondary)' }}
      >
        <ArrowLeft size={14} />
        Back to Consensus
      </Link>

      {/* User Identity Card */}
      <Card notched className="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6 border shadow-md">
        <div className="flex items-center gap-4">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center font-bold text-xl shadow-md shrink-0"
            style={{
              background: 'var(--accent-primary)',
              color: '#FFFFFF',
            }}
          >
            {user?.username ? user.username.charAt(0).toUpperCase() : 'U'}
          </div>

          <div className="flex flex-col gap-1">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
              {user?.username || 'Authenticated Operator'}
            </h1>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {user?.email || 'user@consensus.local'}
            </p>

            <div className="flex items-center gap-2 mt-1">
              <Badge variant="gold">
                {renderProviderIcon(user?.provider)}
                <span>{user?.provider ? user.provider.toUpperCase() : 'OIDC'} Verified</span>
              </Badge>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Link to="/polls/new">
            <Button size="sm" className="gap-1.5 shadow">
              <Vote size={14} />
              Host New Poll
            </Button>
          </Link>
          <Button
            variant="secondary"
            size="sm"
            onClick={async () => {
              await logout()
              navigate('/login')
            }}
          >
            Sign Out
          </Button>
        </div>
      </Card>

      {/* Tab Switcher: Hosted Rooms vs Voting History */}
      <div className="flex flex-col gap-6">
        <div className="flex items-center gap-2 border-b pb-1" style={{ borderColor: 'var(--border-hairline)' }}>
          <button
            onClick={() => setActiveTab('hosted')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-xs font-bold uppercase tracking-wider transition-all border-b-2 ${
              activeTab === 'hosted'
                ? 'border-rose-500 text-rose-500 bg-rose-500/10'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers size={14} />
            <span>Hosted Rooms ({createdPolls.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('votes')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-xs font-bold uppercase tracking-wider transition-all border-b-2 ${
              activeTab === 'votes'
                ? 'border-rose-500 text-rose-500 bg-rose-500/10'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Clock size={14} />
            <span>Voting History ({history.length})</span>
          </button>
        </div>

        {/* ========================================================
            TAB 1: HOSTED ROOMS (Manage created polls & settings)
            ======================================================== */}
        {activeTab === 'hosted' && (
          <div className="flex flex-col gap-4">
            {loading ? (
              <div className="py-12 flex justify-center">
                <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : createdPolls.length === 0 ? (
              <Card className="p-12 text-center flex flex-col items-center gap-3 border shadow-sm">
                <Layers size={32} className="text-slate-400" />
                <h3 className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>
                  No hosted rooms yet
                </h3>
                <p className="text-xs max-w-sm" style={{ color: 'var(--text-secondary)' }}>
                  Create your first real-time poll to begin collecting live quorum consensus.
                </p>
                <Link to="/polls/new" className="mt-2">
                  <Button size="sm">Host a Poll Now</Button>
                </Link>
              </Card>
            ) : (
              <div className="flex flex-col gap-3">
                {createdPolls.map(poll => {
                  const totalVotes = poll.live_tallies
                    ? Object.values(poll.live_tallies).reduce((a: number, b: number) => a + b, 0)
                    : poll.total_votes || 0

                  return (
                    <Card
                      key={poll.id}
                      className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border shadow-sm hover:border-rose-500/40 transition-all"
                    >
                      <div className="flex flex-col gap-1.5 min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                              poll.is_active
                                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                                : 'bg-slate-500/15 text-slate-400 border border-slate-500/20'
                            }`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${poll.is_active ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
                            {poll.is_active ? 'LIVE QUORUM' : 'VOTING PAUSED'}
                          </span>

                          <span className="text-[11px] font-mono opacity-60" style={{ color: 'var(--text-secondary)' }}>
                            #{poll.id.slice(0, 8).toUpperCase()}
                          </span>
                        </div>

                        <h4 className="font-bold text-sm sm:text-base leading-snug truncate" style={{ color: 'var(--text-primary)' }}>
                          {poll.title}
                        </h4>

                        <div className="flex items-center gap-3 text-xs" style={{ color: 'var(--text-secondary)' }}>
                          <span className="font-semibold tabular text-slate-300">
                            {totalVotes.toLocaleString()} {totalVotes === 1 ? 'vote' : 'votes'}
                          </span>
                          <span>•</span>
                          <span>{new Date(poll.created_at).toLocaleDateString()}</span>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex items-center gap-2 shrink-0">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setSelectedPollForEdit(poll)}
                          className="gap-1 text-xs border-rose-500/30 text-rose-500 hover:bg-rose-500/10"
                          title="Open Host Settings & Controls"
                        >
                          <Settings size={13} />
                          <span>Host Controls</span>
                        </Button>

                        <Link to={`/polls/${poll.id}/analytics`}>
                          <Button variant="secondary" size="sm" className="gap-1 text-xs" title="View Analytics">
                            <BarChart3 size={13} />
                            <span>Analytics</span>
                          </Button>
                        </Link>

                        <Link to={`/polls/${poll.id}`}>
                          <Button size="sm" className="gap-1 text-xs">
                            <span>Enter Room</span>
                            <ExternalLink size={12} />
                          </Button>
                        </Link>
                      </div>
                    </Card>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* ========================================================
            TAB 2: VOTING HISTORY (Audit timeline of votes cast)
            ======================================================== */}
        {activeTab === 'votes' && (
          <div className="flex flex-col gap-4">
            {loading ? (
              <div className="py-12 flex justify-center">
                <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : history.length === 0 ? (
              <Card className="p-12 text-center flex flex-col items-center gap-3 border shadow-sm">
                <Vote size={32} className="text-stone-400" />
                <h3 className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>
                  No voting activity yet
                </h3>
                <p className="text-xs max-w-sm" style={{ color: 'var(--text-secondary)' }}>
                  When you participate in polls across Consensus, your participation audit timeline will appear here.
                </p>
                <Link to="/#explore" className="mt-2">
                  <Button size="sm" variant="secondary">
                    Explore Rooms
                  </Button>
                </Link>
              </Card>
            ) : (
              <div className="flex flex-col gap-3">
                {history.map((item, idx) => (
                  <Card
                    key={idx}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-indigo-500/30 transition-colors border shadow-sm"
                  >
                    <div className="flex flex-col gap-1 min-w-0">
                      <span className="text-[11px] font-semibold flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                        <Clock size={12} />
                        {new Date(item.voted_at).toLocaleString()}
                      </span>
                      <h4 className="font-semibold text-sm truncate" style={{ color: 'var(--text-primary)' }}>
                        {item.poll_title}
                      </h4>
                      <div className="text-xs flex items-center gap-1.5 mt-0.5">
                        <span style={{ color: 'var(--text-secondary)' }}>Voted:</span>
                        <strong style={{ color: 'var(--accent-text, var(--accent-primary))' }}>{item.option_text}</strong>
                      </div>
                    </div>

                    <Link to={`/polls/${item.poll_id}`}>
                      <Button variant="secondary" size="sm" className="gap-1.5 shrink-0">
                        <span>View Room</span>
                        <ExternalLink size={12} />
                      </Button>
                    </Link>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Host Control Panel Modal (triggered by "Host Controls" buttons) */}
      {selectedPollForEdit && (
        <PollSettingsModal
          poll={selectedPollForEdit}
          isOpen={Boolean(selectedPollForEdit)}
          onClose={() => setSelectedPollForEdit(null)}
          onUpdated={handlePollUpdated}
          onDeleted={() => {
            handlePollDeleted(selectedPollForEdit.id)
            setSelectedPollForEdit(null)
          }}
        />
      )}
    </div>
  )
}
