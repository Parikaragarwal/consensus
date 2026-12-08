import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Sparkles,
  Zap,
  Radio,
  Shield,
  Vote,
  ExternalLink,
  CheckCircle,
  QrCode,
  RefreshCw,
  Layers,
  ChevronRight,
  BarChart3,
  Users,
  Lock,
  PlusCircle,
  Clock,
  Maximize2,
  Flame,
} from 'lucide-react'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
import { LiveBar } from '../components/polls/LiveBar'

export default function Landing() {
  const navigate = useNavigate()
  const [joinInput, setJoinInput] = useState('')
  const [isValidId, setIsValidId] = useState(false)

  // Interactive Live Preview Simulation State ("Favorite Fruit?")
  const [previewVotes, setPreviewVotes] = useState([
    { id: '1', emoji: '🥭', text: 'Mango', count: 540 },
    { id: '2', emoji: '🍓', text: 'Strawberry', count: 382 },
    { id: '3', emoji: '🍎', text: 'Crisp Apple', count: 214 },
    { id: '4', emoji: '🫐', text: 'Blueberry', count: 112 },
  ])
  const [userVotedOpt, setUserVotedOpt] = useState<string | null>(null)

  // Interactive Bento Mini-Widgets State
  const [bentoSwapChoice, setBentoSwapChoice] = useState<'apple' | 'mango' | 'berry'>('mango')
  const [burstVotes, setBurstVotes] = useState([120, 84, 46])

  const [activeTab, setActiveTab] = useState<'realtime' | 'concurrency' | 'privacy'>('realtime')

  const totalPreviewVotes = previewVotes.reduce((sum, item) => sum + item.count, 0)
  const totalBurst = burstVotes[0] + burstVotes[1] + burstVotes[2]

  // UUID validation
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

  useEffect(() => {
    let clean = joinInput.trim()
    if (clean.includes('/polls/')) {
      clean = clean.split('/polls/').pop()?.split('?')[0] || ''
    }
    setIsValidId(uuidRegex.test(clean))
  }, [joinInput])

  // Ambient simulated voter activity in hero card
  useEffect(() => {
    const timer = setInterval(() => {
      setPreviewVotes(prev => {
        const randIndex = Math.floor(Math.random() * prev.length)
        return prev.map((item, idx) =>
          idx === randIndex ? { ...item, count: item.count + 1 } : item
        )
      })
    }, 3800)
    return () => clearInterval(timer)
  }, [])

  // Mutable vote simulation: clicking another option swaps your vote atomically
  const handleSimulatedVote = (optionId: string) => {
    if (userVotedOpt === optionId) return
    setPreviewVotes(prev =>
      prev.map(opt => {
        if (opt.id === optionId) return { ...opt, count: opt.count + 1 }
        if (opt.id === userVotedOpt) return { ...opt, count: Math.max(0, opt.count - 1) }
        return opt
      })
    )
    setUserVotedOpt(optionId)
  }

  const handleSimulateBurst = () => {
    setBurstVotes(([a, b, c]) => [
      a + Math.floor(Math.random() * 28) + 10,
      b + Math.floor(Math.random() * 20) + 5,
      c + Math.floor(Math.random() * 14) + 3,
    ])
  }

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    let clean = joinInput.trim()
    if (clean.includes('/polls/')) {
      clean = clean.split('/polls/').pop()?.split('?')[0] || ''
    }
    if (uuidRegex.test(clean)) {
      navigate(`/polls/${clean}`)
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-20 flex flex-col gap-28">
      {/* ========================================================
          HERO SECTION: Clear Product Pitch + Pushed CTAs + Tilted Fruit Poll Card
          ======================================================== */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center pt-4">
        {/* Left Column: Product Value & CTAs */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          <div
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold w-fit tracking-wide shadow-sm backdrop-blur-md"
            style={{
              background: 'var(--surface-elevated)',
              color: 'var(--accent-text, var(--accent-primary))',
              border: '1px solid var(--border-hairline)',
            }}
          >
            <Sparkles size={14} className="animate-spin-slow" />
            <span>Live Polls, Surveys &amp; Real-Time Audience Results</span>
          </div>

          <h1
            className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1]"
            style={{ color: 'var(--text-primary)' }}
          >
            Create live polls &amp; surveys. Watch results snap into{' '}
            <span
              className="font-extrabold decoration-amber-500/70 decoration-wavy underline underline-offset-8"
              style={{ color: 'var(--accent-text, var(--accent-primary))' }}
            >
              consensus
            </span>
            .
          </h1>

          <p
            className="text-base sm:text-lg max-w-2xl leading-relaxed font-semibold"
            style={{ color: 'var(--text-secondary)' }}
          >
            Launch a poll in seconds, share a QR code or short link, and see votes update live on every screen—with instant guest voting and real-time analytics built right in.
          </p>

          {/* Pushed, Clear-Affordance Product CTAs */}
          <div className="flex flex-wrap items-center gap-3.5 pt-1">
            <Link to="/polls/new">
              <Button size="lg" className="shadow-lg shadow-rose-900/25 gap-2 px-6">
                <PlusCircle size={17} />
                <span>Create a Poll</span>
                <ArrowRight size={16} />
              </Button>
            </Link>

            <Link to="/surveys/new">
              <Button variant="secondary" size="lg" className="gap-2">
                <Layers size={16} />
                <span>Create a Survey</span>
              </Button>
            </Link>

            <Link to="/profile">
              <Button variant="secondary" size="lg" className="gap-2">
                <BarChart3 size={16} />
                <span>Analyze Polls</span>
              </Button>
            </Link>
          </div>

          {/* Recessed Join via Code/Link Socket */}
          <div className="pt-3 max-w-lg">
            <span
              className="text-xs font-bold uppercase tracking-wider block mb-2"
              style={{ color: 'var(--text-secondary)' }}
            >
              Have a Poll ID or Join Link?
            </span>
            <form onSubmit={handleJoinSubmit} className="flex items-center gap-2">
              <div
                className="relative flex-1 rounded-xl transition-all duration-200"
                style={{
                  border: isValidId
                    ? '2px solid var(--accent-primary)'
                    : '2px dashed var(--border-hairline)',
                  boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.06)',
                  background: 'var(--surface-elevated)',
                }}
              >
                <input
                  type="text"
                  placeholder="Paste Poll Link or UUID (e.g. 848c773a-...)"
                  value={joinInput}
                  onChange={e => setJoinInput(e.target.value)}
                  className="w-full px-4 py-2.5 text-xs sm:text-sm bg-transparent outline-none font-mono"
                  style={{ color: 'var(--text-primary)' }}
                />
              </div>
              <Button
                type="submit"
                disabled={!isValidId}
                variant={isValidId ? 'primary' : 'secondary'}
                className="shrink-0"
              >
                <span>Join Poll</span>
                <ChevronRight size={15} />
              </Button>
            </form>
          </div>
        </div>

        {/* Right Column: Tilted Hero Live Room Card */}
        <div className="lg:col-span-5 flex justify-center lg:justify-end">
          <div
            className="w-full max-w-md lg:rotate-2 hover:rotate-0 transition-transform duration-300 ease-out"
            style={{
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              willChange: 'transform',
            }}
          >
            <Card notched elevated className="p-6 sm:p-7 flex flex-col gap-5 shadow-2xl border-rose-500/25">
              <div
                className="flex items-center justify-between border-b pb-4"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <div className="flex flex-col">
                  <span
                    className="text-[11px] font-bold tracking-widest uppercase font-mono"
                    style={{ color: 'var(--accent-text, var(--accent-primary))' }}
                  >
                    LIVE DEMO · {totalPreviewVotes.toLocaleString()} VOTES
                  </span>
                  <h3 className="font-extrabold text-base sm:text-lg mt-1" style={{ color: 'var(--text-primary)' }}>
                    What is your favorite fruit?
                  </h3>
                </div>
                <Badge variant="live">LIVE</Badge>
              </div>

              {/* Interactive vote options */}
              <div className="flex flex-col gap-2.5">
                {previewVotes.map(opt => {
                  const isSelected = userVotedOpt === opt.id
                  const pct = totalPreviewVotes > 0 ? parseFloat(((opt.count / totalPreviewVotes) * 100).toFixed(1)) : 0
                  return (
                    <div
                      key={opt.id}
                      onClick={() => handleSimulatedVote(opt.id)}
                      className="p-3.5 rounded-xl border flex flex-col gap-2 cursor-pointer transition-colors duration-150 select-none"
                      style={{
                        background: isSelected ? 'var(--accent-soft)' : 'var(--surface-sunken)',
                        borderColor: isSelected ? 'var(--accent-primary)' : 'var(--border-hairline)',
                      }}
                    >
                      <div className="flex items-center justify-between text-xs sm:text-sm">
                        <span className="font-semibold flex items-center gap-2 truncate pr-2" style={{ color: 'var(--text-primary)' }}>
                          <span aria-hidden="true">{opt.emoji}</span>
                          <span>{opt.text}</span>
                          {isSelected && <span className="text-xs font-bold" style={{ color: 'var(--accent-text)' }}>· Your Vote</span>}
                        </span>
                        <span className="font-bold font-mono tabular shrink-0" style={{ color: 'var(--accent-text, var(--accent-primary))' }}>
                          {pct}%
                        </span>
                      </div>
                      <LiveBar percentage={pct} />
                    </div>
                  )
                })}
              </div>

              <div
                className="flex items-center justify-between pt-2 text-[11px] font-medium"
                style={{ color: 'var(--text-secondary)' }}
              >
                <span className="flex items-center gap-1.5">
                  <CheckCircle size={13} className="text-emerald-500 shrink-0" />
                  {userVotedOpt ? 'Vote locked! Click another fruit to swap' : 'Click any fruit to vote live'}
                </span>
                <Link
                  to="/polls/new"
                  className="font-mono text-[11px] font-bold hover:underline"
                  style={{ color: 'var(--accent-text)' }}
                >
                  Create yours →
                </Link>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* ========================================================
          RADICAL SECTION 1: CONNECTED WORKFLOW TIMELINE STAGE
          (Breaks the 3-identical-card pattern!)
          ======================================================== */}
      <section className="flex flex-col gap-10">
        <div className="text-center max-w-3xl mx-auto flex flex-col gap-3">
          <span className="text-xs font-bold tracking-widest uppercase" style={{ color: 'var(--accent-text, var(--accent-primary))' }}>
            How Consensus Works
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            From question to live results in 30 seconds.
          </h2>
        </div>

        <Card notched className="p-6 sm:p-10 relative overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-6 relative">
            {/* Horizontal dashed connector line on desktop */}
            <div
              aria-hidden="true"
              className="hidden md:block absolute top-7 left-[14%] right-[14%] border-t-2 border-dashed pointer-events-none opacity-35"
              style={{ borderColor: 'var(--accent-primary)' }}
            />

            {/* Step 1 */}
            <div className="flex flex-col gap-4 relative z-10">
              <div className="flex items-center gap-3">
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center font-mono font-extrabold text-lg shadow-md"
                  style={{ background: 'var(--accent-primary)', color: '#FFFFFF' }}
                >
                  01
                </div>
                <div>
                  <span className="text-[11px] font-mono uppercase tracking-wider font-bold" style={{ color: 'var(--accent-text)' }}>
                    Author
                  </span>
                  <h3 className="text-lg font-extrabold" style={{ color: 'var(--text-primary)' }}>
                    Build Your Poll
                  </h3>
                </div>
              </div>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                Add up to 50 options, configure single or multi-select rules, schedule open/close windows, and preview the ballot live in the 3-Bay Studio.
              </p>
              <div className="flex flex-wrap gap-1.5 text-[11px] font-mono">
                <span className="px-2 py-1 rounded-md border" style={{ background: 'var(--surface-sunken)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}>
                  2–50 Choices
                </span>
                <span className="px-2 py-1 rounded-md border inline-flex items-center gap-1" style={{ background: 'var(--surface-sunken)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}>
                  <Clock size={11} /> Start/End Timer
                </span>
              </div>
            </div>

            {/* Step 2 */}
            <div className="flex flex-col gap-4 relative z-10">
              <div className="flex items-center gap-3">
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center font-mono font-extrabold text-lg shadow-md"
                  style={{ background: 'var(--accent-gold)', color: '#FFFFFF' }}
                >
                  02
                </div>
                <div>
                  <span className="text-[11px] font-mono uppercase tracking-wider font-bold" style={{ color: 'var(--accent-gold)' }}>
                    Broadcast
                  </span>
                  <h3 className="text-lg font-extrabold" style={{ color: 'var(--text-primary)' }}>
                    Share QR or Link
                  </h3>
                </div>
              </div>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                Every room automatically generates a scannable QR Room Pass, short URL, and fullscreen Projector Mode so crowds vote in one scan.
              </p>
              <div
                className="px-3 py-1.5 rounded-lg border text-[11px] font-mono flex items-center justify-between"
                style={{ background: 'var(--surface-sunken)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
              >
                <span className="truncate">consensus.parikar.in/polls/848c</span>
                <QrCode size={14} style={{ color: 'var(--accent-gold)' }} />
              </div>
            </div>

            {/* Step 3 */}
            <div className="flex flex-col gap-4 relative z-10">
              <div className="flex items-center gap-3">
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center font-mono font-extrabold text-lg shadow-md"
                  style={{ background: 'var(--status-live)', color: '#FFFFFF' }}
                >
                  03
                </div>
                <div>
                  <span className="text-[11px] font-mono uppercase tracking-wider font-bold" style={{ color: 'var(--status-live)' }}>
                    Analyze
                  </span>
                  <h3 className="text-lg font-extrabold" style={{ color: 'var(--text-primary)' }}>
                    Track Live Results
                  </h3>
                </div>
              </div>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                Votes stream at 60fps without refreshing. Pause or reopen voting anytime from Host Controls, inspect unique voters, and audit breakdowns.
              </p>
              <div className="w-full h-2.5 rounded-full overflow-hidden flex gap-0.5 mt-1">
                <div className="h-full bg-rose-500 rounded-l-full" style={{ width: '54%' }} />
                <div className="h-full bg-amber-500" style={{ width: '31%' }} />
                <div className="h-full bg-emerald-500 rounded-r-full" style={{ width: '15%' }} />
              </div>
            </div>
          </div>
        </Card>
      </section>

      {/* ========================================================
          RADICAL SECTION 2: HIGH-CONTRAST INTERACTIVE BENTO MOSAIC
          (Varied palettes, dark spotlight card, & live interactive toys)
          ======================================================== */}
      <section id="how-it-works" className="flex flex-col gap-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b pb-6" style={{ borderColor: 'var(--border-hairline)' }}>
          <div>
            <span className="text-xs font-bold tracking-widest uppercase" style={{ color: 'var(--accent-text, var(--accent-primary))' }}>
              Everything Included
            </span>
            <h2 className="text-3xl font-extrabold mt-1" style={{ color: 'var(--text-primary)' }}>
              An Interactive Toolkit Built for Real Crowds
            </h2>
          </div>
          <p className="text-xs sm:text-sm max-w-md font-medium" style={{ color: 'var(--text-secondary)' }}>
            Try the interactive controls below—built to feel immediate for voters and effortless for hosts.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* TILE 1 (7 cols): High-Contrast Obsidian Projector Stage */}
          <div
            className="lg:col-span-7 rounded-2xl p-6 sm:p-8 border shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 relative overflow-hidden"
            style={{
              background: 'linear-gradient(135deg, #0F172A 0%, #1E1B2E 60%, #2D1622 100%)',
              borderColor: 'rgba(246, 97, 81, 0.35)',
              color: '#F8FAFC',
            }}
          >
            <div className="flex flex-col gap-3 flex-1 z-10">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-400">
                <QrCode size={16} />
                <span>Stage &amp; Auditorium Ready</span>
              </div>
              <h3 className="text-2xl font-extrabold text-white">
                QR Room Pass &amp; Projector Mode
              </h3>
              <p className="text-sm leading-relaxed text-slate-300">
                Throw a high-contrast QR overlay onto any meeting screen or auditorium projector. Attendees scan from their seats and watch the live tally move together.
              </p>
              <div className="pt-2">
                <Link
                  to="/polls/new"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold bg-rose-500 hover:bg-rose-600 text-white transition-colors"
                >
                  <span>Launch a Room Pass</span>
                  <ArrowRight size={14} />
                </Link>
              </div>
            </div>

            {/* Clean Projector Display Mockup */}
            <div className="w-full sm:w-48 shrink-0 p-4 rounded-xl bg-slate-950/70 border border-white/15 flex flex-col items-center gap-3 text-center">
              <div className="w-20 h-20 rounded-xl bg-white p-2 flex items-center justify-center shadow-lg">
                <QrCode size={58} className="text-slate-900" />
              </div>
              <div className="flex items-center gap-1.5 text-[11px] font-mono font-bold text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>248 LIVE VOTERS</span>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                <Maximize2 size={10} />
                Fullscreen Mode
              </span>
            </div>
          </div>

          {/* TILE 2 (5 cols): Interactive Vote-Swap Playground */}
          <Card elevated className="lg:col-span-5 p-6 sm:p-7 flex flex-col justify-between gap-5">
            <div className="flex flex-col gap-2">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--accent-gold)' }}>
                <RefreshCw size={15} />
                <span>Try Clicking Below</span>
              </div>
              <h3 className="text-xl font-extrabold" style={{ color: 'var(--text-primary)' }}>
                Zero-Misclick Vote Swaps
              </h3>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                Voters can change their mind anytime—their old choice decrements (-1) and new choice increments (+1) atomically.
              </p>
            </div>

            <div className="flex flex-col gap-2.5">
              <div className="grid grid-cols-3 gap-2">
                {[
                  { key: 'apple' as const, label: '🍎 Apple' },
                  { key: 'mango' as const, label: '🥭 Mango' },
                  { key: 'berry' as const, label: '🫐 Berry' },
                ].map(item => {
                  const active = bentoSwapChoice === item.key
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setBentoSwapChoice(item.key)}
                      className="py-2 px-2.5 rounded-lg text-xs font-bold border transition-colors"
                      style={{
                        background: active ? 'var(--accent-primary)' : 'var(--surface-sunken)',
                        borderColor: active ? 'var(--accent-primary)' : 'var(--border-hairline)',
                        color: active ? '#FFFFFF' : 'var(--text-primary)',
                      }}
                    >
                      {item.label}
                    </button>
                  )
                })}
              </div>
              <div
                className="px-3 py-2 rounded-lg border text-[11px] font-mono flex items-center justify-between"
                style={{ background: 'var(--surface-sunken)', borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}
              >
                <span>Active choice: <strong style={{ color: 'var(--text-primary)' }}>{bentoSwapChoice}</strong></span>
                <span className="text-emerald-500 font-bold">Total voices: 1</span>
              </div>
            </div>
          </Card>

          {/* TILE 3 (5 cols): Interactive Live Burst Simulator */}
          <Card className="lg:col-span-5 p-6 sm:p-7 flex flex-col justify-between gap-5 border-l-4" style={{ borderLeftColor: 'var(--status-live)' }}>
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--status-live)' }}>
                  <Radio size={15} />
                  60fps Live Streaming
                </span>
                <Badge variant="live">{totalBurst} votes</Badge>
              </div>
              <h3 className="text-xl font-extrabold" style={{ color: 'var(--text-primary)' }}>
                Smooth Under Crowd Spikes
              </h3>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                Watch bars glide smoothly without page reloads or layout jumps even when dozens of voters submit at once.
              </p>
            </div>

            <div className="flex flex-col gap-2.5">
              {burstVotes.map((val, idx) => {
                const pct = Math.round((val / totalBurst) * 100)
                return (
                  <div key={idx} className="flex items-center gap-3 text-xs font-mono">
                    <span className="w-12 shrink-0 font-bold" style={{ color: 'var(--text-primary)' }}>Opt {idx + 1}</span>
                    <div className="flex-1">
                      <LiveBar percentage={pct} />
                    </div>
                    <span className="w-10 text-right font-bold" style={{ color: 'var(--accent-text)' }}>{pct}%</span>
                  </div>
                )
              })}
              <Button type="button" variant="secondary" size="sm" onClick={handleSimulateBurst} className="mt-1 gap-1.5 w-fit">
                <Flame size={14} className="text-rose-500" />
                <span>Simulate Vote Burst</span>
              </Button>
            </div>
          </Card>

          {/* TILE 4 (7 cols): Access Control + Host Cockpit + Surveys Split */}
          <Card className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="flex flex-col gap-2.5">
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-violet-500">
                  <Shield size={15} />
                  <span>Flexible Access</span>
                </div>
                <h4 className="font-extrabold text-lg" style={{ color: 'var(--text-primary)' }}>
                  Guest Voting or OAuth Sign-In
                </h4>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  Let guests vote in one tap with anti-spam rate limits, or enforce Google, GitHub, or Shomei OIDC sign-in for trusted team decisions.
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1 text-[11px] font-bold">
                  {['Guest OK', 'Google', 'GitHub', 'Shomei'].map(tag => (
                    <span
                      key={tag}
                      className="px-2.5 py-1 rounded-md border"
                      style={{ background: 'var(--surface-sunken)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)' }}
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-2.5 sm:border-l sm:pl-6" style={{ borderColor: 'var(--border-hairline)' }}>
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--accent-text)' }}>
                  <Layers size={15} />
                  <span>Full Host Cockpit</span>
                </div>
                <h4 className="font-extrabold text-lg" style={{ color: 'var(--text-primary)' }}>
                  Surveys, Schedules &amp; Analytics
                </h4>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  Chain polls into multi-question surveys, pause or reopen voting anytime, and audit participation in real time.
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Link to="/surveys/new">
                    <Button variant="secondary" size="sm" className="gap-1.5">
                      <Layers size={13} />
                      <span>Build Survey</span>
                    </Button>
                  </Link>
                  <Link to="/profile">
                    <Button variant="secondary" size="sm" className="gap-1.5">
                      <BarChart3 size={13} />
                      <span>Analyze Polls</span>
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </section>

      {/* ========================================================
          INTERACTIVE PRODUCT DEEP DIVE TABS
          ======================================================== */}
      <section className="flex flex-col gap-8">
        <Card notched className="p-8 sm:p-10 flex flex-col gap-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-6" style={{ borderColor: 'var(--border-hairline)' }}>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--accent-text, var(--accent-primary))' }}>
                Inside Consensus
              </span>
              <h3 className="text-2xl font-extrabold mt-1" style={{ color: 'var(--text-primary)' }}>
                Built for Speed, Accuracy &amp; Effortless Sharing
              </h3>
            </div>

            <div className="flex items-center gap-2 bg-stone-500/10 p-1 rounded-xl">
              <button
                onClick={() => setActiveTab('realtime')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'realtime'
                    ? 'bg-rose-700 text-white shadow-sm'
                    : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
                }`}
              >
                Live Streaming
              </button>
              <button
                onClick={() => setActiveTab('concurrency')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'concurrency'
                    ? 'bg-rose-700 text-white shadow-sm'
                    : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
                }`}
              >
                Safe Vote Swaps
              </button>
              <button
                onClick={() => setActiveTab('privacy')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'privacy'
                    ? 'bg-rose-700 text-white shadow-sm'
                    : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
                }`}
              >
                Access Control
              </button>
            </div>
          </div>

          {activeTab === 'realtime' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
              <div className="flex flex-col gap-4 text-sm" style={{ color: 'var(--text-secondary)' }}>
                <h4 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                  Watch every audience vote arrive in real time
                </h4>
                <p>
                  Share your room on a projector or send the link in chat. Every participant sees tallies and percentage bars move smoothly at 60fps—without ever pressing refresh.
                </p>
                <div className="flex items-center gap-2 pt-2">
                  <Badge variant="live">SSE 60fps Active</Badge>
                  <span className="text-xs font-mono">Instant multi-viewer sync</span>
                </div>
              </div>
              <div
                className="p-5 rounded-xl border flex flex-col gap-3 font-mono text-xs"
                style={{ background: 'var(--surface-elevated)', borderColor: 'var(--border-hairline)' }}
              >
                <span className="text-emerald-500">// Live Room Broadcast Frame</span>
                <span>event: tally_update</span>
                <span>data: &#123;</span>
                <span className="pl-4">&quot;question&quot;: &quot;What is your favorite fruit?&quot;,</span>
                <span className="pl-4">&quot;tallies&quot;: &#123; &quot;Mango&quot;: 540, &quot;Strawberry&quot;: 382 &#125;,</span>
                <span className="pl-4">&quot;total_votes&quot;: 1248</span>
                <span>&#125;</span>
              </div>
            </div>
          )}

          {activeTab === 'concurrency' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
              <div className="flex flex-col gap-4 text-sm" style={{ color: 'var(--text-secondary)' }}>
                <h4 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                  No misclicks, no lag spikes under crowd bursts
                </h4>
                <p>
                  When a voter changes their mind, Consensus atomically decrements their old choice and increments their new one in Redis memory in under a millisecond—preventing duplicate votes or stalled databases.
                </p>
              </div>
              <div
                className="p-5 rounded-xl border flex flex-col gap-3 font-mono text-xs"
                style={{ background: 'var(--surface-elevated)', borderColor: 'var(--border-hairline)' }}
              >
                <span className="text-indigo-500">-- Atomic Vote Swap (Redis Lua)</span>
                <span>if old_choice then decrement(old_choice) end</span>
                <span>increment(new_choice)</span>
                <span>publish_live_update()</span>
                <span className="text-emerald-500">✓ Sub-millisecond ingestion · Zero race conditions</span>
              </div>
            </div>
          )}

          {activeTab === 'privacy' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
              <div className="flex flex-col gap-4 text-sm" style={{ color: 'var(--text-secondary)' }}>
                <h4 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                  Frictionless for public rooms, strict when you need it
                </h4>
                <p>
                  Keep public polls open for instant one-tap guest voting, or turn on <strong>Require Sign-In</strong> and <strong>Public Audit Trail</strong> in Host Controls for verified team decisions.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-4 rounded-xl border flex flex-col gap-2" style={{ background: 'var(--surface-elevated)', borderColor: 'var(--border-hairline)' }}>
                  <Users size={18} className="text-indigo-500" />
                  <span className="font-bold text-xs" style={{ color: 'var(--text-primary)' }}>Guest Mode</span>
                  <span className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>Anti-spam rate limits with zero sign-in friction.</span>
                </div>
                <div className="p-4 rounded-xl border flex flex-col gap-2" style={{ background: 'var(--surface-elevated)', borderColor: 'var(--border-hairline)' }}>
                  <Lock size={18} className="text-emerald-500" />
                  <span className="font-bold text-xs" style={{ color: 'var(--text-primary)' }}>Verified Sign-In</span>
                  <span className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>Supports Google, GitHub, and Shomei OIDC accounts.</span>
                </div>
              </div>
            </div>
          )}
        </Card>
      </section>

      {/* ========================================================
          POPULAR POLL TEMPLATES (Launchpad Cards)
          ======================================================== */}
      <section id="explore" className="flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold tracking-widest uppercase" style={{ color: 'var(--accent-text, var(--accent-primary))' }}>
              Quick-Start Templates
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold mt-0.5" style={{ color: 'var(--text-primary)' }}>
              Launch a Popular Poll in One Click
            </h2>
          </div>
          <div className="flex items-center gap-2.5">
            <Link to="/polls/new">
              <Button size="sm" className="gap-1.5">
                <Vote size={14} />
                <span>Create Custom Poll</span>
              </Button>
            </Link>
            <Link to="/profile">
              <Button variant="secondary" size="sm" className="gap-1.5">
                <BarChart3 size={14} />
                <span>Analyze Polls</span>
              </Button>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            {
              title: 'Where should we go for Friday team lunch?',
              badge: 'Food & Social',
              subtitle: 'Quick 1-click template',
              accent: '#F66151',
              options: [
                { label: 'Wood-fired Pizza', pct: 52 },
                { label: 'Ramen Bar', pct: 31 },
                { label: 'Taco Stand', pct: 17 },
              ],
            },
            {
              title: 'Which time slot works best for our weekly sync?',
              badge: 'Scheduling',
              subtitle: 'Great for teams',
              accent: '#D97706',
              options: [
                { label: 'Tuesday 10:00 AM', pct: 46 },
                { label: 'Wednesday 2:00 PM', pct: 36 },
                { label: 'Thursday 4:00 PM', pct: 18 },
              ],
            },
            {
              title: 'What movie should we watch this weekend?',
              badge: 'Community',
              subtitle: 'Guest voting ready',
              accent: '#059669',
              options: [
                { label: 'Sci-Fi Adventure', pct: 49 },
                { label: 'Classic Comedy', pct: 33 },
                { label: 'Mystery Thriller', pct: 18 },
              ],
            },
          ].map((poll, i) => {
            const optionNames = poll.options.map(o => o.label)
            const templateUrl = `/polls/new?title=${encodeURIComponent(poll.title)}&options=${encodeURIComponent(optionNames.join('||'))}`
            return (
              <Card
                key={i}
                className="p-5 flex flex-col justify-between gap-5 border-t-4 hover:border-rose-500/50 transition-colors"
                style={{ borderTopColor: poll.accent }}
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <Badge variant="gold">{poll.badge}</Badge>
                    <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      {poll.subtitle}
                    </span>
                  </div>
                  <h4 className="font-bold text-sm sm:text-base leading-snug line-clamp-2" style={{ color: 'var(--text-primary)' }}>
                    {poll.title}
                  </h4>
                </div>

                {/* Visual mini option bars */}
                <div className="flex flex-col gap-2.5 pt-2 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
                  {poll.options.map((opt, optIdx) => (
                    <div key={optIdx} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                          {opt.label}
                        </span>
                        <span className="font-mono text-[11px] font-bold" style={{ color: 'var(--text-secondary)' }}>
                          {opt.pct}%
                        </span>
                      </div>
                      <LiveBar percentage={opt.pct} color={poll.accent} />
                    </div>
                  ))}
                </div>

                <Link to={templateUrl} className="w-full">
                  <Button variant="secondary" size="sm" className="w-full justify-between">
                    <span>Use This Template</span>
                    <ExternalLink size={12} />
                  </Button>
                </Link>
              </Card>
            )
          })}
        </div>
      </section>

      {/* ========================================================
          FINAL HIGH-CONVERSION CTA BANNER
          ======================================================== */}
      <section className="relative">
        <Card notched elevated className="p-8 sm:p-12 text-center flex flex-col items-center gap-6 border-rose-500/30">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg"
            style={{ background: 'var(--accent-primary)', color: '#FFFFFF' }}
          >
            <Zap size={28} />
          </div>

          <div className="flex flex-col gap-2 max-w-xl">
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight" style={{ color: 'var(--text-primary)' }}>
              Ready to find consensus?
            </h2>
            <p className="text-sm sm:text-base leading-relaxed font-medium" style={{ color: 'var(--text-secondary)' }}>
              Launch a live poll in 30 seconds, share the QR code, and watch real-time analytics unfold.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link to="/polls/new">
              <Button size="lg" className="min-w-[180px] shadow-lg shadow-rose-900/25 gap-2">
                <PlusCircle size={17} />
                <span>Create a Poll</span>
              </Button>
            </Link>
            <Link to="/surveys/new">
              <Button variant="secondary" size="lg" className="gap-2">
                <Layers size={16} />
                <span>Create a Survey</span>
              </Button>
            </Link>
            <Link to="/profile">
              <Button variant="secondary" size="lg" className="gap-2">
                <BarChart3 size={16} />
                <span>Analyze Polls</span>
              </Button>
            </Link>
          </div>
        </Card>
      </section>

      {/* ========================================================
          HIGH-CONTRAST GLASS FOOTER (Always legible over pine forest)
          ======================================================== */}
      <footer className="pt-2">
        <Card elevated className="px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs sm:text-sm font-semibold">
          <div className="flex items-center gap-2.5">
            <img src="/logo.png" alt="Consensus" className="w-6 h-6 object-contain" />
            <span className="font-bold" style={{ color: 'var(--text-primary)' }}>Consensus</span>
            <span style={{ color: 'var(--text-secondary)' }}>· Real-Time Polls, Surveys &amp; Analytics</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-5 sm:gap-6" style={{ color: 'var(--text-primary)' }}>
            <Link to="/polls/new" className="hover:underline">Create Poll</Link>
            <Link to="/surveys/new" className="hover:underline">Create Survey</Link>
            <Link to="/profile" className="hover:underline">Analyze Polls</Link>
            <Link to="/privacy" className="hover:underline">Privacy Policy</Link>
            <Link to="/terms" className="hover:underline">Terms of Service</Link>
            <Link to="/login" className="hover:underline">Sign In</Link>
          </div>
        </Card>
      </footer>
    </div>
  )
}
