import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Card } from '../components/ui/Card'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { Toggle } from '../components/ui/Toggle'
import { useToast } from '../components/ui/ToastContext'
import { createPoll } from '../api/polls'
import { RoomSharePass } from '../components/polls/RoomSharePass'
import {
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  GripVertical,
  Cpu,
  Radio,
  Clock,
  Eye,
  Check,
} from 'lucide-react'

export default function CreatePoll() {
  const navigate = useNavigate()
  const { toast } = useToast()

  // Form State
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [options, setOptions] = useState<string[]>([
    'Server-Sent Events (SSE) with rAF Batching',
    'Bidirectional WebSockets with Channel Multiplexing',
  ])
  const [allowMultiple, setAllowMultiple] = useState(false)
  const [authRequired, setAuthRequired] = useState(false)
  const [showVoters, setShowVoters] = useState(false)
  const [startsAt, setStartsAt] = useState('')
  const [expiresAt, setExpiresAt] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  // Simulator Test State (For the Live Voter Simulator preview)
  const [simulatedSelected, setSimulatedSelected] = useState<string | null>(null)

  const handleAddOption = () => {
    if (options.length >= 50) {
      toast('Maximum 50 options allowed.', 'error')
      return
    }
    setOptions([...options, ''])
  }

  const handleRemoveOption = (index: number) => {
    if (options.length <= 2) {
      toast('A poll requires at least 2 options.', 'error')
      return
    }
    setOptions(options.filter((_, i) => i !== index))
  }

  const handleMoveOption = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1
    if (targetIndex < 0 || targetIndex >= options.length) return
    const updated = [...options]
    const temp = updated[index]
    updated[index] = updated[targetIndex]
    updated[targetIndex] = temp
    setOptions(updated)
  }

  const handleOptionChange = (index: number, value: string) => {
    const updated = [...options]
    updated[index] = value
    setOptions(updated)
  }

  const validate = () => {
    const errs: Record<string, string> = {}
    if (!title.trim()) {
      errs.title = 'Poll title is required'
    }
    const cleanOptions = options.map(o => o.trim()).filter(Boolean)
    if (cleanOptions.length < 2) {
      errs.options = 'Please provide at least 2 valid options'
    }
    if (startsAt && expiresAt && new Date(expiresAt) <= new Date(startsAt)) {
      errs.expiresAt = 'Expiration time must be after start time'
    }
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return

    setIsSubmitting(true)
    try {
      const cleanOptions = options.map(o => ({ text: o.trim() })).filter(o => o.text.length > 0)
      const poll = await createPoll({
        title: title.trim(),
        description: description.trim() || undefined,
        options: cleanOptions,
        allow_multiple: allowMultiple,
        auth_required: authRequired,
        show_voters: showVoters,
        starts_at: startsAt ? new Date(startsAt).toISOString() : undefined,
        expires_at: expiresAt ? new Date(expiresAt).toISOString() : undefined,
      })
      toast('Consensus room created successfully!', 'success')
      // Redirect with ?created=1 to trigger automatic RoomSharePass QR popup
      navigate(`/polls/${poll.id}?created=1`)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to create poll'
      toast(message, 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Dynamic Engine Mode Readout
  const engineMode = allowMultiple ? 'Multi-Select Accumulator' : 'Single-Choice Atomic Swap'
  const identityPolicy = authRequired ? 'OAuth Authenticated Only' : 'Guest Fingerprint + OAuth'
  const broadcastPolicy = 'Native 60fps SSE Stream'
  const schedulePolicy = expiresAt ? 'Time-Gated Countdown' : 'Open-Ended Streaming'

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-28">
      {/* Top Breadcrumb */}
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-xs font-medium hover:opacity-80 transition-opacity"
          style={{ color: 'var(--text-secondary)' }}
        >
          <ArrowLeft size={14} />
          Back to Rooms
        </button>

        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold"
          style={{ background: 'var(--accent-soft)', color: 'var(--accent-text, var(--accent-primary))' }}>
          <Radio size={12} className="animate-pulse" />
          <span>Flight Deck · 3-Bay Poll Builder</span>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        {/* ========================================================
            DESKTOP 3-BAY FLIGHT DECK GRID
            lg:grid-cols-[280px_minmax(0,1fr)_320px]
            ======================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-[280px_minmax(0,1fr)_320px] gap-6 items-start">

          {/* ======================================================
              LEFT WING: Governance & Telemetry Panel (Sticky Console)
              ====================================================== */}
          <div className="lg:sticky lg:top-24 flex flex-col gap-4">
            <Card notched className="p-5 flex flex-col gap-5 border shadow-md">
              <div className="flex items-center gap-2 border-b pb-3" style={{ borderColor: 'var(--border-hairline)' }}>
                <Cpu size={16} style={{ color: 'var(--accent-text, var(--accent-primary))' }} />
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-primary)' }}>
                    Governance Engine
                  </h3>
                  <span className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                    Telemetry & Access Policies
                  </span>
                </div>
              </div>

              {/* Engine Mode Readout */}
              <div
                className="p-3 rounded-xl border flex flex-col gap-2 text-xs"
                style={{ background: 'var(--surface-sunken)', borderColor: 'var(--border-hairline)' }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase font-bold tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                    Active Ingestion
                  </span>
                  <span className="flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                    Redis Atomic
                  </span>
                </div>
                <div className="font-semibold text-xs leading-snug" style={{ color: 'var(--text-primary)' }}>
                  {engineMode}
                </div>
                <div className="text-[11px] font-mono leading-tight opacity-75" style={{ color: 'var(--text-secondary)' }}>
                  • {identityPolicy}
                  <br />
                  • {broadcastPolicy}
                  <br />
                  • {schedulePolicy}
                </div>
              </div>

              {/* Toggles */}
              <div className="flex flex-col gap-4 pt-1">
                {/* Allow Multiple */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-col">
                    <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                      Multi-Selection
                    </span>
                    <span className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                      Allow choosing multiple options
                    </span>
                  </div>
                  <Toggle checked={allowMultiple} onChange={setAllowMultiple} />
                </div>

                {/* Auth Required */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-col">
                    <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                      Require Sign-In
                    </span>
                    <span className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                      Disallow guest voting
                    </span>
                  </div>
                  <Toggle checked={authRequired} onChange={setAuthRequired} />
                </div>

                {/* Show Voters */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-col">
                    <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                      Public Audit Trail
                    </span>
                    <span className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                      Publish voter usernames
                    </span>
                  </div>
                  <Toggle checked={showVoters} onChange={setShowVoters} />
                </div>
              </div>

              {/* Schedule Controls */}
              <div className="border-t pt-4 flex flex-col gap-3" style={{ borderColor: 'var(--border-hairline)' }}>
                <span className="text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                  <Clock size={12} />
                  Time Windows
                </span>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    Starts At (Optional)
                  </label>
                  <input
                    type="datetime-local"
                    value={startsAt}
                    onChange={e => setStartsAt(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border outline-none font-mono"
                    style={{ background: 'var(--surface-elevated)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    Expires At (Optional)
                  </label>
                  <input
                    type="datetime-local"
                    value={expiresAt}
                    onChange={e => setExpiresAt(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border outline-none font-mono"
                    style={{ background: 'var(--surface-elevated)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
                  />
                  {errors.expiresAt && (
                    <span className="text-[10px] text-rose-500 font-medium">{errors.expiresAt}</span>
                  )}
                </div>
              </div>
            </Card>
          </div>

          {/* ======================================================
              CENTER CONSOLE: Ballot Assembly
              ====================================================== */}
          <div className="flex flex-col gap-6">
            <Card notched className="p-6 sm:p-8 flex flex-col gap-8 border shadow-xl">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--accent-text, var(--accent-primary))' }}>
                  Ballot Assembly Console
                </span>
                <h1 className="text-2xl sm:text-3xl font-extrabold mt-1 tracking-tight" style={{ color: 'var(--text-primary)' }}>
                  Author New Consensus Room
                </h1>
                <p className="text-xs sm:text-sm mt-1 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  Design choices and questions. Voters join instantly via QR, shortcode, or direct link.
                </p>
              </div>

              {/* Title & Description */}
              <div className="flex flex-col gap-5">
                <Input
                  autoFocus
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
                    rows={3}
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

              {/* Options Builder with Puzzle-Tab Grip Handles */}
              <div className="flex flex-col gap-4 border-t pt-6" style={{ borderColor: 'var(--border-hairline)' }}>
                <div className="flex items-center justify-between">
                  <div className="flex flex-col">
                    <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-primary)' }}>
                      Voting Choices ({options.length}/50) *
                    </span>
                    <span className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                      Drag / reorder options or adjust choices
                    </span>
                  </div>
                  {errors.options && (
                    <span className="text-xs font-medium text-rose-500">{errors.options}</span>
                  )}
                </div>

                <div className="flex flex-col gap-3">
                  {options.map((option, index) => (
                    <div
                      key={index}
                      className="group relative flex items-center gap-2 p-2 rounded-xl border transition-all duration-150 hover:border-rose-500/40"
                      style={{
                        background: 'var(--surface-elevated)',
                        borderColor: 'var(--border-hairline)',
                      }}
                    >
                      {/* Left Puzzle Tab Grip Notch */}
                      <div
                        className="p-1 rounded cursor-grab active:cursor-grabbing text-slate-400 group-hover:text-rose-500 transition-colors"
                        title="Reorder option"
                      >
                        <GripVertical size={16} />
                      </div>

                      {/* Option Hotkey Pill */}
                      <div
                        className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-mono font-semibold border shrink-0"
                        style={{
                          background: 'var(--surface-sunken)',
                          borderColor: 'var(--border-hairline)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        {index + 1}
                      </div>

                      {/* Text Input */}
                      <input
                        type="text"
                        placeholder={`Option ${index + 1}`}
                        value={option}
                        onChange={e => handleOptionChange(index, e.target.value)}
                        className="w-full bg-transparent text-sm font-medium outline-none px-2 py-1"
                        style={{ color: 'var(--text-primary)' }}
                      />

                      {/* Move Up / Down Buttons */}
                      <div className="flex items-center gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
                        <button
                          type="button"
                          onClick={() => handleMoveOption(index, 'up')}
                          disabled={index === 0}
                          className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-30 transition-colors"
                          title="Move Up"
                        >
                          <ArrowUp size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveOption(index, 'down')}
                          disabled={index === options.length - 1}
                          className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-30 transition-colors"
                          title="Move Down"
                        >
                          <ArrowDown size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveOption(index)}
                          disabled={options.length <= 2}
                          className="p-1 rounded hover:bg-rose-500/10 text-rose-500 disabled:opacity-30 transition-colors ml-1"
                          title="Delete Option"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleAddOption}
                  className="gap-2 w-full justify-center border-dashed py-2.5 mt-1"
                >
                  <Plus size={14} />
                  <span>Add Another Choice</span>
                </Button>
              </div>

              {/* Submit Button */}
              <div className="flex items-center justify-between border-t pt-6" style={{ borderColor: 'var(--border-hairline)' }}>
                <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  SSE room activates on publish
                </span>
                <Button
                  type="submit"
                  size="lg"
                  isLoading={isSubmitting}
                  className="min-w-[180px] shadow-lg shadow-rose-900/20"
                >
                  Publish Consensus Room
                </Button>
              </div>
            </Card>
          </div>

          {/* ======================================================
              RIGHT WING: Live Voter Simulator + Pre-Flight Room Pass
              ====================================================== */}
          <div className="lg:sticky lg:top-24 flex flex-col gap-6">
            {/* Live Voter Simulator */}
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

              {/* Simulated Ballot Card */}
              <div
                className="p-4 rounded-xl border flex flex-col gap-3 shadow-inner"
                style={{ background: 'var(--surface-sunken)', borderColor: 'var(--border-hairline)' }}
              >
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] uppercase font-bold tracking-wider" style={{ color: 'var(--accent-text, var(--accent-primary))' }}>
                    Preview
                  </span>
                  <h4 className="font-bold text-sm leading-snug" style={{ color: 'var(--text-primary)' }}>
                    {title.trim() || 'Untitled Consensus Room'}
                  </h4>
                  {description.trim() && (
                    <p className="text-xs line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
                      {description}
                    </p>
                  )}
                </div>

                {/* Simulated Options List */}
                <div className="flex flex-col gap-2 pt-1">
                  {options
                    .filter(opt => opt.trim().length > 0)
                    .slice(0, 5)
                    .map((opt, i) => {
                      const isChosen = simulatedSelected === opt
                      return (
                        <div
                          key={i}
                          onClick={() => setSimulatedSelected(opt)}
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
                            <span className="truncate">{opt}</span>
                          </div>
                          <span className="text-[10px] font-mono tabular opacity-60">
                            {isChosen ? '100%' : '0%'}
                          </span>
                        </div>
                      )
                    })}
                </div>
              </div>
            </Card>

            {/* Pre-Flight Room Pass Preview */}
            <RoomSharePass
              pollId="PREFLIGHT-ROOM"
              pollTitle={title.trim() || 'Your Consensus Room'}
              totalVotes={0}
              isInline
            />
          </div>

        </div>
      </form>
    </div>
  )
}
