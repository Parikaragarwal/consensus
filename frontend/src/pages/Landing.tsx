import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Sparkles, Zap, Radio, Shield, Vote, ExternalLink, CheckCircle } from 'lucide-react'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
import { LiveBar } from '../components/polls/LiveBar'

const SAMPLE_OPTIONS = [
  { text: 'Rust (Memory safety & raw throughput)', pct: 54.2, votes: 672 },
  { text: 'Go (Simplicity & goroutines)', pct: 28.6, votes: 355 },
  { text: 'TypeScript / Bun (Rapid iteration)', pct: 17.2, votes: 213 },
]

export default function Landing() {
  const navigate = useNavigate()
  const [joinInput, setJoinInput] = useState('')
  const [isValidId, setIsValidId] = useState(false)
  const [previewOptions, setPreviewOptions] = useState(SAMPLE_OPTIONS)

  // UUID pattern or full URL
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

  useEffect(() => {
    let clean = joinInput.trim()
    if (clean.includes('/polls/')) {
      clean = clean.split('/polls/').pop()?.split('?')[0] || ''
    }
    setIsValidId(uuidRegex.test(clean))
  }, [joinInput])

  // Subtle ambient pulse for the live preview card
  useEffect(() => {
    const timer = setInterval(() => {
      setPreviewOptions(prev =>
        prev.map(opt => ({
          ...opt,
          votes: opt.votes + Math.floor(Math.random() * 2),
        }))
      )
    }, 4500)
    return () => clearInterval(timer)
  }, [])

  const handleJoin = (e: React.FormEvent) => {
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-20 flex flex-col gap-24">
      {/* Hero Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        {/* Left Column */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold w-fit tracking-wide" style={{ background: 'var(--accent-soft)', color: 'var(--accent-primary)', border: '1px solid var(--border-hairline)' }}>
            <Sparkles size={13} />
            <span>High-Concurrency Real-Time Polling Engine</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1]" style={{ color: 'var(--text-primary)' }}>
            Every voice counts in{' '}
            <span
              className="italic font-serif underline decoration-amber-500/40 decoration-wavy"
              style={{ color: 'var(--accent-gold)' }}
            >
              Consensus
            </span>
          </h1>

          <p className="text-base sm:text-lg max-w-2xl leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Build instant real-time polls with zero layout thrash, sub-millisecond Redis atomicity, and smooth Server-Sent Events. Designed like a sunlit mosaic that captures consensus the split-second it forms.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Link to="/polls/new">
              <Button size="lg" className="shadow-lg">
                Create a Poll
                <ArrowRight size={16} />
              </Button>
            </Link>

            <a href="#explore">
              <Button variant="secondary" size="lg">
                Explore Live Polls
              </Button>
            </a>
          </div>

          {/* Recessed Join Socket */}
          <div className="pt-4">
            <span className="text-xs font-semibold uppercase tracking-wider block mb-2" style={{ color: 'var(--text-secondary)' }}>
              Join via Poll ID or Share Link
            </span>
            <form onSubmit={handleJoin} className="flex items-center gap-2 max-w-lg">
              <div
                className="relative flex-1 rounded-xl transition-all duration-200"
                style={{
                  border: isValidId ? '2px solid var(--accent-primary)' : '2px dashed var(--accent-gold)',
                  boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.06)',
                  background: 'var(--surface-elevated)',
                }}
              >
                <input
                  type="text"
                  placeholder="Paste UUID (e.g. 848c773a-...)"
                  value={joinInput}
                  onChange={e => setJoinInput(e.target.value)}
                  className="w-full px-4 py-2.5 text-sm bg-transparent outline-none font-mono"
                  style={{ color: 'var(--text-primary)' }}
                />
              </div>
              <Button
                type="submit"
                disabled={!isValidId}
                variant={isValidId ? 'primary' : 'secondary'}
                className="shrink-0"
              >
                Join Room
                <ArrowRight size={14} />
              </Button>
            </form>
          </div>
        </div>

        {/* Right Column: Tilted Hero Preview Card */}
        <div className="lg:col-span-5 flex justify-center lg:justify-end">
          <div
            className="w-full max-w-md transform lg:rotate-2 hover:rotate-0 transition-transform duration-500 ease-out"
          >
            <Card notched className="p-6 flex flex-col gap-5 border-amber-500/20">
              <div className="flex items-center justify-between border-b pb-4" style={{ borderColor: 'var(--border-hairline)' }}>
                <div className="flex flex-col">
                  <span className="text-[11px] font-bold tracking-widest uppercase" style={{ color: 'var(--accent-primary)' }}>
                    LIVE ROOM · 1,240 VOICES
                  </span>
                  <h3 className="font-bold text-base mt-1" style={{ color: 'var(--text-primary)' }}>
                    Primary backend for your 2026 core infra?
                  </h3>
                </div>
                <Badge variant="live">LIVE</Badge>
              </div>

              <div className="flex flex-col gap-3">
                {previewOptions.map((opt, i) => (
                  <div
                    key={i}
                    className="p-3 rounded-lg border flex flex-col gap-2 transition-all duration-300"
                    style={{
                      background: i === 0 ? 'var(--accent-soft)' : 'var(--surface-elevated)',
                      borderColor: i === 0 ? 'var(--accent-primary)' : 'var(--border-hairline)',
                    }}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                        {opt.text}
                      </span>
                      <span className="font-bold tabular" style={{ color: 'var(--accent-primary)' }}>
                        {opt.pct}%
                      </span>
                    </div>
                    <LiveBar percentage={opt.pct} />
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between pt-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
                <span className="flex items-center gap-1">
                  <CheckCircle size={13} className="text-emerald-500" />
                  Sub-ms Redis atomic tallying
                </span>
                <span className="font-mono text-[11px]">SSE Connected</span>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* Architecture Showcase Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="p-6 flex flex-col gap-3 hover:-translate-y-1 transition-transform duration-200">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'var(--accent-soft)', color: 'var(--accent-primary)' }}>
            <Zap size={20} />
          </div>
          <h3 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
            Redis Lua Atomicity
          </h3>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Single-script vote execution guarantees zero race conditions and instant vote swaps at peak concurrency.
          </p>
        </Card>

        <Card className="p-6 flex flex-col gap-3 hover:-translate-y-1 transition-transform duration-200">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(30, 142, 110, 0.12)', color: 'var(--status-live)' }}>
            <Radio size={20} />
          </div>
          <h3 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
            Native SSE Streaming
          </h3>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Server-Sent Events with keep-alive heartbeats and rAF state buffering ensure 60fps jitter-free live tallies.
          </p>
        </Card>

        <Card className="p-6 flex flex-col gap-3 hover:-translate-y-1 transition-transform duration-200">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(212, 154, 42, 0.14)', color: 'var(--accent-gold)' }}>
            <Shield size={20} />
          </div>
          <h3 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
            Privacy-First Auth
          </h3>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Support for Google, GitHub, and Shomei OIDC credentials alongside secure anonymous guest fingerprinting.
          </p>
        </Card>
      </section>

      {/* Explore Section */}
      <section id="explore" className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
              Explore Live Polls
            </h2>
            <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
              Participate in active consensus rooms running across the network.
            </p>
          </div>
          <Link to="/polls/new">
            <Button size="sm">
              <Vote size={14} />
              Host Room
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            {
              id: 'demo-poll-1',
              title: 'Should AI agent worktrees be merged via trunk-based CI or review PRs?',
              votes: 412,
              active: true,
              options: ['Strict trunk-based CI', 'Multi-reviewer PRs', 'Hybrid staged branch'],
            },
            {
              id: 'demo-poll-2',
              title: 'Preferred real-time state protocol for next-gen dashboards?',
              votes: 890,
              active: true,
              options: ['Server-Sent Events (SSE)', 'WebSockets', 'HTTP/3 WebTransport'],
            },
            {
              id: 'demo-poll-3',
              title: 'Which distributed database pattern fits high-concurrency voting?',
              votes: 620,
              active: true,
              options: ['Redis in-memory + async SQL flush', 'CockroachDB distributed SQL', 'ScyllaDB wide-column'],
            },
          ].map(p => (
            <Card key={p.id} className="p-5 flex flex-col justify-between gap-4 hover:border-amber-500/40 transition-colors">
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <Badge variant="live">Live Stream</Badge>
                  <span className="text-xs font-semibold tabular" style={{ color: 'var(--text-secondary)' }}>
                    {p.votes} votes
                  </span>
                </div>
                <h4 className="font-semibold text-sm leading-snug line-clamp-2" style={{ color: 'var(--text-primary)' }}>
                  {p.title}
                </h4>
              </div>

              <div className="flex flex-col gap-1.5 pt-2 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
                {p.options.map((opt, i) => (
                  <span key={i} className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                    • {opt}
                  </span>
                ))}
              </div>

              <Link to="/polls/new" className="w-full">
                <Button variant="secondary" size="sm" className="w-full justify-between">
                  <span>Cast Vote</span>
                  <ExternalLink size={12} />
                </Button>
              </Link>
            </Card>
          ))}
        </div>
      </section>
    </div>
  )
}
