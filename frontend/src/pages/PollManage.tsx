import React, { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { Card } from '../components/ui/Card'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { useToast } from '../components/ui/ToastContext'
import { useAuth } from '../hooks/useAuth'
import { getPoll, updatePoll, deletePoll } from '../api/polls'
import { RoomSharePass } from '../components/polls/RoomSharePass'
import {
  ArrowLeft,
  Cpu,
  Radio,
  Clock,
  Eye,
  Check,
  ShieldCheck,
  Users,
  Lock,
  ExternalLink,
  Trash2,
  AlertTriangle,
  Play,
  Square,
  Save,
} from 'lucide-react'
import type { Poll } from '../types'

// Format ISO string to datetime-local input string: YYYY-MM-DDTHH:mm
function toLocalInput(iso?: string | null): string {
  if (!iso) return ''
  try {
    const d = new Date(iso)
    if (isNaN(d.getTime())) return ''
    const pad = (n: number) => n.toString().padStart(2, '0')
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
  } catch {
    return ''
  }
}

export default function PollManage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { toast } = useToast()

  const [poll, setPoll] = useState<Poll | null>(null)
  const [loading, setLoading] = useState(true)

  // Form State
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [isActive, setIsActive] = useState(true)
  const [authRequired, setAuthRequired] = useState(false)
  const [showVoters, setShowVoters] = useState(false)
  const [startsAt, setStartsAt] = useState('')
  const [expiresAt, setExpiresAt] = useState('')

  const [isSaving, setIsSaving] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  // Simulator test selection
  const [simulatedSelected, setSimulatedSelected] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    let isMounted = true

    async function fetchPoll() {
      try {
        setLoading(true)
        const data = await getPoll(id!)
        if (!isMounted) return

        // Verify creator permission
        if (user && data.creator_id !== user.id) {
          toast('Access restricted: Only the poll creator can access host controls.', 'error')
          navigate(`/polls/${id}`)
          return
        }

        setPoll(data)
        setTitle(data.title)
        setDescription(data.description || '')
        setIsActive(data.is_active)
        setAuthRequired(data.auth_required)
        setShowVoters(data.show_voters)
        setStartsAt(toLocalInput(data.starts_at))
        setExpiresAt(toLocalInput(data.expires_at))
      } catch (err: unknown) {
        if (!isMounted) return
        const msg = err instanceof Error ? err.message : 'Failed to load poll for editing'
        toast(msg, 'error')
        navigate('/profile')
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    fetchPoll()
    return () => {
      isMounted = false
    }
  }, [id, user, navigate, toast])

  const validate = () => {
    const errs: Record<string, string> = {}
    if (!title.trim()) {
      errs.title = 'Room title cannot be empty'
    }
    if (startsAt && expiresAt && new Date(expiresAt) <= new Date(startsAt)) {
      errs.expiresAt = 'Expiration time must be after start time'
    }
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!poll || !validate()) return

    setIsSaving(true)
    try {
      const updated = await updatePoll(poll.id, {
        title: title.trim(),
        description: description.trim() || undefined,
        is_active: isActive,
        auth_required: authRequired,
        show_voters: showVoters,
        starts_at: startsAt ? new Date(startsAt).toISOString() : undefined,
        expires_at: expiresAt ? new Date(expiresAt).toISOString() : undefined,
        clear_starts_at: !startsAt && !!poll.starts_at,
        clear_expires_at: !expiresAt && !!poll.expires_at,
      })
      setPoll(updated)
      toast('Consensus room settings saved successfully!', 'success')
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update poll'
      toast(msg, 'error')
    } finally {
      setIsSaving(false)
    }
  }

  const handleToggleActive = async () => {
    if (!poll) return
    const nextState = !isActive
    setIsActive(nextState)
    try {
      const updated = await updatePoll(poll.id, { is_active: nextState })
      setPoll(updated)
      toast(nextState ? 'Consensus room is now OPEN for voting.' : 'Consensus room is now PAUSED (CLOSED).', 'info')
    } catch (err: unknown) {
      setIsActive(!nextState)
      const msg = err instanceof Error ? err.message : 'Failed to change voting status'
      toast(msg, 'error')
    }
  }

  const handleDelete = async () => {
    if (!poll) return
    setIsDeleting(true)
    try {
      await deletePoll(poll.id)
      toast('Consensus room permanently deleted.', 'info')
      navigate('/profile')
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to delete poll'
      toast(msg, 'error')
      setIsDeleting(false)
      setConfirmDelete(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-rose-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!poll) return null

  // Calculate live total votes
  const totalVotes = poll.live_tallies
    ? Object.values(poll.live_tallies).reduce((a: number, b: number) => a + b, 0)
    : poll.total_votes || 0

  // Dynamic Telemetry Readout
  const engineMode = poll.allow_multiple ? 'Multi-Select Accumulator' : 'Single-Choice Atomic Swap'
  const identityPolicy = authRequired ? 'OAuth Authenticated Only' : 'Guest Fingerprint + OAuth'
  const broadcastPolicy = 'Native 60fps SSE Stream'
  const schedulePolicy = expiresAt ? 'Time-Gated Countdown' : 'Open-Ended Streaming'

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-28">
      {/* Top Breadcrumb & Status Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-3">
          <Link
            to={`/polls/${poll.id}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium hover:opacity-80 transition-opacity"
            style={{ color: 'var(--text-secondary)' }}
          >
            <ArrowLeft size={14} />
            Back to Live Room
          </Link>
          <span className="text-xs opacity-40">/</span>
          <Link
            to="/profile"
            className="text-xs font-medium hover:opacity-80 transition-opacity"
            style={{ color: 'var(--text-secondary)' }}
          >
            Hosted Rooms
          </Link>
        </div>

        <div className="flex items-center gap-2.5">
          <div
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold"
            style={{ background: 'var(--accent-soft)', color: 'var(--accent-text, var(--accent-primary))' }}
          >
            <Radio size={12} className={isActive ? 'animate-pulse' : ''} />
            <span>Flight Deck · Consensus Host Cockpit</span>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono font-bold border ${
              isActive
                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                : 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${isActive ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
            {isActive ? 'VOTING OPEN' : 'VOTING PAUSED'}
          </span>
        </div>
      </div>

      <form onSubmit={handleSave}>
        {/* ========================================================
            DESKTOP VIEW: 3-BAY BALANCED FLIGHT DECK (lg:grid)
            lg:grid-cols-[340px_minmax(0,1fr)_330px]
            ======================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-[340px_minmax(0,1fr)_330px] gap-6 items-start">

          {/* ======================================================
              LEFT WING: Governance Engine & Cockpit Controls
              ====================================================== */}
          <div className="lg:sticky lg:top-24 flex flex-col gap-4">
            <Card notched className="p-6 flex flex-col gap-5 border shadow-md">
              <div className="flex items-center gap-2.5 border-b pb-3.5" style={{ borderColor: 'var(--border-hairline)' }}>
                <Cpu size={18} style={{ color: 'var(--accent-text, var(--accent-primary))' }} />
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-primary)' }}>
                    Governance Engine
                  </h3>
                  <span className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                    Host Telemetry & Access Policies
                  </span>
                </div>
              </div>

              {/* Active Ingestion Telemetry Box with Live Open/Close Button */}
              <div
                className="p-4 rounded-xl border flex flex-col gap-3 text-xs"
                style={{ background: 'var(--surface-sunken)', borderColor: 'var(--border-hairline)' }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] uppercase font-bold tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                    Active Ingestion
                  </span>
                  <span
                    className={`flex items-center gap-1.5 text-xs font-semibold ${
                      isActive ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-500'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${isActive ? 'bg-emerald-500 animate-ping' : 'bg-amber-500'}`} />
                    {isActive ? 'Live Stream Active' : 'Ingestion Suspended'}
                  </span>
                </div>

                <div className="font-semibold text-sm leading-snug" style={{ color: 'var(--text-primary)' }}>
                  {engineMode}
                </div>

                <div className="text-xs font-mono leading-relaxed opacity-85" style={{ color: 'var(--text-secondary)' }}>
                  • {identityPolicy}
                  <br />
                  • {broadcastPolicy}
                  <br />
                  • {schedulePolicy}
                </div>

                {/* Instant Open / Close Ingestion Button */}
                <button
                  type="button"
                  onClick={handleToggleActive}
                  className={`mt-1 w-full py-2.5 px-3 rounded-lg border text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-sm ${
                    isActive
                      ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30 hover:bg-amber-500/20'
                      : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20'
                  }`}
                >
                  {isActive ? (
                    <>
                      <Square size={13} className="fill-current" />
                      <span>Pause Voting (Close Room)</span>
                    </>
                  ) : (
                    <>
                      <Play size={13} className="fill-current" />
                      <span>Resume Voting (Open Room)</span>
                    </>
                  )}
                </button>
              </div>

              {/* Novel Illuminated Pilot / Beacon Tiles */}
              <div className="flex flex-col gap-3 pt-1">
                {/* 1. Multi-Selection Tile (LOCKED AFTER CREATION) */}
                <div
                  className="w-full p-4 rounded-xl border text-left select-none flex flex-col gap-2 relative opacity-75 cursor-not-allowed"
                  style={{
                    background: 'var(--surface-sunken)',
                    borderColor: 'var(--border-hairline)',
                  }}
                  title="Multi-choice setting is locked to preserve ballot ledger integrity"
                >
                  <div className="flex items-center justify-between w-full">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg flex items-center justify-center border text-slate-400 border-slate-500/20">
                        <Lock size={14} />
                      </div>
                      <span className="text-xs font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
                        Multi-Selection
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[10px] font-mono font-bold tracking-wider uppercase px-1.5 py-0.5 rounded bg-slate-500/15 text-slate-400">
                        LOCKED
                      </span>
                    </div>
                  </div>
                  <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {poll.allow_multiple
                      ? 'Accumulator: Voters can pick several choices. (Locked once published)'
                      : 'Atomic: Instant single-choice swap. (Locked once published)'}
                  </p>
                </div>

                {/* 2. Voter Sign-In Guard Tile (Toggleable) */}
                <button
                  type="button"
                  onClick={() => setAuthRequired(!authRequired)}
                  className={`group w-full p-4 rounded-xl border text-left transition-all duration-200 select-none flex flex-col gap-2 relative overflow-hidden ${
                    authRequired
                      ? 'shadow-md border-rose-500'
                      : 'opacity-85 hover:opacity-100 hover:border-slate-400 dark:hover:border-slate-600'
                  }`}
                  style={{
                    background: authRequired ? 'var(--accent-soft)' : 'var(--surface-sunken)',
                    borderColor: authRequired ? 'var(--accent-primary)' : 'var(--border-hairline)',
                  }}
                >
                  <div className="flex items-center justify-between w-full">
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center border transition-all ${
                          authRequired ? 'text-white border-rose-400' : 'text-slate-400 border-slate-500/20'
                        }`}
                        style={{
                          background: authRequired ? 'var(--accent-primary)' : 'transparent',
                        }}
                      >
                        <ShieldCheck size={14} />
                      </div>
                      <span className="text-xs font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
                        Voter Authentication
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={`w-2 h-2 rounded-full transition-all ${
                          authRequired ? 'bg-rose-500 shadow-[0_0_8px_#F66151] animate-pulse' : 'bg-slate-400/40'
                        }`}
                      />
                      <span
                        className={`text-[10px] font-mono font-bold tracking-wider uppercase transition-colors ${
                          authRequired ? 'text-rose-500 dark:text-rose-400' : 'text-slate-400'
                        }`}
                      >
                        {authRequired ? 'OAUTH REQ' : 'OPEN GUEST'}
                      </span>
                    </div>
                  </div>
                  <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {authRequired
                      ? 'Verified: Requires OAuth sign-in before votes can be cast.'
                      : 'Open Quorum: Instant guest voting via fingerprinting.'}
                  </p>
                </button>

                {/* 3. Public Voter Audit Trail Tile (Toggleable) */}
                <button
                  type="button"
                  onClick={() => setShowVoters(!showVoters)}
                  className={`group w-full p-4 rounded-xl border text-left transition-all duration-200 select-none flex flex-col gap-2 relative overflow-hidden ${
                    showVoters
                      ? 'shadow-md border-rose-500'
                      : 'opacity-85 hover:opacity-100 hover:border-slate-400 dark:hover:border-slate-600'
                  }`}
                  style={{
                    background: showVoters ? 'var(--accent-soft)' : 'var(--surface-sunken)',
                    borderColor: showVoters ? 'var(--accent-primary)' : 'var(--border-hairline)',
                  }}
                >
                  <div className="flex items-center justify-between w-full">
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center border transition-all ${
                          showVoters ? 'text-white border-rose-400' : 'text-slate-400 border-slate-500/20'
                        }`}
                        style={{
                          background: showVoters ? 'var(--accent-primary)' : 'transparent',
                        }}
                      >
                        <Users size={14} />
                      </div>
                      <span className="text-xs font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
                        Public Audit Trail
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={`w-2 h-2 rounded-full transition-all ${
                          showVoters ? 'bg-rose-500 shadow-[0_0_8px_#F66151] animate-pulse' : 'bg-slate-400/40'
                        }`}
                      />
                      <span
                        className={`text-[10px] font-mono font-bold tracking-wider uppercase transition-colors ${
                          showVoters ? 'text-rose-500 dark:text-rose-400' : 'text-slate-400'
                        }`}
                      >
                        {showVoters ? 'PUBLIC' : 'ANONYMOUS'}
                      </span>
                    </div>
                  </div>
                  <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {showVoters
                      ? 'Transparent: Voter usernames visible on live audit roster.'
                      : 'Secret Ballot: Total votes only; voter identities kept private.'}
                  </p>
                </button>
              </div>

              {/* Schedule Controls: BOTH Starts At and Expires At */}
              <div className="border-t pt-4 flex flex-col gap-3.5" style={{ borderColor: 'var(--border-hairline)' }}>
                <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                  <Clock size={13} />
                  Time Windows
                </span>

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      Starts At (Optional)
                    </label>
                    {startsAt && (
                      <button
                        type="button"
                        onClick={() => setStartsAt('')}
                        className="text-[10px] text-rose-500 hover:underline font-mono"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <input
                    type="datetime-local"
                    value={startsAt}
                    onChange={e => setStartsAt(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border outline-none font-mono"
                    style={{ background: 'var(--surface-elevated)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      Expires At (Optional)
                    </label>
                    {expiresAt && (
                      <button
                        type="button"
                        onClick={() => setExpiresAt('')}
                        className="text-[10px] text-rose-500 hover:underline font-mono"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <input
                    type="datetime-local"
                    value={expiresAt}
                    onChange={e => setExpiresAt(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border outline-none font-mono"
                    style={{ background: 'var(--surface-elevated)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
                  />
                  {errors.expiresAt && (
                    <span className="text-xs text-rose-500 font-medium">{errors.expiresAt}</span>
                  )}
                </div>
              </div>

              {/* Danger Zone: Permanent Deletion */}
              <div
                className="border-t pt-4 p-3.5 rounded-xl border border-rose-500/20 bg-rose-500/5 flex flex-col gap-2.5"
              >
                <div className="flex items-center gap-1.5 text-rose-500 font-bold text-xs uppercase tracking-wider">
                  <AlertTriangle size={13} />
                  <span>Danger Zone</span>
                </div>
                <p className="text-[11px] leading-relaxed text-rose-600 dark:text-rose-400">
                  Permanently erase this room and purge all active Redis streaming keys.
                </p>

                {confirmDelete ? (
                  <div className="flex flex-col gap-2 mt-1">
                    <p className="text-xs font-bold text-rose-600 dark:text-rose-400">
                      Are you absolutely sure? This cannot be undone.
                    </p>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="danger"
                        size="sm"
                        onClick={handleDelete}
                        disabled={isDeleting}
                        className="flex-1 text-xs"
                      >
                        {isDeleting ? 'Deleting...' : 'Confirm Delete'}
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => setConfirmDelete(false)}
                        className="text-xs"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="mt-1 w-full py-2 px-3 rounded-lg border border-rose-500/30 text-rose-500 hover:bg-rose-500/10 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Trash2 size={13} />
                    <span>Delete Consensus Room</span>
                  </button>
                )}
              </div>
            </Card>
          </div>

          {/* ======================================================
              CENTER CONSOLE: Ballot Assembly & Host Editing
              ====================================================== */}
          <div className="flex flex-col gap-6">
            <Card notched className="p-6 sm:p-8 flex flex-col gap-8 border shadow-xl">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--accent-text, var(--accent-primary))' }}>
                  Consensus Room Cockpit
                </span>
                <h1 className="text-2xl sm:text-3xl font-extrabold mt-1 tracking-tight" style={{ color: 'var(--text-primary)' }}>
                  Manage Consensus Room
                </h1>
                <p className="text-xs sm:text-sm mt-1 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  Update briefing, adjust live policies, or track quorum participation.
                </p>
              </div>

              {/* Title & Description */}
              <div className="flex flex-col gap-5">
                <Input
                  label="Room Title *"
                  placeholder="e.g. Which consensus mechanism should we deploy in Q3?"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  error={errors.title}
                  className="font-medium text-base"
                />

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold tracking-wide uppercase" style={{ color: 'var(--text-secondary)' }}>
                    Description / Voter Briefing (Optional)
                  </label>
                  <textarea
                    rows={4}
                    placeholder="Provide additional background, context, or links for participants..."
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg outline-none transition-all duration-150 border focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                    style={{
                      background: 'var(--surface-elevated)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
              </div>

              {/* Voting Choices Status View */}
              <div className="flex flex-col gap-4 border-t pt-6" style={{ borderColor: 'var(--border-hairline)' }}>
                <div className="flex items-center justify-between">
                  <div className="flex flex-col">
                    <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-primary)' }}>
                      Registered Voting Choices ({poll.options.length})
                    </span>
                    <span className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                      Choices are locked to preserve live tally quorum consistency
                    </span>
                  </div>
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-500/15 text-slate-400 font-semibold">
                    {totalVotes} total votes
                  </span>
                </div>

                <div className="flex flex-col gap-2.5">
                  {poll.options.map((option, idx) => {
                    const votes = (poll.live_tallies && poll.live_tallies[option.id]) ?? option.vote_count ?? 0
                    const pct = totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0

                    return (
                      <div
                        key={option.id}
                        className="p-3.5 rounded-xl border flex items-center justify-between gap-3 shadow-sm"
                        style={{
                          background: 'var(--surface-elevated)',
                          borderColor: 'var(--border-hairline)',
                        }}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold font-mono shrink-0"
                            style={{
                              background: 'var(--accent-soft)',
                              color: 'var(--accent-text, var(--accent-primary))',
                            }}
                          >
                            {idx + 1}
                          </span>
                          <span className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                            {option.text}
                          </span>
                        </div>

                        <div className="flex items-center gap-3 shrink-0 font-mono text-xs">
                          <span style={{ color: 'var(--text-secondary)' }}>{votes} votes</span>
                          <span
                            className="px-2 py-0.5 rounded font-bold"
                            style={{
                              background: 'var(--accent-soft)',
                              color: 'var(--accent-text, var(--accent-primary))',
                            }}
                          >
                            {pct}%
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Bottom Action Bar */}
              <div className="border-t pt-6 flex flex-col sm:flex-row items-center justify-between gap-4" style={{ borderColor: 'var(--border-hairline)' }}>
                <Link
                  to={`/polls/${poll.id}`}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border text-xs font-semibold hover:opacity-80 transition-opacity"
                  style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
                >
                  <ExternalLink size={14} />
                  <span>Open Live Voter View</span>
                </Link>

                <Button
                  type="submit"
                  size="lg"
                  disabled={isSaving}
                  className="w-full sm:w-auto min-w-[200px] shadow-lg shadow-rose-500/20"
                >
                  {isSaving ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Saving Changes...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <Save size={16} />
                      Save Host Changes
                    </span>
                  )}
                </Button>
              </div>
            </Card>
          </div>

          {/* ======================================================
              RIGHT WING: Live Voter Simulator + Real Consensus Room Pass
              ====================================================== */}
          <div className="lg:sticky lg:top-24 flex flex-col gap-6">

            {/* 1. Live Voter Simulator */}
            <Card notched className="p-5 flex flex-col gap-4 border shadow-md">
              <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--border-hairline)' }}>
                <div className="flex items-center gap-2">
                  <Eye size={16} style={{ color: 'var(--accent-text, var(--accent-primary))' }} />
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-primary)' }}>
                      Live Voter Simulator
                    </h3>
                    <span className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                      Real-time participant preview
                    </span>
                  </div>
                </div>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-semibold">
                  INTERACTIVE
                </span>
              </div>

              <div
                className="p-4 rounded-xl border flex flex-col gap-3 shadow-inner"
                style={{ background: 'var(--surface-sunken)', borderColor: 'var(--border-hairline)' }}
              >
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] uppercase font-bold tracking-wider" style={{ color: 'var(--accent-text, var(--accent-primary))' }}>
                    Preview
                  </span>
                  <h4 className="font-bold text-sm leading-snug" style={{ color: 'var(--text-primary)' }}>
                    {title.trim() || 'Consensus Room'}
                  </h4>
                  {description.trim() && (
                    <p className="text-xs line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
                      {description}
                    </p>
                  )}
                </div>

                {/* Simulated Options List */}
                <div className="flex flex-col gap-2 pt-1">
                  {poll.options.slice(0, 5).map((opt, i) => {
                    const isChosen = simulatedSelected === opt.id
                    return (
                      <div
                        key={opt.id}
                        onClick={() => setSimulatedSelected(opt.id)}
                        className="relative p-2.5 rounded-lg border text-xs cursor-pointer transition-all flex items-center justify-between gap-2"
                        style={{
                          background: isChosen ? 'var(--accent-soft)' : 'var(--surface-elevated)',
                          borderColor: isChosen ? 'var(--accent-primary)' : 'var(--border-hairline)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <div
                            className="w-4 h-4 rounded-full flex items-center justify-center text-[9px] border font-mono shrink-0"
                            style={{
                              background: isChosen ? 'var(--accent-primary)' : 'transparent',
                              borderColor: isChosen ? 'var(--accent-primary)' : 'var(--border-hairline)',
                              color: isChosen ? '#FFFFFF' : 'var(--text-secondary)',
                            }}
                          >
                            {isChosen ? <Check size={10} strokeWidth={3} /> : i + 1}
                          </div>
                          <span className="truncate">{opt.text}</span>
                        </div>
                        <span className="text-[10px] font-mono tabular opacity-60">
                          {isChosen ? 'Selected' : ''}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            </Card>

            {/* 2. REAL Active Consensus Room Pass (QR, Copy Link, Projector Mode) */}
            <Card notched className="p-5 border shadow-md flex flex-col gap-3">
              <RoomSharePass
                pollId={poll.id}
                pollTitle={poll.title}
                totalVotes={totalVotes}
                isInline={true}
                isPreflight={false}
              />
            </Card>

          </div>
        </div>
      </form>
    </div>
  )
}
