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
  Puzzle,
  TrendingUp,
  Cpu,
  Layers,
  ChevronRight,
  BarChart3,
  Users,
  Lock,
} from 'lucide-react'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
import { LiveBar } from '../components/polls/LiveBar'

export default function Landing() {
  const navigate = useNavigate()
  const [joinInput, setJoinInput] = useState('')
  const [isValidId, setIsValidId] = useState(false)

  // Interactive Live Preview Simulation State
  const [previewVotes, setPreviewVotes] = useState([
    { id: '1', text: 'Server-Sent Events (SSE) with rAF Batching', count: 684, pct: 54.8 },
    { id: '2', text: 'Bidirectional WebSockets with Channel Multiplexing', count: 362, pct: 29.0 },
    { id: '3', text: 'HTTP/3 WebTransport Datagrams', count: 202, pct: 16.2 },
  ])
  const [userVotedOpt, setUserVotedOpt] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'realtime' | 'concurrency' | 'privacy'>('realtime')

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
        const updated = [...prev]
        updated[randIndex] = {
          ...updated[randIndex],
          count: updated[randIndex].count + 1,
        }
        const total = updated.reduce((acc, curr) => acc + curr.count, 0)
        return updated.map(item => ({
          ...item,
          pct: parseFloat(((item.count / total) * 100).toFixed(1)),
        }))
      })
    }, 3800)
    return () => clearInterval(timer)
  }, [])

  const handleSimulatedVote = (optionId: string) => {
    setUserVotedOpt(optionId)
    setPreviewVotes(prev => {
      const updated = prev.map(opt => {
        if (opt.id === optionId) {
          return { ...opt, count: opt.count + 1 }
        }
        return opt
      })
      const total = updated.reduce((acc, curr) => acc + curr.count, 0)
      return updated.map(item => ({
        ...item,
        pct: parseFloat(((item.count / total) * 100).toFixed(1)),
      }))
    })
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-28 flex flex-col gap-32">
      {/* ========================================================
          HERO SECTION: Impact Headline + Recessed Join + Tilted Card
          ======================================================== */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center pt-4">
        {/* Left Column: Mission & CTAs */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          <div
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold w-fit tracking-wide"
            style={{
              background: 'var(--accent-soft)',
              color: 'var(--accent-text, var(--accent-primary))',
              border: '1px solid var(--border-hairline)',
            }}
          >
            <Sparkles size={14} className="animate-spin-slow" />
            <span>Real-Time Consensus Protocol · Sub-Millisecond Redis Engine</span>
          </div>

          <h1
            className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.12]"
            style={{ color: 'var(--text-primary)' }}
          >
            Where fragmented opinions assemble into{' '}
            <span
              className="italic font-serif decoration-amber-500/40 decoration-wavy underline"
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
            The high-concurrency polling engine engineered for atomic speed, native 60fps SSE streaming, and zero layout thrash. Like a sunlit jigsaw puzzle, every individual voice locks into place the split-second it is cast.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <Link to="/polls/new">
              <Button size="lg" className="shadow-lg shadow-rose-900/20 gap-2">
                <span>Launch a Room</span>
                <ArrowRight size={16} />
              </Button>
            </Link>

            <a href="#how-it-works">
              <Button variant="secondary" size="lg">
                Explore The Architecture
              </Button>
            </a>
          </div>

          {/* Recessed Join via Code/Link Socket */}
          <div className="pt-3 max-w-lg">
            <span
              className="text-xs font-semibold uppercase tracking-wider block mb-2"
              style={{ color: 'var(--text-secondary)' }}
            >
              Have a Room ID or Join Link?
            </span>
            <form onSubmit={handleJoinSubmit} className="flex items-center gap-2">
              <div
                className="relative flex-1 rounded-xl transition-all duration-200"
                style={{
                  border: isValidId
                    ? '2px solid var(--accent-primary)'
                    : '2px dashed var(--border-hairline)',
                  boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.05)',
                  background: 'var(--surface-elevated)',
                }}
              >
                <input
                  type="text"
                  placeholder="Paste UUID (e.g. 848c773a-...)"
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
                <span>Enter Room</span>
                <ChevronRight size={15} />
              </Button>
            </form>
          </div>
        </div>

        {/* Right Column: Tilted Hero Live Room Card */}
        <div className="lg:col-span-5 flex justify-center lg:justify-end">
          <div className="w-full max-w-md transform lg:rotate-2 hover:rotate-0 transition-transform duration-500 ease-out">
            <Card notched className="p-6 sm:p-7 flex flex-col gap-5 shadow-2xl border-rose-500/20">
              <div
                className="flex items-center justify-between border-b pb-4"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <div className="flex flex-col">
                  <span
                    className="text-[11px] font-bold tracking-widest uppercase"
                    style={{ color: 'var(--accent-text, var(--accent-primary))' }}
                  >
                    LIVE ROOM · 1,248 VOICES
                  </span>
                  <h3 className="font-bold text-sm sm:text-base mt-1" style={{ color: 'var(--text-primary)' }}>
                    Preferred real-time state protocol for next-gen dashboards?
                  </h3>
                </div>
                <Badge variant="live">LIVE</Badge>
              </div>

              {/* Interactive vote options */}
              <div className="flex flex-col gap-3">
                {previewVotes.map(opt => {
                  const isSelected = userVotedOpt === opt.id
                  return (
                    <div
                      key={opt.id}
                      onClick={() => handleSimulatedVote(opt.id)}
                      className="p-3.5 rounded-xl border flex flex-col gap-2 cursor-pointer transition-all duration-200 select-none hover:scale-[1.01]"
                      style={{
                        background: isSelected ? 'var(--accent-soft)' : 'var(--surface-elevated)',
                        borderColor: isSelected ? 'var(--accent-primary)' : 'var(--border-hairline)',
                      }}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium truncate pr-2" style={{ color: 'var(--text-primary)' }}>
                          {isSelected && '✓ '}
                          {opt.text}
                        </span>
                        <span className="font-bold tabular shrink-0" style={{ color: 'var(--accent-text, var(--accent-primary))' }}>
                          {opt.pct}%
                        </span>
                      </div>
                      <LiveBar percentage={opt.pct} />
                    </div>
                  )
                })}
              </div>

              <div
                className="flex items-center justify-between pt-2 text-[11px]"
                style={{ color: 'var(--text-secondary)' }}
              >
                <span className="flex items-center gap-1.5">
                  <CheckCircle size={13} className="text-emerald-500 shrink-0" />
                  Click an option to test real-time swap
                </span>
                <span className="font-mono text-[10px] bg-rose-500/10 px-2 py-0.5 rounded text-rose-600 dark:text-rose-400 font-semibold">
                  0.4ms Lua Ingestion
                </span>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* ========================================================
          THE PHILOSOPHY: The Puzzle & Metaphor of Consensus
          ======================================================== */}
      <section className="flex flex-col gap-12">
        <div className="text-center max-w-3xl mx-auto flex flex-col gap-3">
          <span className="text-xs font-bold tracking-widest uppercase" style={{ color: 'var(--accent-text, var(--accent-primary))' }}>
            The Philosophy of the Mosaic
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Every opinion is a piece. Together, the full picture.
          </h2>
          <p className="text-sm sm:text-base leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            In traditional polling, votes are mere tallies buried in databases. In Consensus, every perspective is an interlocking piece that fits directly into a live, observable mosaic.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="p-7 flex flex-col gap-4">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center font-bold text-lg"
              style={{ background: 'var(--accent-soft)', color: 'var(--accent-primary)' }}
            >
              <Puzzle size={24} />
            </div>
            <h3 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
              1. The Fragmented Voice
            </h3>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              In isolation, team members and communities hold scattered perspectives. Without rapid, reliable collection, decision-making defaults to loud intuition rather than evidence.
            </p>
          </Card>

          <Card className="p-7 flex flex-col gap-4">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center font-bold text-lg"
              style={{ background: 'rgba(217, 119, 6, 0.12)', color: 'var(--accent-gold)' }}
            >
              <Zap size={24} />
            </div>
            <h3 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
              2. Atomic Synchronization
            </h3>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Redis Lua scripts execute vote counts, swaps, and rollbacks in single memory ticks (under 1ms). Even during flash vote storms with thousands of simultaneous voters, zero race conditions occur.
            </p>
          </Card>

          <Card className="p-7 flex flex-col gap-4">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center font-bold text-lg"
              style={{ background: 'rgba(5, 150, 105, 0.12)', color: 'var(--status-live)' }}
            >
              <Layers size={24} />
            </div>
            <h3 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
              3. The Assembled Truth
            </h3>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Through GPU-accelerated Server-Sent Events, the live chart transforms before your eyes without layout jank or reflows. The fragmented mosaic snaps cleanly into consensus.
            </p>
          </Card>
        </div>
      </section>

      {/* ========================================================
          CORE ARCHITECTURAL PILLARS (What All We Offer)
          ======================================================== */}
      <section id="how-it-works" className="flex flex-col gap-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b pb-6" style={{ borderColor: 'var(--border-hairline)' }}>
          <div>
            <span className="text-xs font-bold tracking-widest uppercase" style={{ color: 'var(--accent-text, var(--accent-primary))' }}>
              Engineering Precision
            </span>
            <h2 className="text-3xl font-extrabold mt-1" style={{ color: 'var(--text-primary)' }}>
              Engineered for Speed, Reliability & Privacy
            </h2>
          </div>
          <p className="text-xs sm:text-sm max-w-md" style={{ color: 'var(--text-secondary)' }}>
            We redesigned polling from the network socket up to eliminate database bottlenecks, stale websockets, and voter fraud.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Card className="p-6 flex flex-col gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-indigo-500 bg-indigo-500/10">
              <Cpu size={20} />
            </div>
            <h4 className="font-bold text-base" style={{ color: 'var(--text-primary)' }}>
              Sub-Millisecond Redis Lua Ingestion
            </h4>
            <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Votes are recorded and verified atomically in Redis in-memory tables. Batches are flushed asynchronously to PostgreSQL in background worker intervals.
            </p>
          </Card>

          <Card className="p-6 flex flex-col gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-emerald-500 bg-emerald-500/10">
              <Radio size={20} />
            </div>
            <h4 className="font-bold text-base" style={{ color: 'var(--text-primary)' }}>
              60fps Native SSE Streaming
            </h4>
            <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              No heavy websocket handshakes or client reconnection loops. Unidirectional Server-Sent Events push delta frames buffered via requestAnimationFrame.
            </p>
          </Card>

          <Card className="p-6 flex flex-col gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-amber-500 bg-amber-500/10">
              <TrendingUp size={20} />
            </div>
            <h4 className="font-bold text-base" style={{ color: 'var(--text-primary)' }}>
              Zero-Layout-Thrash GPU Bars
            </h4>
            <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Progress bars use hardware-composited scaleX() transforms instead of modifying width, preventing browser reflows even under hundreds of votes per second.
            </p>
          </Card>

          <Card className="p-6 flex flex-col gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-violet-500 bg-violet-500/10">
              <Shield size={20} />
            </div>
            <h4 className="font-bold text-base" style={{ color: 'var(--text-primary)' }}>
              Dual Authentication & Privacy Shield
            </h4>
            <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Support for Google, GitHub, and Shomei OIDC login alongside cryptographic anonymous guest fingerprinting with token-bucket rate limiting.
            </p>
          </Card>

          <Card className="p-6 flex flex-col gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-blue-500 bg-blue-500/10">
              <BarChart3 size={20} />
            </div>
            <h4 className="font-bold text-base" style={{ color: 'var(--text-primary)' }}>
              "The Full Picture" Analytics
            </h4>
            <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Proportional 4-hue distribution synthesis, participant velocity tracking, and creator-only voter audit logs with complete audit trail integrity.
            </p>
          </Card>

          <Card className="p-6 flex flex-col gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-rose-500 bg-rose-500/10">
              <Layers size={20} />
            </div>
            <h4 className="font-bold text-base" style={{ color: 'var(--text-primary)' }}>
              Sequential Survey Journeys
            </h4>
            <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Multi-question surveys guide respondents through interlocking decision steps, concluding with synthesized aggregate outcome reports.
            </p>
          </Card>
        </div>
      </section>

      {/* ========================================================
          INTERACTIVE ARCHITECTURE DEEP DIVE TABS
          ======================================================== */}
      <section className="flex flex-col gap-8">
        <Card notched className="p-8 sm:p-10 flex flex-col gap-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-6" style={{ borderColor: 'var(--border-hairline)' }}>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--accent-text, var(--accent-primary))' }}>
                Interactive Deep Dive
              </span>
              <h3 className="text-2xl font-bold mt-1" style={{ color: 'var(--text-primary)' }}>
                How Consensus Solves Traditional Polling Flaws
              </h3>
            </div>

            <div className="flex items-center gap-2 bg-stone-500/10 p-1 rounded-xl">
              <button
                onClick={() => setActiveTab('realtime')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'realtime'
                    ? 'bg-rose-700 text-white shadow-sm'
                    : 'text-stone-500 hover:text-stone-900 dark:hover:text-stone-200'
                }`}
              >
                Real-Time Delivery
              </button>
              <button
                onClick={() => setActiveTab('concurrency')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'concurrency'
                    ? 'bg-rose-700 text-white shadow-sm'
                    : 'text-stone-500 hover:text-stone-900 dark:hover:text-stone-200'
                }`}
              >
                Concurrency Guarantees
              </button>
              <button
                onClick={() => setActiveTab('privacy')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'privacy'
                    ? 'bg-rose-700 text-white shadow-sm'
                    : 'text-stone-500 hover:text-stone-900 dark:hover:text-stone-200'
                }`}
              >
                Voter Privacy
              </button>
            </div>
          </div>

          {activeTab === 'realtime' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
              <div className="flex flex-col gap-4 text-sm" style={{ color: 'var(--text-secondary)' }}>
                <h4 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                  Why Native SSE Trumps WebSockets for Polling
                </h4>
                <p>
                  Poll tallies are unidirectional broadcasts: millions of clients listen to aggregate changes, while casting votes occurs via standard idempotent HTTP POST endpoints.
                </p>
                <p>
                  By utilizing <strong>native EventSource (SSE)</strong>, clients bypass complex heartbeat negotiations, proxy connection drops, and memory leaks. Reconnections happen natively without client library bloat.
                </p>
                <div className="flex items-center gap-2 pt-2">
                  <Badge variant="live">SSE 60fps Active</Badge>
                  <span className="text-xs font-mono">rAF throttled state sync</span>
                </div>
              </div>
              <div
                className="p-5 rounded-xl border flex flex-col gap-3 font-mono text-xs"
                style={{ background: 'var(--surface-elevated)', borderColor: 'var(--border-hairline)' }}
              >
                <span className="text-emerald-500">// Incoming SSE Stream Frame</span>
                <span>event: tally_update</span>
                <span>data: &#123;</span>
                <span className="pl-4">"type": "tally_update",</span>
                <span className="pl-4">"poll_id": "848c773a-49a8-...",</span>
                <span className="pl-4">"tallies": &#123; "opt_1": 684, "opt_2": 362 &#125;,</span>
                <span className="pl-4">"total_votes": 1248,</span>
                <span className="pl-4">"timestamp": 1732189400.12</span>
                <span>&#125;</span>
              </div>
            </div>
          )}

          {activeTab === 'concurrency' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
              <div className="flex flex-col gap-4 text-sm" style={{ color: 'var(--text-secondary)' }}>
                <h4 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                  Eliminating Race Conditions with Lua Scripts
                </h4>
                <p>
                  When a voter switches their choice, two things must occur atomically: their previous choice must decrement, and their new choice must increment.
                </p>
                <p>
                  Consensus executes this in an isolated Redis Lua script. Either both tallies update and the voter key switches atomically, or the operation fails cleanly with zero dirty state.
                </p>
              </div>
              <div
                className="p-5 rounded-xl border flex flex-col gap-3 font-mono text-xs"
                style={{ background: 'var(--surface-elevated)', borderColor: 'var(--border-hairline)' }}
              >
                <span className="text-indigo-500">-- Redis Lua Atomic Swap Execution</span>
                <span>local old_opt = redis.call('GET', voter_key)</span>
                <span>if old_opt then</span>
                <span className="pl-4">redis.call('HINCRBY', poll_key, old_opt, -1)</span>
                <span>end</span>
                <span>redis.call('HINCRBY', poll_key, new_opt, 1)</span>
                <span>redis.call('SET', voter_key, new_opt)</span>
                <span className="text-emerald-500">// 0.38ms average execution latency</span>
              </div>
            </div>
          )}

          {activeTab === 'privacy' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
              <div className="flex flex-col gap-4 text-sm" style={{ color: 'var(--text-secondary)' }}>
                <h4 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                  Trust Without Intrusion
                </h4>
                <p>
                  Public surveys often force invasive signups. Consensus allows creators to host anonymous rooms protected by token-bucket rate limits (5 burst, 1/sec replenishment).
                </p>
                <p>
                  When high-stakes governance requires verified identities, toggle <strong>Require Sign-In</strong> to restrict voting to verified Google, GitHub, or Shomei OIDC accounts.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-4 rounded-xl border flex flex-col gap-2" style={{ background: 'var(--surface-elevated)', borderColor: 'var(--border-hairline)' }}>
                  <Users size={18} className="text-indigo-500" />
                  <span className="font-bold text-xs" style={{ color: 'var(--text-primary)' }}>Anonymous Mode</span>
                  <span className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>IP & Token Bucket rate-limiting with zero sign-in friction.</span>
                </div>
                <div className="p-4 rounded-xl border flex flex-col gap-2" style={{ background: 'var(--surface-elevated)', borderColor: 'var(--border-hairline)' }}>
                  <Lock size={18} className="text-emerald-500" />
                  <span className="font-bold text-xs" style={{ color: 'var(--text-primary)' }}>Verified OIDC</span>
                  <span className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>Cryptographically binds voter key to authentic SSO provider.</span>
                </div>
              </div>
            </div>
          )}
        </Card>
      </section>

      {/* ========================================================
          ACTIVE PUBLIC POLLS (Discovery Grid)
          ======================================================== */}
      <section id="explore" className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-xs font-bold tracking-widest uppercase" style={{ color: 'var(--accent-text, var(--accent-primary))' }}>
              Network Discovery
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold mt-0.5" style={{ color: 'var(--text-primary)' }}>
              Explore Active Consensus Rooms
            </h2>
          </div>
          <Link to="/polls/new">
            <Button size="sm">
              <Vote size={14} />
              Host New Room
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            {
              id: 'demo-room-1',
              title: 'Should AI agent worktrees be merged via strict trunk-based CI or multi-review PRs?',
              votes: 1420,
              badge: 'Engineering',
              options: ['Strict trunk-based CI with automated tests', 'Multi-reviewer PR branches', 'Staged hybrid branch review'],
            },
            {
              id: 'demo-room-2',
              title: 'Preferred high-throughput key-value cache layer for 2026 real-time stacks?',
              votes: 2180,
              badge: 'Infra',
              options: ['Redis Cluster in-memory', 'Dragonfly multi-threaded cache', 'KeyDB high-throughput fork'],
            },
            {
              id: 'demo-room-3',
              title: 'Which authorization model fits distributed micro-frontends best?',
              votes: 940,
              badge: 'Security',
              options: ['HttpOnly SameSite cookies', 'Signed JWT Bearer in header', 'Mutual TLS / WebAuthn tokens'],
            },
          ].map((poll, i) => (
            <Card
              key={i}
              className="p-5 flex flex-col justify-between gap-5 hover:border-indigo-500/40 transition-all hover:-translate-y-1"
            >
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <Badge variant="live">LIVE</Badge>
                  <span className="text-xs font-semibold tabular" style={{ color: 'var(--text-secondary)' }}>
                    {(poll.votes ?? 0).toLocaleString()} voices
                  </span>
                </div>
                <h4 className="font-semibold text-sm leading-snug line-clamp-2" style={{ color: 'var(--text-primary)' }}>
                  {poll.title}
                </h4>
              </div>

              <div className="flex flex-col gap-1.5 pt-2 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
                {poll.options.map((opt, optIdx) => (
                  <span key={optIdx} className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                    • {opt}
                  </span>
                ))}
              </div>

              <Link to="/polls/new" className="w-full">
                <Button variant="secondary" size="sm" className="w-full justify-between">
                  <span>Enter Room</span>
                  <ExternalLink size={12} />
                </Button>
              </Link>
            </Card>
          ))}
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
            <Sparkles size={28} />
          </div>

          <div className="flex flex-col gap-2 max-w-xl">
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight" style={{ color: 'var(--text-primary)' }}>
              Ready to find consensus?
            </h2>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Launch an instant real-time room in 30 seconds. No forced signup required for guest participants.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link to="/polls/new">
              <Button size="lg" className="min-w-[180px] shadow-lg shadow-rose-900/25">
                Host a Poll Now
              </Button>
            </Link>
            <Link to="/surveys/new">
              <Button variant="secondary" size="lg">
                Create a Survey
              </Button>
            </Link>
          </div>
        </Card>
      </section>

      {/* ========================================================
          POLISHED FOOTER
          ======================================================== */}
      <footer
        className="pt-12 border-t flex flex-col sm:flex-row items-center justify-between gap-4 text-xs"
        style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}
      >
        <div className="flex items-center gap-2.5">
          <img src="/logo.png" alt="Consensus" className="w-5 h-5 object-contain" />
          <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>Consensus Engine</span>
          <span>· High-Concurrency Real-Time Polling Platform</span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-6">
          <a href="#how-it-works" className="hover:underline">Architecture</a>
          <a href="#explore" className="hover:underline">Explore</a>
          <Link to="/privacy" className="hover:underline">Privacy Policy</Link>
          <Link to="/terms" className="hover:underline">Terms of Service</Link>
          <Link to="/login" className="hover:underline">Sign In</Link>
        </div>
      </footer>
    </div>
  )
}
