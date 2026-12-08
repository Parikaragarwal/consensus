import { useState, useEffect, useCallback } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { Sun, Moon, LogOut, User, Plus, Layers, BarChart3 } from 'lucide-react'
import { clsx } from 'clsx'
import { useAuth } from '../../hooks/useAuth'
import { toggleTheme } from './PuzzleBackdrop'

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [scrolled, setScrolled] = useState(false)
  const [isDark, setIsDark] = useState(true)
  const [iconFlipping, setIconFlipping] = useState(false)

  useEffect(() => {
    setIsDark(document.documentElement.getAttribute('data-theme') === 'dark')
    const onScroll = () => setScrolled(window.scrollY > 40)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const observer = new MutationObserver(() => {
      setIsDark(document.documentElement.getAttribute('data-theme') === 'dark')
    })
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => observer.disconnect()
  }, [])

  const handleThemeToggle = useCallback(() => {
    setIconFlipping(true)
    toggleTheme()
    setTimeout(() => setIconFlipping(false), 400)
  }, [])

  const handleLogout = useCallback(async () => {
    await logout()
    navigate('/login')
  }, [logout, navigate])

  return (
    <header
      className={clsx(
        'fixed top-0 left-0 right-0 z-50 transition-all duration-300',
        scrolled && 'navbar-scrolled',
      )}
    >
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
        {/* Larger Brand Logo */}
        <Link
          to="/"
          className="flex items-center gap-3 font-extrabold text-xl sm:text-2xl tracking-tight shrink-0 px-2.5 py-1.5 rounded-xl transition-transform hover:scale-[1.02]"
          style={{ color: 'var(--text-primary)' }}
        >
          <img
            src="/logo.png"
            alt="Consensus"
            className="w-9 h-9 sm:w-10 sm:h-10 object-contain drop-shadow-sm"
          />
          <span className="font-extrabold tracking-tight">Consensus</span>
        </Link>

        {/* Elevated Center Pill Dock */}
        <div
          className="hidden md:flex items-center gap-1.5 p-1.5 rounded-2xl backdrop-blur-md shadow-sm"
          style={{
            background: 'var(--surface-card)',
            border: '1px solid var(--border-hairline)',
          }}
        >
          <Link
            to="/polls/new"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all hover:opacity-90"
            style={{
              background: pathname === '/polls/new' ? 'var(--accent-soft)' : 'transparent',
              color: pathname === '/polls/new' ? 'var(--accent-text)' : 'var(--text-primary)',
            }}
          >
            <Plus size={16} />
            <span>Create Poll</span>
          </Link>

          <Link
            to="/surveys/new"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all hover:opacity-90"
            style={{
              background: pathname === '/surveys/new' ? 'var(--accent-soft)' : 'transparent',
              color: pathname === '/surveys/new' ? 'var(--accent-text)' : 'var(--text-primary)',
            }}
          >
            <Layers size={16} />
            <span>Create Survey</span>
          </Link>

          <Link
            to="/profile"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all hover:opacity-90"
            style={{
              background: pathname === '/profile' ? 'var(--accent-soft)' : 'transparent',
              color: pathname === '/profile' ? 'var(--accent-text)' : 'var(--text-primary)',
            }}
          >
            <BarChart3 size={16} />
            <span>My Polls &amp; Analytics</span>
          </Link>
        </div>

        {/* Right side controls (larger & higher contrast) */}
        <div className="flex items-center gap-3 shrink-0">
          {/* Theme toggle */}
          <button
            onClick={handleThemeToggle}
            className={clsx(
              'w-10 h-10 rounded-full flex items-center justify-center transition-all duration-150 shadow-sm',
              'hover:opacity-85 active:scale-95',
              iconFlipping && 'theme-icon-flip',
            )}
            style={{
              background: 'var(--surface-elevated)',
              border: '1.5px solid var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
            aria-label="Toggle theme"
          >
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          {user ? (
            <>
              {/* Create poll CTA */}
              <Link
                to="/polls/new"
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all duration-150 hover:opacity-95 active:scale-95 shadow-md"
                style={{
                  background: 'var(--accent-primary)',
                  color: '#FFFFFF',
                  textShadow: '0 1px 2px rgba(0, 0, 0, 0.30)',
                }}
              >
                <Plus size={16} />
                <span>New Poll</span>
              </Link>

              {/* Username chip */}
              <Link
                to="/profile"
                className="flex items-center gap-2 px-3.5 py-2 rounded-full text-sm font-bold transition-all duration-150 shadow-sm"
                style={{
                  background: 'var(--surface-elevated)',
                  border: '1.5px solid var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
                title="Hosted Polls & Analytics"
              >
                <User size={15} style={{ color: 'var(--accent-text)' }} />
                <span>{user.username}</span>
              </Link>

              {/* Logout */}
              <button
                onClick={() => void handleLogout()}
                className="w-10 h-10 rounded-full flex items-center justify-center transition-all duration-150 hover:opacity-85 active:scale-95 shadow-sm"
                style={{
                  background: 'var(--surface-elevated)',
                  border: '1.5px solid var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
                aria-label="Sign out"
              >
                <LogOut size={17} />
              </button>
            </>
          ) : (
            <>
              <Link
                to="/polls/new"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all duration-150 hover:opacity-95 active:scale-95 shadow-md"
                style={{
                  background: 'var(--accent-primary)',
                  color: '#FFFFFF',
                  textShadow: '0 1px 2px rgba(0, 0, 0, 0.30)',
                }}
              >
                <Plus size={16} />
                <span>Create Poll</span>
              </Link>

              <Link
                to="/login"
                className="px-4 py-2.5 rounded-xl text-sm font-bold transition-all duration-150 hover:opacity-90 active:scale-95 shadow-sm"
                style={{
                  background: 'var(--surface-elevated)',
                  border: '1.5px solid var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              >
                Sign In
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  )
}
