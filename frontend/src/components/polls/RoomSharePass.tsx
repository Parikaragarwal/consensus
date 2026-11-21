import React, { useState, useEffect } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { Check, Copy, Maximize2, X, Users, Sparkles, Radio, Lock } from 'lucide-react'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'

interface RoomSharePassProps {
  pollId: string
  pollTitle: string
  totalVotes?: number
  isOpen?: boolean
  onClose?: () => void
  isInline?: boolean
  isPreflight?: boolean
}

export const RoomSharePass: React.FC<RoomSharePassProps> = ({
  pollId,
  pollTitle,
  totalVotes = 0,
  isOpen = false,
  onClose,
  isInline = false,
  isPreflight = false,
}) => {
  const [copiedLink, setCopiedLink] = useState(false)
  const [copiedId, setCopiedId] = useState(false)
  const [isProjectorMode, setIsProjectorMode] = useState(false)

  const shareUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/polls/${pollId}`
    : `/polls/${pollId}`

  const shortId = isPreflight ? 'PREFLIGHT' : pollId.slice(0, 8).toUpperCase()

  const handleCopyLink = () => {
    if (isPreflight) return
    navigator.clipboard.writeText(shareUrl)
    setCopiedLink(true)
    setTimeout(() => setCopiedLink(false), 2200)
  }

  const handleCopyId = () => {
    if (isPreflight) return
    navigator.clipboard.writeText(pollId)
    setCopiedId(true)
    setTimeout(() => setCopiedId(false), 2200)
  }

  // Keyboard escape for Projector mode and Modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isProjectorMode) {
          setIsProjectorMode(false)
        } else if (isOpen && onClose) {
          onClose()
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isProjectorMode, isOpen, onClose])

  const content = (
    <div className="flex flex-col items-center gap-5 text-center">
      {/* Header Info */}
      <div className="flex flex-col items-center gap-1.5 w-full">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold tracking-wide"
          style={{ background: 'var(--accent-soft)', color: 'var(--accent-text, var(--accent-primary))' }}>
          {isPreflight ? <Lock size={12} /> : <Sparkles size={12} />}
          <span>{isPreflight ? 'Pre-Flight Room Pass · Standby' : 'Consensus Room Pass'}</span>
        </div>
        <h3 className="text-lg font-bold line-clamp-1 max-w-sm" style={{ color: 'var(--text-primary)' }}>
          {pollTitle || 'Consensus Room'}
        </h3>
        <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
          {isPreflight
            ? 'Scan & share links activate automatically when room is published.'
            : 'Scan with mobile camera or share link for instant real-time voting.'}
        </p>
      </div>

      {/* Branded QR Box with Locked Overlay if Preflight */}
      <div
        className="relative p-4 rounded-2xl border shadow-lg transition-transform hover:scale-[1.02] overflow-hidden"
        style={{
          background: '#FFFFFF',
          borderColor: 'var(--border-hairline)',
          boxShadow: '0 12px 32px rgba(0,0,0,0.12)',
        }}
      >
        <QRCodeSVG
          value={shareUrl}
          size={isInline ? 160 : 184}
          level="M"
          includeMargin={false}
          fgColor="#0F172A"
          bgColor="#FFFFFF"
        />
        {/* Center Excavated Logo Pill */}
        <div
          className="absolute inset-0 m-auto w-10 h-10 rounded-xl flex items-center justify-center shadow-md border"
          style={{
            background: 'var(--surface-elevated, #FFFFFF)',
            borderColor: 'rgba(246, 97, 81, 0.4)',
          }}
        >
          <div
            className="w-6 h-6 rounded-lg flex items-center justify-center font-bold text-xs"
            style={{ background: 'var(--accent-primary)', color: '#FFFFFF' }}
          >
            C
          </div>
        </div>

        {/* Locked Frost Overlay for Preflight Mode */}
        {isPreflight && (
          <div className="absolute inset-0 rounded-2xl backdrop-blur-[2.5px] bg-slate-950/70 flex flex-col items-center justify-center p-3 text-center border border-amber-500/40 animate-in fade-in duration-200">
            <div className="w-9 h-9 rounded-full bg-amber-500/20 flex items-center justify-center mb-1.5 border border-amber-500/30">
              <Lock size={18} className="text-amber-400" />
            </div>
            <span className="text-[11px] font-bold text-amber-300 uppercase tracking-wider">
              Locked Until Publish
            </span>
            <span className="text-[10px] text-slate-300 mt-0.5 leading-tight max-w-[130px]">
              Full QR & room code activate on publish
            </span>
          </div>
        )}
      </div>

      {/* Room ID Chip + Actions */}
      <div className="flex flex-col gap-2.5 w-full max-w-xs">
        <div
          onClick={handleCopyId}
          role="button"
          tabIndex={isPreflight ? -1 : 0}
          className={`flex items-center justify-between px-3 py-1.5 rounded-lg border text-xs transition-colors ${
            isPreflight ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer hover:border-amber-500/50'
          }`}
          style={{ background: 'var(--surface-sunken)', borderColor: 'var(--border-hairline)' }}
        >
          <span className="text-[11px] font-mono tracking-wider font-semibold" style={{ color: 'var(--text-secondary)' }}>
            ROOM #{shortId}
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] font-medium" style={{ color: 'var(--accent-text, var(--accent-primary))' }}>
            {isPreflight ? <Lock size={11} /> : copiedId ? <Check size={12} /> : <Copy size={12} />}
            {isPreflight ? 'Locked' : copiedId ? 'Copied' : 'Copy ID'}
          </span>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-2 w-full">
          <Button
            variant="primary"
            size="sm"
            onClick={handleCopyLink}
            disabled={isPreflight}
            className={`w-full gap-1.5 justify-center py-2 text-xs ${isPreflight ? 'opacity-50 cursor-not-allowed' : ''}`}
            title={isPreflight ? 'Publish room first to unlock link' : 'Copy room link'}
          >
            {copiedLink ? <Check size={14} /> : isPreflight ? <Lock size={12} /> : <Copy size={14} />}
            <span>{isPreflight ? 'Link Locked' : copiedLink ? 'Copied!' : 'Copy Link'}</span>
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => !isPreflight && setIsProjectorMode(true)}
            disabled={isPreflight}
            className={`w-full gap-1.5 justify-center py-2 text-xs ${isPreflight ? 'opacity-50 cursor-not-allowed' : ''}`}
            title={isPreflight ? 'Publish room first to unlock projector' : 'Open Projector View'}
          >
            {isPreflight ? <Lock size={12} /> : <Maximize2 size={13} />}
            <span>{isPreflight ? 'Locked' : 'Projector'}</span>
          </Button>
        </div>
      </div>

      {/* Live Active Stream Indicator / Preflight Status */}
      <div className="flex items-center gap-2 text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
        {isPreflight ? (
          <>
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            <span>Standby Mode · Room Activates on Publish</span>
          </>
        ) : (
          <>
            <span className="w-2 h-2 rounded-full animate-ping" style={{ background: 'var(--status-live)' }} />
            <span>Live SSE Sync Active · {totalVotes} votes cast</span>
          </>
        )}
      </div>
    </div>
  )

  // Fullscreen Projector Mode
  if (isProjectorMode) {
    return (
      <div
        className="fixed inset-0 z-50 flex flex-col items-center justify-between p-8 sm:p-12 animate-in fade-in duration-200"
        style={{
          background: 'var(--bg-base)',
          color: 'var(--text-primary)',
        }}
      >
        {/* Top Bar */}
        <div className="w-full max-w-5xl flex items-center justify-between border-b pb-6" style={{ borderColor: 'var(--border-hairline)' }}>
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-base shadow"
              style={{ background: 'var(--accent-primary)', color: '#FFFFFF' }}
            >
              C
            </div>
            <div>
              <span className="text-xs uppercase font-bold tracking-widest" style={{ color: 'var(--accent-text, var(--accent-primary))' }}>
                Consensus Projector View
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold">{pollTitle}</h2>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold"
              style={{ background: 'var(--accent-soft)', color: 'var(--accent-text, var(--accent-primary))' }}
            >
              <Radio size={14} className="animate-pulse" />
              <span>LIVE SSE QUORUM</span>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIsProjectorMode(false)}
              className="gap-1.5"
            >
              <X size={16} />
              <span>Exit (Esc)</span>
            </Button>
          </div>
        </div>

        {/* Massive Centerpiece QR */}
        <div className="flex flex-col items-center gap-6 my-auto text-center">
          <div
            className="p-8 rounded-3xl border shadow-2xl transition-transform"
            style={{
              background: '#FFFFFF',
              borderColor: 'var(--border-hairline)',
              boxShadow: '0 24px 64px rgba(0,0,0,0.18)',
            }}
          >
            <QRCodeSVG
              value={shareUrl}
              size={320}
              level="M"
              includeMargin={false}
              fgColor="#0F172A"
              bgColor="#FFFFFF"
            />
          </div>

          <div className="flex flex-col items-center gap-2">
            <div className="text-xl sm:text-2xl font-mono font-bold tracking-wider" style={{ color: 'var(--text-primary)' }}>
              {shareUrl}
            </div>
            <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              Scan with any mobile device to participate instantly
            </div>
          </div>
        </div>

        {/* Bottom Telemetry Bar */}
        <div className="w-full max-w-5xl flex items-center justify-between border-t pt-6 text-sm" style={{ borderColor: 'var(--border-hairline)' }}>
          <div className="flex items-center gap-3">
            <Users size={18} style={{ color: 'var(--accent-text, var(--accent-primary))' }} />
            <span className="font-semibold">{totalVotes} Total Votes Recorded</span>
          </div>
          <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            Press <kbd className="px-1.5 py-0.5 rounded border text-[11px] font-mono">Esc</kbd> to return to room view
          </div>
        </div>
      </div>
    )
  }

  // Inline render (e.g. within Flight Deck Right Wing)
  if (isInline) {
    return (
      <Card notched className="p-5 w-full">
        {content}
      </Card>
    )
  }

  // Modal dialog render
  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={e => {
        if (e.target === e.currentTarget && onClose) onClose()
      }}
    >
      <div className="relative w-full max-w-sm animate-in zoom-in-95 duration-150">
        <button
          onClick={onClose}
          className="absolute -top-3 -right-3 z-10 w-8 h-8 rounded-full border shadow flex items-center justify-center transition-opacity hover:opacity-80"
          style={{ background: 'var(--surface-elevated)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
        >
          <X size={16} />
        </button>
        <Card notched elevated className="p-6">
          {content}
        </Card>
      </div>
    </div>
  )
}
