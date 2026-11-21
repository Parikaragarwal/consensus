import React, { useState } from 'react'
import { Card } from '../ui/Card'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { useToast } from '../ui/ToastContext'
import { updatePoll, deletePoll } from '../../api/polls'
import {
  Settings,
  X,
  Radio,
  Clock,
  ShieldCheck,
  Layers,
  Users,
  Trash2,
  Check,
  AlertTriangle,
} from 'lucide-react'
import type { Poll } from '../../types'

interface PollSettingsModalProps {
  poll: Poll
  isOpen: boolean
  onClose: () => void
  onUpdated: (updated: Poll) => void
  onDeleted?: () => void
}

export const PollSettingsModal: React.FC<PollSettingsModalProps> = ({
  poll,
  isOpen,
  onClose,
  onUpdated,
  onDeleted,
}) => {
  const { toast } = useToast()

  const [title, setTitle] = useState(poll.title)
  const [description, setDescription] = useState(poll.description || '')
  const [isActive, setIsActive] = useState(poll.is_active)
  const [allowMultiple, setAllowMultiple] = useState(poll.allow_multiple)
  const [authRequired, setAuthRequired] = useState(poll.auth_required)
  const [showVoters, setShowVoters] = useState(poll.show_voters)
  const [expiresAt, setExpiresAt] = useState(
    poll.expires_at ? new Date(poll.expires_at).toISOString().slice(0, 16) : ''
  )
  const [isSaving, setIsSaving] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  if (!isOpen) return null

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) {
      toast('Title cannot be empty', 'error')
      return
    }

    setIsSaving(true)
    try {
      const updated = await updatePoll(poll.id, {
        title: title.trim(),
        description: description.trim() || undefined,
        is_active: isActive,
        allow_multiple: allowMultiple,
        auth_required: authRequired,
        show_voters: showVoters,
        expires_at: expiresAt ? new Date(expiresAt).toISOString() : undefined,
      })
      toast('Room settings updated successfully!', 'success')
      onUpdated(updated)
      onClose()
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to update settings'
      toast(message, 'error')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async () => {
    setIsDeleting(true)
    try {
      await deletePoll(poll.id)
      toast('Room permanently deleted.', 'info')
      onClose()
      if (onDeleted) onDeleted()
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to delete poll'
      toast(message, 'error')
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150 overflow-y-auto"
      onClick={e => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="relative w-full max-w-lg my-8 animate-in zoom-in-95 duration-150">
        <button
          onClick={onClose}
          className="absolute -top-3 -right-3 z-10 w-8 h-8 rounded-full border shadow flex items-center justify-center transition-opacity hover:opacity-80"
          style={{ background: 'var(--surface-elevated)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
        >
          <X size={16} />
        </button>

        <Card notched elevated className="p-6 sm:p-8 flex flex-col gap-6 max-h-[90vh] overflow-y-auto">
          {/* Modal Header */}
          <div className="flex items-center justify-between border-b pb-4" style={{ borderColor: 'var(--border-hairline)' }}>
            <div className="flex items-center gap-2.5">
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center shadow"
                style={{ background: 'var(--accent-primary)', color: '#FFFFFF' }}
              >
                <Settings size={16} />
              </div>
              <div>
                <h3 className="text-base font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
                  Host Control Center
                </h3>
                <span className="text-[11px] font-mono" style={{ color: 'var(--text-secondary)' }}>
                  ROOM #{poll.id.slice(0, 8).toUpperCase()}
                </span>
              </div>
            </div>

            <div
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold"
              style={{
                background: isActive ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                color: isActive ? '#10B981' : '#EF4444',
              }}
            >
              <span className={`w-2 h-2 rounded-full ${isActive ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
              <span>{isActive ? 'VOTING OPEN' : 'VOTING CLOSED'}</span>
            </div>
          </div>

          <form onSubmit={handleSave} className="flex flex-col gap-5">
            {/* 1. Quick Voting Status Toggle */}
            <div
              onClick={() => setIsActive(!isActive)}
              className="p-3.5 rounded-xl border flex items-center justify-between cursor-pointer transition-all hover:border-rose-500/50"
              style={{
                background: isActive ? 'var(--accent-soft)' : 'var(--surface-sunken)',
                borderColor: isActive ? 'var(--accent-primary)' : 'var(--border-hairline)',
              }}
            >
              <div className="flex items-center gap-3">
                <Radio size={18} className={isActive ? 'text-emerald-500 animate-pulse' : 'text-slate-400'} />
                <div className="flex flex-col">
                  <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                    {isActive ? 'Voting is Currently Open' : 'Voting is Currently Closed'}
                  </span>
                  <span className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                    {isActive ? 'Participants can cast and swap votes in real-time.' : 'New votes are locked and rejected.'}
                  </span>
                </div>
              </div>

              <span
                className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                  isActive ? 'bg-emerald-500 text-white border-emerald-400' : 'bg-slate-500 text-white border-slate-400'
                }`}
              >
                {isActive ? 'OPEN' : 'PAUSED'}
              </span>
            </div>

            {/* 2. Title & Description */}
            <div className="flex flex-col gap-4">
              <Input
                label="Room Title"
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="Poll question or title"
                className="text-sm font-medium"
              />

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                  Description / Context
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="Optional background or voter instructions..."
                  className="w-full px-3 py-2 text-xs rounded-lg border outline-none font-sans"
                  style={{
                    background: 'var(--surface-elevated)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>
            </div>

            {/* 3. Governance Policy Switches */}
            <div className="border-t pt-4 flex flex-col gap-3" style={{ borderColor: 'var(--border-hairline)' }}>
              <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                Governance Rules
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {/* Multi-Selection */}
                <button
                  type="button"
                  onClick={() => setAllowMultiple(!allowMultiple)}
                  className={`p-3 rounded-lg border text-left flex flex-col gap-1 transition-all ${
                    allowMultiple ? 'border-rose-500 shadow-sm' : 'opacity-75 hover:opacity-100'
                  }`}
                  style={{
                    background: allowMultiple ? 'var(--accent-soft)' : 'var(--surface-sunken)',
                    borderColor: allowMultiple ? 'var(--accent-primary)' : 'var(--border-hairline)',
                  }}
                >
                  <div className="flex items-center justify-between w-full">
                    <Layers size={14} className={allowMultiple ? 'text-rose-500' : 'text-slate-400'} />
                    <span className="text-[9px] font-mono font-bold">
                      {allowMultiple ? 'MULTI' : 'SINGLE'}
                    </span>
                  </div>
                  <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                    Multi-Choice
                  </span>
                </button>

                {/* Require Sign-in */}
                <button
                  type="button"
                  onClick={() => setAuthRequired(!authRequired)}
                  className={`p-3 rounded-lg border text-left flex flex-col gap-1 transition-all ${
                    authRequired ? 'border-rose-500 shadow-sm' : 'opacity-75 hover:opacity-100'
                  }`}
                  style={{
                    background: authRequired ? 'var(--accent-soft)' : 'var(--surface-sunken)',
                    borderColor: authRequired ? 'var(--accent-primary)' : 'var(--border-hairline)',
                  }}
                >
                  <div className="flex items-center justify-between w-full">
                    <ShieldCheck size={14} className={authRequired ? 'text-rose-500' : 'text-slate-400'} />
                    <span className="text-[9px] font-mono font-bold">
                      {authRequired ? 'OAUTH' : 'OPEN'}
                    </span>
                  </div>
                  <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                    Require Login
                  </span>
                </button>

                {/* Show Voters */}
                <button
                  type="button"
                  onClick={() => setShowVoters(!showVoters)}
                  className={`p-3 rounded-lg border text-left flex flex-col gap-1 transition-all ${
                    showVoters ? 'border-rose-500 shadow-sm' : 'opacity-75 hover:opacity-100'
                  }`}
                  style={{
                    background: showVoters ? 'var(--accent-soft)' : 'var(--surface-sunken)',
                    borderColor: showVoters ? 'var(--accent-primary)' : 'var(--border-hairline)',
                  }}
                >
                  <div className="flex items-center justify-between w-full">
                    <Users size={14} className={showVoters ? 'text-rose-500' : 'text-slate-400'} />
                    <span className="text-[9px] font-mono font-bold">
                      {showVoters ? 'PUBLIC' : 'SECRET'}
                    </span>
                  </div>
                  <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                    Voter Roster
                  </span>
                </button>
              </div>
            </div>

            {/* 4. Expiration Time Window */}
            <div className="border-t pt-4 flex flex-col gap-2" style={{ borderColor: 'var(--border-hairline)' }}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                  <Clock size={12} />
                  Expiration Deadline
                </span>
                {expiresAt && (
                  <button
                    type="button"
                    onClick={() => setExpiresAt('')}
                    className="text-[10px] text-rose-500 hover:underline"
                  >
                    Clear Expiration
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
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-3 border-t pt-5" style={{ borderColor: 'var(--border-hairline)' }}>
              <Button type="button" variant="secondary" size="sm" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" size="sm" isLoading={isSaving} className="gap-1.5">
                <Check size={14} />
                <span>Save Changes</span>
              </Button>
            </div>
          </form>

          {/* 5. Danger Zone: Delete Room */}
          <div className="border-t pt-4 flex flex-col gap-3" style={{ borderColor: 'rgba(239, 68, 68, 0.2)' }}>
            <span className="text-[11px] font-bold uppercase tracking-wider text-rose-500 flex items-center gap-1.5">
              <AlertTriangle size={13} />
              Danger Zone
            </span>

            {showDeleteConfirm ? (
              <div className="p-3 rounded-xl border border-rose-500/40 bg-rose-500/10 flex flex-col gap-3">
                <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">
                  Are you absolutely sure? All votes and room tallies will be permanently erased.
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleDelete}
                    isLoading={isDeleting}
                    className="bg-rose-600 hover:bg-rose-700 text-white text-xs py-1.5 px-3 border-none shadow"
                  >
                    Yes, Delete Room Permanently
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setShowDeleteConfirm(false)}
                    className="text-xs py-1.5"
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  Permanently erase this room and its vote records.
                </span>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowDeleteConfirm(true)}
                  className="gap-1.5 text-rose-500 hover:bg-rose-500/10 border-rose-500/30 text-xs"
                >
                  <Trash2 size={13} />
                  <span>Delete Room</span>
                </Button>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  )
}
