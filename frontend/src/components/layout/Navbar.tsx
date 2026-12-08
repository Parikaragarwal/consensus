import { useState, useEffect, useCallback } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { Sun, Moon, LogOut, User, Plus, BarChart3, Layers } from 'lucide-react'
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
        scrolled
          ? 'navbar-scrolled'
          : 'backdrop-blur-md border-b border-transparent',
      )}
    >
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Logo */}
        <Link
          to="/"
          className="flex items-center gap-2.5 font-bold text-xl tracking-tight shrink-0"
          style={{ color: 'var(--text-primary)' }}
        >
          <img
            src="/logo.png"
            alt="Consensus"
            className="w-8 h-8 object-contain transition-transform hover:scale-105"
          />
          <span className="font-extrabold tracking-tight">Consensus</span>
        </Link>

        {/* Center / Quick Product Links */}
        <div className="hidden md:flex items-center gap-1.5">
          <Link
            to="/polls/new"
            className={clsx(
              'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold transition-all',
              pathname === '/polls/new' ? 'shadow-sm' : 'hover:opacity-85',
            )}
            style={{
              background: pathname === '/polls/new' ? 'var(--accent-soft)' : 'transparent',
              color: pathname === '/polls/new' ? 'var(--accent-text)' : 'var(--text-primary)',
            }}
          >
            <Plus size={15} />
            <span>Create Poll</span>
          </Link>

          <Link
            to="/surveys/new"
            className={clsx(
              'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold transition-all',
              pathname === '/surveys/new' ? 'shadow-sm' : 'hover:opacity-85',
            )}
            style={{
              background: pathname === '/surveys/new' ? 'var(--accent-soft)' : 'transparent',
              color: pathname === '/surveys/new' ? 'var(--accent-text)' : 'var(--text-primary)',
            }}
          >
            <Layers size={15} />
            <span>Create Survey</span>
          </Link>

          <Link
            to="/profile"
            className={clsx(
              'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold transition-all',
              pathname === '/profile' ? 'shadow-sm' : 'hover:opacity-85',
            )}
            style={{
              background: pathname === '/profile' ? 'var(--accent-soft)' : 'transparent',
              color: pathname === '/profile' ? 'var(--accent-text)' : 'var(--text-primary)',
            }}
          >
            <BarChart3 size={15} />
            <span>My Polls &amp; Analytics</span>
          </Link>
        </div>

        {/* Right side */}
        <div className="flex items-center gap-2.5 shrink-0">
          {/* Theme toggle */}
          <button
            onClick={handleThemeToggle}
            className={clsx(
              'w-9 h-9 rounded-full flex items-center justify-center transition-all duration-150',
              'hover:opacity-85 active:scale-95',
              iconFlipping && 'theme-icon-flip',
            )}
            style={{
              background: 'var(--surface-elevated)',
              border: '1.5px solid var(--border-control, var(--border-hairline))',
              color: 'var(--text-primary)',
            }}
            aria-label="Toggle theme"
          >
            {isDark ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          {user ? (
            <>
              {/* Prominent Create Poll button */}
              <Link
                to="/polls/new"
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all duration-150 hover:opacity-95 active:scale-95 shadow-md"
                style={{
                  background: 'var(--accent-cta, var(--accent-primary))',
                  color: '#FFFFFF',
                  textShadow: '0 1px 2px rgba(0, 0, 0, 0.35)',
                }}
              >
                <Plus size={15} />
                <span>Create Poll</span>
              </Link>

              {/* Username chip */}
              <Link
                to="/profile"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-all duration-150"
                style={{
                  background: 'var(--surface-elevated)',
                  border: '1.5px solid var(--border-control, var(--border-hairline))',
                  color: 'var(--text-primary)',
                }}
                title="My Polls, Host Controls & Analytics"
              >
                <User size={14} style={{ color: 'var(--accent-text)' }} />
                <span className="max-w-[96px] truncate">{user.username}</span>
              </Link>

              {/* Logout */}
              <button
                onClick={() => void handleLogout()}
                className="w-9 h-9 rounded-full flex items-center justify-center transition-all duration-150 hover:opacity-85 active:scale-95"
                style={{
                  background: 'var(--surface-elevated)',
                  border: '1.5px solid var(--border-control, var(--border-hairline))',
                  color: 'var(--text-primary)',
                }}
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOut size={16} />
              </button>
            </>
          ) : (
            <>
              <Link
                to="/polls/new"
                className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-bold transition-all duration-150 hover:opacity-95 active:scale-95 shadow-md"
                style={{
                  background: 'var(--accent-cta, var(--accent-primary))',
                  color: '#FFFFFF',
                  textShadow: '0 1px 2px rgba(0, 0, 0, 0.35)',
                }}
              >
                <Plus size={15} />
                <span>Create Poll</span>
              </Link>

              <Link
                to="/login"
                className="px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-150 hover:opacity-90 active:scale-95"
                style={{
                  background: 'var(--surface-elevated)',
                  border: '1.5px solid var(--border-control, var(--border-hairline))',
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
