import { useState, useEffect, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Sun, Moon, LogOut, User, Plus } from 'lucide-react'
import { clsx } from 'clsx'
import { useAuth } from '../../hooks/useAuth'
import { toggleTheme } from './PuzzleBackdrop'

function PuzzleIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M6 3h5v2.5a1.5 1.5 0 003 0V3h5v5h-2.5a1.5 1.5 0 000 3H19v5h-5v-2.5a1.5 1.5 0 00-3 0V16H6v-5h2.5a1.5 1.5 0 000-3H6V3z"
        fill="currentColor"
      />
    </svg>
  )
}

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [scrolled, setScrolled] = useState(false)
  const [isDark, setIsDark] = useState(false)
  const [iconFlipping, setIconFlipping] = useState(false)

  useEffect(() => {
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
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link
          to="/"
          className="flex items-center gap-2 font-bold text-xl"
          style={{ color: 'var(--text-primary)' }}
        >
          <span style={{ color: 'var(--accent-primary)' }}>
            <PuzzleIcon />
          </span>
          <span>Consensus</span>
        </Link>

        {/* Right side */}
        <div className="flex items-center gap-3">
          {/* Theme toggle */}
          <button
            onClick={handleThemeToggle}
            className={clsx(
              'w-9 h-9 rounded-full flex items-center justify-center transition-all duration-150',
              'hover:opacity-80 active:scale-95',
              iconFlipping && 'theme-icon-flip',
            )}
            style={{
              background: 'var(--surface-card)',
              border: '1px solid var(--border-hairline)',
              color: 'var(--text-secondary)',
            }}
            aria-label="Toggle theme"
          >
            {isDark ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          {user ? (
            <>
              {/* Create poll button */}
              <Link
                to="/polls/new"
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold transition-all duration-150 hover:opacity-90 active:scale-95 shadow-sm"
                style={{
                  background: 'var(--accent-primary)',
                  color: '#FFFFFF',
                  textShadow: '0 1px 2px rgba(0, 0, 0, 0.30)',
                }}
              >
                <Plus size={14} />
                <span>New Poll</span>
              </Link>

              {/* Username chip */}
              <Link
                to="/profile"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all duration-150"
                style={{
                  background: 'var(--surface-card)',
                  border: '1px solid var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              >
                <User size={14} style={{ color: 'var(--text-secondary)' }} />
                <span>{user.username}</span>
              </Link>

              {/* Logout */}
              <button
                onClick={() => void handleLogout()}
                className="w-9 h-9 rounded-full flex items-center justify-center transition-all duration-150 hover:opacity-80 active:scale-95"
                style={{
                  background: 'var(--surface-card)',
                  border: '1px solid var(--border-hairline)',
                  color: 'var(--text-secondary)',
                }}
                aria-label="Sign out"
              >
                <LogOut size={16} />
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-150 hover:opacity-90 active:scale-95 shadow-sm"
              style={{
                background: 'var(--accent-primary)',
                color: '#FFFFFF',
                textShadow: '0 1px 2px rgba(0, 0, 0, 0.30)',
              }}
            >
              Sign In
            </Link>
          )}
        </div>
      </nav>
    </header>
  )
}
