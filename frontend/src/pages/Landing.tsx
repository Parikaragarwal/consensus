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
  BarChart3,
  Layers,
  ChevronRight,
  Users,
  Lock,
  PlusCircle,
  RefreshCw,
} from 'lucide-react'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Badge } from '../components/ui/Badge'
import { LiveBar } from '../components/polls/LiveBar'

interface FruitOption {
  id: string
  emoji: string
  text: string
  count: number
}

const INITIAL_FRUIT_POLL: FruitOption[] = [
  { id: 'mango', emoji: '🥭', text: 'Mango', count: 482 },
  { id: 'strawberry', emoji: '🍓', text: 'Strawberry', count: 374 },
  { id: 'apple', emoji: '🍎', text: 'Crisp Apple', count: 239 },
  { id: 'blueberry', emoji: '🫐', text: 'Blueberry', count: 153 },
]

export default function Landing() {
  const navigate = useNavigate()
  const [joinInput, setJoinInput] = useState('')
  const [isValidId, setIsValidId] = useState(false)

  // Interactive Live Fruit Poll Preview State (supports real vote-swapping)
  const [fruitVotes, setFruitVotes] = useState<FruitOption[]>(INITIAL_FRUIT_POLL)
  const [userVotedOpt, setUserVotedOpt] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'share' | 'swap' | 'access'>('share')

  const totalFruitVotes = fruitVotes.reduce((sum, item) => sum + item.count, 0)

  // UUID validation
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

  useEffect(() => {
    let clean = joinInput.trim()
    if (clean.includes('/polls/')) {
      clean = clean.split('/polls/').pop()?.split('?')[0] || ''
    }
    setIsValidId(uuidRegex.test(clean))
  }, [joinInput])

  // Gentle ambient simulated activity so the live card feels alive
  useEffect(() => {
    const timer = setInterval(() => {
      setFruitVotes(prev => {
        const randIndex = Math.floor(Math.random() * prev.length)
        return prev.map((item, idx) =>
          idx === randIndex ? { ...item, count: item.count + 1 } : item
        )
      })
    }, 4000)
    return () => clearInterval(timer)
  }, [])

  // True mutable vote-swap behavior: decrement old choice, increment new choice
  const handleSimulatedVote = (optionId: string) => {
    if (userVotedOpt === optionId) return
    setFruitVotes(prev =>
      prev.map(opt => {
        if (opt.id === optionId) {
          return { ...opt, count: opt.count + 1 }
        }
        if (opt.id === userVotedOpt) {
          return { ...opt, count: Math.max(0, opt.count - 1) }
        }
        return opt
      })
    )
    setUserVotedOpt(optionId)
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-28 flex flex-col gap-24 sm:gap-28">
      {/* ========================================================
          HERO SECTION: Crystal-Clear Product Pitch + High-Visibility CTAs
          ======================================================== */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-10 items-center pt-4">
        {/* Left Column: Product Value & Pushed CTAs */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          <div
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-bold w-fit tracking-wide shadow-sm"
            style={{
              background: 'var(--surface-elevated)',
              color: 'var(--accent-text)',
              border: '1.5px solid var(--border-control)',
            }}
          >
            <Sparkles size={14} className="shrink-0" />
            <span>Instant Live Polls, Surveys &amp; Audience Q&amp;A</span>
          </div>

          <h1
            className="hero-headline font-extrabold"
            style={{ color: 'var(--text-primary)' }}
          >
            Create live polls &amp; surveys. See answers in{' '}
            <span
              className="italic font-serif font-normal underline decoration-amber-500/60 decoration-wavy underline-offset-4"
              style={{ color: 'var(--accent-text)' }}
            >
              real time
            </span>
            .
          </h1>

          <p
            className="text-base sm:text-lg max-w-2xl leading-relaxed font-medium"
            style={{ color: 'var(--text-secondary)' }}
          >
            Launch a poll in seconds, share a scannable QR code or link, and watch votes update live on any screen.
            Guests can vote with one tap—no sign-up required.
          </p>

          {/* Pushed, High-Affordance Primary Action Dock */}
          <div className="flex flex-wrap items-center gap-3.5 pt-1">
            <Link to="/polls/new">
              <Button size="lg" className="gap-2 text-base px-6 py-3">
                <PlusCircle size={18} />
                <span>Create a Poll</span>
                <ArrowRight size={16} />
              </Button>
            </Link>

            <Link to="/surveys/new">
              <Button variant="secondary" size="lg" className="gap-2 text-base px-5 py-3">
                <Layers size={17} />
                <span>Create a Survey</span>
              </Button>
            </Link>

            <Link to="/profile">
              <Button variant="secondary" size="lg" className="gap-2 text-base px-5 py-3">
                <BarChart3 size={17} />
                <span>Analyze &amp; Manage Polls</span>
              </Button>
            </Link>
          </div>

          {/* Recessed Join via Room ID / Link */}
          <Card className="p-4 sm:p-5 max-w-xl flex flex-col gap-2.5">
            <label
              htmlFor="join-room-input"
              className="text-xs font-bold uppercase tracking-wider"
              style={{ color: 'var(--text-primary)' }}
            >
              Already have a Poll ID or Link? Join directly
            </label>
            <form onSubmit={handleJoinSubmit} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div
                className="relative flex-1 rounded-xl transition-all duration-200"
                style={{
                  border: isValidId
                    ? '2px solid var(--accent-primary)'
                    : '1.5px solid var(--border-control)',
                  background: 'var(--surface-sunken)',
                }}
              >
                <input
                  id="join-room-input"
                  type="text"
                  placeholder="Paste Poll Link or UUID (e.g. 848c773a-...)"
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
                size="md"
                className="shrink-0 py-2.5 px-5"
              >
                <span>Join Poll</span>
                <ChevronRight size={16} />
              </Button>
            </form>
          </Card>
        </div>

        {/* Right Column: Relatable Interactive Demo Card ("Favorite Fruit?") */}
        <div className="lg:col-span-5 flex justify-center lg:justify-end">
          <div className="w-full max-w-md transform lg:rotate-1 hover:rotate-0 transition-transform duration-500 ease-out">
            <Card notched elevated className="p-6 sm:p-7 flex flex-col gap-5 border-rose-500/30">
              <div
                className="flex items-start justify-between gap-3 border-b pb-4"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <div className="flex flex-col gap-1">
                  <span
                    className="text-xs font-bold tracking-wider uppercase font-mono"
                    style={{ color: 'var(--accent-text)' }}
                  >
                    Interactive Demo · {totalFruitVotes.toLocaleString()} votes
                  </span>
                  <h2 className="font-extrabold text-lg sm:text-xl leading-snug" style={{ color: 'var(--text-primary)' }}>
                    What is your favorite fruit?
                  </h2>
                </div>
                <Badge variant="live" className="shrink-0">LIVE</Badge>
              </div>

              {/* Clickable fruit options */}
              <div className="flex flex-col gap-3">
                {fruitVotes.map(opt => {
                  const isSelected = userVotedOpt === opt.id
                  const pct = totalFruitVotes > 0 ? ((opt.count / totalFruitVotes) * 100).toFixed(1) : '0.0'
                  return (
                    <button
                      type="button"
                      key={opt.id}
                      onClick={() => handleSimulatedVote(opt.id)}
                      className="w-full text-left p-3.5 rounded-xl flex flex-col gap-2 cursor-pointer transition-all duration-200 select-none hover:scale-[1.01]"
                      style={{
                        background: isSelected ? 'var(--accent-soft)' : 'var(--surface-sunken)',
                        border: isSelected
                          ? '2px solid var(--accent-primary)'
                          : '1.5px solid var(--border-hairline)',
                      }}
                    >
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-semibold flex items-center gap-2 pr-2" style={{ color: 'var(--text-primary)' }}>
                          <span aria-hidden="true">{opt.emoji}</span>
                          <span>{opt.text}</span>
                          {isSelected && (
                            <span
                              className="text-[11px] font-bold px-2 py-0.5 rounded-full"
                              style={{ background: 'var(--accent-primary)', color: '#FFFFFF' }}
                            >
                              Your Vote
                            </span>
                          )}
                        </span>
                        <span className="font-bold font-mono text-sm tabular shrink-0" style={{ color: 'var(--accent-text)' }}>
                          {pct}%
                        </span>
                      </div>
                      <LiveBar percentage={parseFloat(pct)} />
                    </button>
                  )
                })}
              </div>

              <div
                className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t text-xs font-medium"
                style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}
              >
                <span className="flex items-center gap-1.5">
                  <CheckCircle size={14} className="text-emerald-500 shrink-0" />
                  {userVotedOpt ? 'Vote locked! Click another fruit to swap.' : 'Click any fruit to cast a live test vote'}
                </span>
                <Link
                  to="/polls/new"
                  className="font-bold hover:underline inline-flex items-center gap-1"
                  style={{ color: 'var(--accent-text)' }}
                >
                  <span>Make your own</span>
                  <ArrowRight size={12} />
                </Link>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* ========================================================
          HOW IT WORKS: 3 Crystal-Clear Steps
          ======================================================== */}
      <section className="flex flex-col gap-10">
        <div className="text-center max-w-3xl mx-auto flex flex-col gap-3">
          <span className="text-xs font-bold tracking-widest uppercase" style={{ color: 'var(--accent-text)' }}>
            How Consensus Works
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            From question to live consensus in 3 simple steps
          </h2>
          <p className="text-base leading-relaxed font-medium" style={{ color: 'var(--text-secondary)' }}>
            Built for town halls, classrooms, team standups, and live events where you want instant answers without friction.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="p-7 flex flex-col gap-4">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center font-bold text-lg"
              style={{ background: 'var(--accent-soft)', color: 'var(--accent-text)' }}
            >
              <PlusCircle size={24} />
            </div>
            <h3 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
              1. Build Your Poll in Seconds
            </h3>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Add your question and choices, pick single or multi-select, set optional start/end times, and preview the voter view live before publishing.
            </p>
          </Card>

          <Card className="p-7 flex flex-col gap-4">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center font-bold text-lg"
              style={{ background: 'var(--accent-gold-soft)', color: 'var(--accent-gold)' }}
            >
              <QrCode size={24} />
            </div>
            <h3 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
              2. Share via QR Code or Link
            </h3>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Every poll automatically gets a scannable QR Room Pass, a direct share link, and fullscreen Projector Mode so audiences join in one scan.
            </p>
          </Card>

          <Card className="p-7 flex flex-col gap-4">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center font-bold text-lg"
              style={{ background: 'rgba(16, 185, 129, 0.14)', color: 'var(--status-live)' }}
            >
              <BarChart3 size={24} />
            </div>
            <h3 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
              3. Watch Live Results &amp; Analytics
            </h3>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Votes stream smoothly without refreshing the page. Hosts can open/close voting anytime and inspect full analytics and voter breakdowns.
            </p>
          </Card>
        </div>
      </section>

      {/* ========================================================
          QUICK-START TEMPLATES (Everyday Relatable Polls)
          ======================================================== */}
      <section id="explore" className="flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold tracking-widest uppercase" style={{ color: 'var(--accent-text)' }}>
              Ready-to-Launch Templates
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold mt-1" style={{ color: 'var(--text-primary)' }}>
              Start with a popular poll idea
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/polls/new">
              <Button size="md" className="gap-1.5">
                <Vote size={15} />
                <span>Blank Poll</span>
              </Button>
            </Link>
            <Link to="/profile">
              <Button variant="secondary" size="md" className="gap-1.5">
                <BarChart3 size={15} />
                <span>View Analytics</span>
              </Button>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            {
              title: 'Where should we go for Friday team lunch?',
              category: 'Team & Social',
              votes: 'Quick 1-click template',
              options: ['Wood-fired Pizza', 'Ramen Bar', 'Taco Stand'],
            },
            {
              title: 'Which time slot works best for our weekly sync?',
              category: 'Scheduling',
              votes: 'Great for remote teams',
              options: ['Tuesday 10:00 AM', 'Wednesday 2:00 PM', 'Thursday 4:00 PM'],
            },
            {
              title: 'What movie should we watch for Friday night?',
              category: 'Friends & Community',
              votes: 'Instant guest voting',
              options: ['Sci-Fi Adventure', 'Classic Comedy', 'Mystery Thriller'],
            },
          ].map((template, i) => {
            const templateUrl = `/polls/new?title=${encodeURIComponent(template.title)}&options=${encodeURIComponent(template.options.join('||'))}`
            return (
              <Card
                key={i}
                className="p-6 flex flex-col justify-between gap-5 hover:-translate-y-1 transition-all"
              >
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="gold">{template.category}</Badge>
                    <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      {template.votes}
                    </span>
                  </div>
                  <h3 className="font-bold text-base leading-snug" style={{ color: 'var(--text-primary)' }}>
                    {template.title}
                  </h3>
                </div>

                <div className="flex flex-col gap-1.5 pt-3 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
                  {template.options.map((opt, optIdx) => (
                    <span key={optIdx} className="text-sm font-medium truncate" style={{ color: 'var(--text-secondary)' }}>
                      • {opt}
                    </span>
                  ))}
                </div>

                <Link to={templateUrl} className="w-full">
                  <Button variant="secondary" size="md" className="w-full justify-between">
                    <span>Use This Template</span>
                    <ExternalLink size={14} />
                  </Button>
                </Link>
              </Card>
            )
          })}
        </div>
      </section>

      {/* ========================================================
          PRODUCT CAPABILITIES GRID
          ======================================================== */}
      <section id="how-it-works" className="flex flex-col gap-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b pb-6" style={{ borderColor: 'var(--border-hairline)' }}>
          <div>
            <span className="text-xs font-bold tracking-widest uppercase" style={{ color: 'var(--accent-text)' }}>
              Why Consensus
            </span>
            <h2 className="text-3xl font-extrabold mt-1" style={{ color: 'var(--text-primary)' }}>
              Everything you need to run live polls effortlessly
            </h2>
          </div>
          <p className="text-sm max-w-md font-medium" style={{ color: 'var(--text-secondary)' }}>
            Simple for everyday questions, powered by an ultra-fast Redis &amp; SSE engine so big crowds never slow you down.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Card className="p-6 flex flex-col gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-rose-500 bg-rose-500/15">
              <QrCode size={20} />
            </div>
            <h3 className="font-bold text-base" style={{ color: 'var(--text-primary)' }}>
              QR Room Pass &amp; Projector Mode
            </h3>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Put a high-contrast fullscreen QR code on any meeting room or lecture screen so people can scan and vote from their phones in seconds.
            </p>
          </Card>

          <Card className="p-6 flex flex-col gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-emerald-500 bg-emerald-500/15">
              <Radio size={20} />
            </div>
            <h3 className="font-bold text-base" style={{ color: 'var(--text-primary)' }}>
              Live Results Without Refreshing
            </h3>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Watch bars and percentages glide smoothly at 60fps as votes arrive in real time—even when hundreds of people vote at once.
            </p>
          </Card>

          <Card className="p-6 flex flex-col gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-amber-500 bg-amber-500/15">
              <RefreshCw size={20} />
            </div>
            <h3 className="font-bold text-base" style={{ color: 'var(--text-primary)' }}>
              Change Your Mind Safely
            </h3>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Tapped the wrong option? Click a different choice anytime and your vote swaps cleanly with zero duplicate counting.
            </p>
          </Card>

          <Card className="p-6 flex flex-col gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-violet-500 bg-violet-500/15">
              <Shield size={20} />
            </div>
            <h3 className="font-bold text-base" style={{ color: 'var(--text-primary)' }}>
              Guest-Friendly or Verified Login
            </h3>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Allow instant guest voting with anti-spam protection, or require Google, GitHub, or Shomei sign-in for verified team votes.
            </p>
          </Card>

          <Card className="p-6 flex flex-col gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-blue-500 bg-blue-500/15">
              <BarChart3 size={20} />
            </div>
            <h3 className="font-bold text-base" style={{ color: 'var(--text-primary)' }}>
              Clear Breakdown &amp; Host Controls
            </h3>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Return to your dashboard anytime to pause/reopen voting, edit schedules, inspect unique voter counts, or review audit logs.
            </p>
          </Card>

          <Card className="p-6 flex flex-col gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-indigo-500 bg-indigo-500/15">
              <Layers size={20} />
            </div>
            <h3 className="font-bold text-base" style={{ color: 'var(--text-primary)' }}>
              Multi-Question Surveys
            </h3>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Need more than one question? Chain multiple polls together into a clean step-by-step survey journey.
            </p>
          </Card>
        </div>
      </section>

      {/* ========================================================
          INTERACTIVE PRODUCT DEEP DIVE TABS
          ======================================================== */}
      <section className="flex flex-col gap-8">
        <Card notched className="p-7 sm:p-10 flex flex-col gap-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-6" style={{ borderColor: 'var(--border-hairline)' }}>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--accent-text)' }}>
                Built for Real Crowds
              </span>
              <h2 className="text-2xl font-extrabold mt-1" style={{ color: 'var(--text-primary)' }}>
                Designed for effortless hosting &amp; trustworthy tallies
              </h2>
            </div>

            <div
              className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl"
              style={{ background: 'var(--surface-sunken)', border: '1px solid var(--border-hairline)' }}
            >
              <button
                type="button"
                onClick={() => setActiveTab('share')}
                className="px-3.5 py-2 rounded-lg text-xs font-bold transition-all"
                style={{
                  background: activeTab === 'share' ? 'var(--accent-primary)' : 'transparent',
                  color: activeTab === 'share' ? '#FFFFFF' : 'var(--text-secondary)',
                }}
              >
                QR &amp; Live Broadcast
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('swap')}
                className="px-3.5 py-2 rounded-lg text-xs font-bold transition-all"
                style={{
                  background: activeTab === 'swap' ? 'var(--accent-primary)' : 'transparent',
                  color: activeTab === 'swap' ? '#FFFFFF' : 'var(--text-secondary)',
                }}
              >
                Atomic Speed &amp; Swaps
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('access')}
                className="px-3.5 py-2 rounded-lg text-xs font-bold transition-all"
                style={{
                  background: activeTab === 'access' ? 'var(--accent-primary)' : 'transparent',
                  color: activeTab === 'access' ? '#FFFFFF' : 'var(--text-secondary)',
                }}
              >
                Access &amp; Privacy
              </button>
            </div>
          </div>

          {activeTab === 'share' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
              <div className="flex flex-col gap-4 text-sm sm:text-base" style={{ color: 'var(--text-secondary)' }}>
                <h3 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
                  Share with a room full of people in 2 seconds
                </h3>
                <p>
                  Every room gives you an instant QR code, short room ID, and fullscreen <strong>Projector Mode</strong>. Participants scan, vote from any phone, and see results move live together.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link to="/polls/new">
                    <Button size="md" className="gap-1.5">
                      <PlusCircle size={15} />
                      <span>Try the Poll Builder</span>
                    </Button>
                  </Link>
                </div>
              </div>
              <div
                className="p-6 rounded-xl border flex flex-col gap-3 text-sm"
                style={{ background: 'var(--surface-sunken)', borderColor: 'var(--border-control)' }}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold" style={{ color: 'var(--text-primary)' }}>Live Room Stream</span>
                  <Badge variant="live">60fps SSE</Badge>
                </div>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  Lightweight Server-Sent Events keep every viewer in sync automatically—no manual page reloads and automatic recovery on flaky mobile Wi-Fi.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'swap' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
              <div className="flex flex-col gap-4 text-sm sm:text-base" style={{ color: 'var(--text-secondary)' }}>
                <h3 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
                  Sub-millisecond votes without database bottlenecks
                </h3>
                <p>
                  When hundreds of people vote at once, Consensus processes tallies and vote swaps atomically in Redis memory first—then batches durable writes safely to PostgreSQL in the background.
                </p>
              </div>
              <div
                className="p-5 rounded-xl border flex flex-col gap-2.5 font-mono text-xs"
                style={{ background: 'var(--surface-sunken)', borderColor: 'var(--border-control)', color: 'var(--text-primary)' }}
              >
                <span className="font-bold" style={{ color: 'var(--accent-text)' }}>-- Atomic Mutable Vote Swap (Redis Lua)</span>
                <span>1. Verify chosen option exists in poll</span>
                <span>2. Decrement previous choice (-1) if swapping</span>
                <span>3. Increment new choice (+1) &amp; publish live update</span>
                <span className="text-emerald-500 font-semibold">✓ Zero race conditions under burst traffic</span>
              </div>
            </div>
          )}

          {activeTab === 'access' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
              <div className="flex flex-col gap-4 text-sm sm:text-base" style={{ color: 'var(--text-secondary)' }}>
                <h3 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
                  Open for guests or verified with OAuth
                </h3>
                <p>
                  Run friction-free public polls with smart anti-spam protection, or flip <strong>Require Sign-In</strong> in Host Controls to restrict voting to Google, GitHub, or Shomei accounts.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-4 rounded-xl border flex flex-col gap-2" style={{ background: 'var(--surface-sunken)', borderColor: 'var(--border-control)' }}>
                  <Users size={18} className="text-indigo-500" />
                  <span className="font-bold text-xs" style={{ color: 'var(--text-primary)' }}>Guest Mode</span>
                  <span className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>Zero-signup voting protected by deduplication and rate limits.</span>
                </div>
                <div className="p-4 rounded-xl border flex flex-col gap-2" style={{ background: 'var(--surface-sunken)', borderColor: 'var(--border-control)' }}>
                  <Lock size={18} className="text-emerald-500" />
                  <span className="font-bold text-xs" style={{ color: 'var(--text-primary)' }}>Verified Sign-In</span>
                  <span className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>Authenticate voters with Google, GitHub, or Shomei OIDC.</span>
                </div>
              </div>
            </div>
          )}
        </Card>
      </section>

      {/* ========================================================
          FINAL HIGH-CONVERSION CTA BANNER
          ======================================================== */}
      <section className="relative">
        <Card notched elevated className="p-8 sm:p-12 text-center flex flex-col items-center gap-6 border-rose-500/30">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg"
            style={{ background: 'var(--accent-cta, var(--accent-primary))', color: '#FFFFFF' }}
          >
            <Zap size={26} />
          </div>

          <div className="flex flex-col gap-2 max-w-xl">
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight" style={{ color: 'var(--text-primary)' }}>
              Ready to ask your audience?
            </h2>
            <p className="text-base leading-relaxed font-medium" style={{ color: 'var(--text-secondary)' }}>
              Create your first live poll in under 30 seconds, share the QR code, and inspect real-time analytics.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3.5">
            <Link to="/polls/new">
              <Button size="lg" className="min-w-[180px] gap-2">
                <PlusCircle size={18} />
                <span>Create a Poll</span>
              </Button>
            </Link>
            <Link to="/surveys/new">
              <Button variant="secondary" size="lg" className="gap-2">
                <Layers size={17} />
                <span>Create a Survey</span>
              </Button>
            </Link>
            <Link to="/profile">
              <Button variant="secondary" size="lg" className="gap-2">
                <BarChart3 size={17} />
                <span>Analyze Polls</span>
              </Button>
            </Link>
          </div>
        </Card>
      </section>

      {/* ========================================================
          POLISHED FOOTER
          ======================================================== */}
      <footer
        className="pt-10 border-t flex flex-col sm:flex-row items-center justify-between gap-4 text-xs sm:text-sm font-medium"
        style={{ borderColor: 'var(--border-control)', color: 'var(--text-secondary)' }}
      >
        <div className="flex items-center gap-2.5">
          <img src="/logo.png" alt="Consensus" className="w-5 h-5 object-contain" />
          <span className="font-bold" style={{ color: 'var(--text-primary)' }}>Consensus</span>
          <span>· Live Polls, Surveys &amp; Real-Time Analytics</span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-6">
          <Link to="/polls/new" className="hover:underline">Create Poll</Link>
          <Link to="/surveys/new" className="hover:underline">Create Survey</Link>
          <Link to="/profile" className="hover:underline">My Polls &amp; Analytics</Link>
          <Link to="/privacy" className="hover:underline">Privacy Policy</Link>
          <Link to="/terms" className="hover:underline">Terms of Service</Link>
        </div>
      </footer>
    </div>
  )
}
