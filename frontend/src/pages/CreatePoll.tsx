import React, { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Card } from '../components/ui/Card'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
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
  Layers,
  ShieldCheck,
  Users,
} from 'lucide-react'

export default function CreatePoll() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { toast } = useToast()

  const prefillTitle = searchParams.get('title') || ''
  const prefillOptionsRaw = searchParams.get('options')
  const initialOptions = prefillOptionsRaw
    ? prefillOptionsRaw.split('||').map(o => o.trim()).filter(Boolean)
    : ['Mango', 'Strawberry']

  // Form State
  const [title, setTitle] = useState(prefillTitle)
  const [description, setDescription] = useState('')
  const [options, setOptions] = useState<string[]>(
    initialOptions.length >= 2 ? initialOptions : ['Option 1', 'Option 2']
  )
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

  // Common Reusable Voter Simulator Card
  const renderSimulatorCard = () => (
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
  )

  // Reusable Novel Pilot/Beacon Button Tile
  const renderPilotTile = ({
    title,
    subtitle,
    icon: Icon,
    isActive,
    onToggle,
    activeLabel,
    inactiveLabel,
  }: {
    title: string
    subtitle: string
    icon: React.ElementType
    isActive: boolean
    onToggle: () => void
    activeLabel: string
    inactiveLabel: string
  }) => (
    <button
      type="button"
      onClick={onToggle}
      className={`group w-full p-4 rounded-xl border text-left transition-all duration-200 select-none flex flex-col gap-2 relative overflow-hidden ${
        isActive
          ? 'shadow-md border-rose-500'
          : 'opacity-85 hover:opacity-100 hover:border-slate-400 dark:hover:border-slate-600'
      }`}
      style={{
        background: isActive ? 'var(--accent-soft)' : 'var(--surface-sunken)',
        borderColor: isActive ? 'var(--accent-primary)' : 'var(--border-hairline)',
      }}
    >
      {/* Top Beacon Header */}
      <div className="flex items-center justify-between w-full">
        <div className="flex items-center gap-2">
          <div
            className={`w-7 h-7 rounded-lg flex items-center justify-center border transition-all ${
              isActive ? 'text-white border-rose-400' : 'text-slate-400 border-slate-500/20'
            }`}
            style={{
              background: isActive ? 'var(--accent-primary)' : 'transparent',
            }}
          >
            <Icon size={14} />
          </div>
          <span className="text-xs font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            {title}
          </span>
        </div>

        {/* Illuminated Status Beacon */}
        <div className="flex items-center gap-1.5 shrink-0">
          <span
            className={`w-2 h-2 rounded-full transition-all ${
              isActive
                ? 'bg-rose-500 shadow-[0_0_8px_#F66151] animate-pulse'
                : 'bg-slate-400/40'
            }`}
          />
          <span
            className={`text-[10px] font-mono font-bold tracking-wider uppercase transition-colors ${
              isActive ? 'text-rose-500 dark:text-rose-400' : 'text-slate-400'
            }`}
          >
            {isActive ? activeLabel : inactiveLabel}
          </span>
        </div>
      </div>

      {/* Explanatory Subtitle */}
      <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
        {subtitle}
      </p>
    </button>
  )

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
            DESKTOP VIEW: 3-BAY BALANCED FLIGHT DECK (lg:grid)
            lg:grid-cols-[340px_minmax(0,1fr)_330px]
            ======================================================== */}
        <div className="hidden lg:grid lg:grid-cols-[340px_minmax(0,1fr)_330px] gap-6 items-start">

          {/* ======================================================
              LEFT WING: Governance Control Center (Symmetric Height)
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
                    Tactile Access Policies & Controls
                  </span>
                </div>
              </div>

              {/* Active Ingestion Telemetry Box */}
              <div
                className="p-3.5 rounded-xl border flex flex-col gap-2.5 text-xs"
                style={{ background: 'var(--surface-sunken)', borderColor: 'var(--border-hairline)' }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] uppercase font-bold tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                    Active Ingestion
                  </span>
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                    Redis Atomic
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
              </div>

              {/* Novel Illuminated Pilot / Beacon Tiles (Pressed = Lights Up!) */}
              <div className="flex flex-col gap-3 pt-1">
                {/* 1. Multi-Selection Tile */}
                {renderPilotTile({
                  title: 'Multi-Selection',
                  subtitle: allowMultiple
                    ? 'Accumulator: Voters can pick several choices.'
                    : 'Atomic: Instant single-choice swap.',
                  icon: Layers,
                  isActive: allowMultiple,
                  onToggle: () => setAllowMultiple(!allowMultiple),
                  activeLabel: 'MULTIPLE',
                  inactiveLabel: 'SINGLE',
                })}

                {/* 2. Voter Sign-In Guard Tile */}
                {renderPilotTile({
                  title: 'Voter Authentication',
                  subtitle: authRequired
                    ? 'Verified: Requires OAuth (Google/GitHub/Shomei).'
                    : 'Open Quorum: Instant guest voting via fingerprinting.',
                  icon: ShieldCheck,
                  isActive: authRequired,
                  onToggle: () => setAuthRequired(!authRequired),
                  activeLabel: 'OAUTH REQ',
                  inactiveLabel: 'OPEN GUEST',
                })}

                {/* 3. Public Voter Audit Trail Tile */}
                {renderPilotTile({
                  title: 'Public Audit Trail',
                  subtitle: showVoters
                    ? 'Transparent: Voter roster visible in analytics.'
                    : 'Secret Ballot: Total votes only; voter identities kept private.',
                  icon: Users,
                  isActive: showVoters,
                  onToggle: () => setShowVoters(!showVoters),
                  activeLabel: 'PUBLIC',
                  inactiveLabel: 'ANONYMOUS',
                })}
              </div>

              {/* Schedule Controls */}
              <div className="border-t pt-4 flex flex-col gap-3.5" style={{ borderColor: 'var(--border-hairline)' }}>
                <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                  <Clock size={13} />
                  Time Windows
                </span>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    Starts At (Optional)
                  </label>
                  <input
                    type="datetime-local"
                    value={startsAt}
                    onChange={e => setStartsAt(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border outline-none font-mono"
                    style={{ background: 'var(--surface-elevated)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    Expires At (Optional)
                  </label>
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
            {renderSimulatorCard()}

            {/* Pre-Flight Room Pass Preview (Visually locked until published) */}
            <RoomSharePass
              pollId="PREFLIGHT-ROOM"
              pollTitle={title.trim() || 'Your Consensus Room'}
              totalVotes={0}
              isInline
              isPreflight
            />
          </div>

        </div>

        {/* ========================================================
            MOBILE VIEW: CLEAN STREAMLINED FORM (< lg)
            Simple form flow with live poll preview visible!
            ======================================================== */}
        <div className="block lg:hidden flex flex-col gap-6">
          {/* Main Mobile Form Card */}
          <Card notched className="p-6 flex flex-col gap-6 border shadow-lg">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--accent-text, var(--accent-primary))' }}>
                New Room
              </span>
              <h1 className="text-2xl font-extrabold mt-1 tracking-tight" style={{ color: 'var(--text-primary)' }}>
                Author Consensus Room
              </h1>
            </div>

            {/* Title & Description */}
            <div className="flex flex-col gap-4">
              <Input
                label="Room Title *"
                placeholder="e.g. Which consensus mechanism to deploy?"
                value={title}
                onChange={e => setTitle(e.target.value)}
                error={errors.title}
                className="font-medium text-base"
              />

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold tracking-wide uppercase" style={{ color: 'var(--text-secondary)' }}>
                  Description (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Provide context for voters..."
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg outline-none border"
                  style={{
                    background: 'var(--surface-elevated)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>
            </div>

            {/* Options List */}
            <div className="flex flex-col gap-3 border-t pt-4" style={{ borderColor: 'var(--border-hairline)' }}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-primary)' }}>
                  Choices ({options.length}/50)
                </span>
                {errors.options && (
                  <span className="text-xs text-rose-500">{errors.options}</span>
                )}
              </div>

              {options.map((option, index) => (
                <div
                  key={index}
                  className="flex items-center gap-2 p-2 rounded-lg border"
                  style={{ background: 'var(--surface-elevated)', borderColor: 'var(--border-hairline)' }}
                >
                  <span className="text-xs font-mono opacity-50 px-1">{index + 1}</span>
                  <input
                    type="text"
                    placeholder={`Option ${index + 1}`}
                    value={option}
                    onChange={e => handleOptionChange(index, e.target.value)}
                    className="w-full bg-transparent text-sm font-medium outline-none"
                    style={{ color: 'var(--text-primary)' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveOption(index)}
                    disabled={options.length <= 2}
                    className="p-1 text-rose-500 disabled:opacity-30"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}

              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleAddOption}
                className="w-full gap-1.5 justify-center border-dashed py-2"
              >
                <Plus size={14} />
                <span>Add Choice</span>
              </Button>
            </div>
          </Card>

          {/* Prominent Live Poll Preview Card on Mobile (Visible so voters see what's going on!) */}
          {renderSimulatorCard()}

          {/* Mobile Governance Pilot Controls */}
          <Card notched className="p-5 flex flex-col gap-4 border shadow-sm">
            <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-primary)' }}>
              Room Governance Policies
            </span>

            <div className="flex flex-col gap-2.5">
              {renderPilotTile({
                title: 'Multi-Selection',
                subtitle: allowMultiple ? 'Voters can pick multiple options.' : 'Single-choice instant swap.',
                icon: Layers,
                isActive: allowMultiple,
                onToggle: () => setAllowMultiple(!allowMultiple),
                activeLabel: 'ON',
                inactiveLabel: 'OFF',
              })}

              {renderPilotTile({
                title: 'Require Sign-In',
                subtitle: authRequired ? 'Verified OAuth accounts only.' : 'Guest voting allowed.',
                icon: ShieldCheck,
                isActive: authRequired,
                onToggle: () => setAuthRequired(!authRequired),
                activeLabel: 'ON',
                inactiveLabel: 'OFF',
              })}

              {renderPilotTile({
                title: 'Public Audit Trail',
                subtitle: showVoters ? 'Voter usernames published.' : 'Anonymous secret voting.',
                icon: Users,
                isActive: showVoters,
                onToggle: () => setShowVoters(!showVoters),
                activeLabel: 'ON',
                inactiveLabel: 'OFF',
              })}
            </div>
          </Card>

          {/* Big Publish Action Button */}
          <Button
            type="submit"
            size="lg"
            isLoading={isSubmitting}
            className="w-full py-3.5 shadow-lg shadow-rose-900/20"
          >
            Publish Consensus Room
          </Button>
        </div>

      </form>
    </div>
  )
}
