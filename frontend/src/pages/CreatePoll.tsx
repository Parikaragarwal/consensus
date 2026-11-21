import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Card } from '../components/ui/Card'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { Toggle } from '../components/ui/Toggle'
import { useToast } from '../components/ui/ToastContext'
import { createPoll } from '../api/polls'
import { Plus, Trash2, ArrowUp, ArrowDown, HelpCircle, ArrowLeft } from 'lucide-react'

export default function CreatePoll() {
  const navigate = useNavigate()
  const { toast } = useToast()

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [options, setOptions] = useState<string[]>(['', ''])
  const [allowMultiple, setAllowMultiple] = useState(false)
  const [authRequired, setAuthRequired] = useState(false)
  const [showVoters, setShowVoters] = useState(false)
  const [startsAt, setStartsAt] = useState('')
  const [expiresAt, setExpiresAt] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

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
      toast('Poll room created successfully!', 'success')
      navigate(`/polls/${poll.id}`)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to create poll'
      toast(message, 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-20">
      <button
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-xs font-medium mb-6 hover:opacity-80 transition-opacity"
        style={{ color: 'var(--text-secondary)' }}
      >
        <ArrowLeft size={14} />
        Back
      </button>

      <Card notched className="p-6 sm:p-8 flex flex-col gap-8">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--accent-text, var(--accent-primary))' }}>
            Poll Creation Wizard
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-1" style={{ color: 'var(--text-primary)' }}>
            Host a New Consensus Room
          </h1>
          <p className="text-xs sm:text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Set up questions, choices, and privacy guards. Live SSE and atomic Redis ingestion start instantly.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-8">
          {/* Section 1: Core Details */}
          <div className="flex flex-col gap-4">
            <Input
              autoFocus
              label="Poll Title *"
              placeholder="e.g. Which consensus mechanism should we deploy in Q3?"
              value={title}
              onChange={e => setTitle(e.target.value)}
              error={errors.title}
            />

            <div className="flex flex-col gap-1.5">
              <label
                className="text-xs font-semibold tracking-wide uppercase"
                style={{ color: 'var(--text-secondary)' }}
              >
                Description / Context (Optional)
              </label>
              <textarea
                rows={3}
                placeholder="Add helpful background or markdown links for voters..."
                value={description}
                onChange={e => setDescription(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg outline-none transition-all duration-150 border focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                style={{
                  background: 'var(--surface-elevated)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>
          </div>

          {/* Section 2: Options Builder */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <label
                className="text-xs font-semibold tracking-wide uppercase"
                style={{ color: 'var(--text-secondary)' }}
              >
                Poll Options (2 to 50) *
              </label>
              <span className="text-xs tabular" style={{ color: 'var(--text-secondary)' }}>
                {options.length} / 50 options
              </span>
            </div>

            {errors.options && <span className="text-xs text-red-500">{errors.options}</span>}

            <div className="flex flex-col gap-2.5">
              {options.map((option, index) => (
                <div key={index} className="flex items-center gap-2">
                  <span
                    className="w-6 text-center text-xs font-mono font-bold"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {index + 1}.
                  </span>
                  <input
                    type="text"
                    placeholder={`Option ${index + 1}`}
                    value={option}
                    onChange={e => handleOptionChange(index, e.target.value)}
                    className="flex-1 px-3.5 py-2 text-sm rounded-lg outline-none border focus:ring-2 focus:ring-amber-500/20"
                    style={{
                      background: 'var(--surface-elevated)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  />
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => handleMoveOption(index, 'up')}
                      className="p-1.5 rounded hover:bg-stone-500/10 disabled:opacity-20 transition-colors"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      <ArrowUp size={14} />
                    </button>
                    <button
                      type="button"
                      disabled={index === options.length - 1}
                      onClick={() => handleMoveOption(index, 'down')}
                      className="p-1.5 rounded hover:bg-stone-500/10 disabled:opacity-20 transition-colors"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      <ArrowDown size={14} />
                    </button>
                    <button
                      type="button"
                      disabled={options.length <= 2}
                      onClick={() => handleRemoveOption(index)}
                      className="p-1.5 rounded hover:bg-red-500/10 text-red-500 disabled:opacity-20 transition-colors"
                    >
                      <Trash2 size={14} />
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
              className="w-fit mt-1 gap-1.5"
            >
              <Plus size={14} />
              Add Option
            </Button>
          </div>

          {/* Section 3: Privacy & Voting Guardrails */}
          <div
            className="p-4 rounded-xl border flex flex-col gap-4"
            style={{
              background: 'var(--surface-elevated)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <span
              className="text-xs font-bold uppercase tracking-wider"
              style={{ color: 'var(--text-secondary)' }}
            >
              Voting Rules & Access Guards
            </span>

            <Toggle
              label="Allow Multiple Selections"
              description="Voters can cast votes for more than one choice simultaneously."
              checked={allowMultiple}
              onChange={setAllowMultiple}
            />

            <Toggle
              label="Require Sign-In to Vote"
              description="Restricts voting to authenticated users (Google, GitHub, Shomei)."
              checked={authRequired}
              onChange={setAuthRequired}
            />

            <div className="flex flex-col gap-1">
              <Toggle
                label="Show Voter Audit Publicly"
                description="Make the voter audit list viewable by all participants."
                checked={showVoters}
                onChange={setShowVoters}
              />
              <div
                className="mt-1 flex items-center gap-1.5 text-[11px] p-2 rounded-lg"
                style={{ background: 'var(--accent-soft)', color: 'var(--accent-primary)' }}
              >
                <HelpCircle size={13} className="shrink-0" />
                <span>
                  <strong>Creator Guarantee:</strong> You will always be able to audit votes in the creator dashboard, regardless of this setting.
                </span>
              </div>
            </div>
          </div>

          {/* Section 4: Scheduling (Optional) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              type="datetime-local"
              label="Start Time (Optional)"
              value={startsAt}
              onChange={e => setStartsAt(e.target.value)}
            />
            <Input
              type="datetime-local"
              label="Expiration Time (Optional)"
              value={expiresAt}
              onChange={e => setExpiresAt(e.target.value)}
              error={errors.expiresAt}
            />
          </div>

          {/* Submit Action */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
            <Button
              type="button"
              variant="ghost"
              onClick={() => navigate('/')}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="lg"
              isLoading={isSubmitting}
              className="min-w-[140px]"
            >
              Launch Poll Room
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
