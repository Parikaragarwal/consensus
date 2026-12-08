import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Shield, ArrowLeft, KeyRound, Lock, ChevronDown, ChevronUp } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"/>
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335"/>
    </svg>
  )
}

function GithubIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
      <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
    </svg>
  )
}

export default function Login() {
  const navigate = useNavigate()
  const { refresh } = useAuth()
  const [isDevLoggingIn, setIsDevLoggingIn] = useState(false)
  const [showAdminPanel, setShowAdminPanel] = useState(false)
  const [adminKey, setAdminKey] = useState('')
  const [isAdminLoggingIn, setIsAdminLoggingIn] = useState(false)
  const [adminError, setAdminError] = useState('')

  const isDevMode = (import.meta.env.VITE_APP_ENV ?? 'development') === 'development'

  const handleDevLogin = async () => {
    setIsDevLoggingIn(true)
    try {
      const res = await fetch('/auth/dev-login', { credentials: 'include' })
      if (res.ok) {
        await refresh()
        navigate('/')
      }
    } catch (err) {
      console.error('Dev login failed', err)
    } finally {
      setIsDevLoggingIn(false)
    }
  }

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!adminKey.trim()) return

    setIsAdminLoggingIn(true)
    setAdminError('')
    try {
      const res = await fetch('/auth/admin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ secret_key: adminKey.trim() }),
        credentials: 'include',
      })
      if (res.ok) {
        await refresh()
        navigate('/')
      } else {
        const data = await res.json().catch(() => ({}))
        setAdminError(data.detail || 'Invalid secret key')
      }
    } catch {
      setAdminError('Network error authenticating admin')
    } finally {
      setIsAdminLoggingIn(false)
    }
  }

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-md">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium mb-6 hover:opacity-80 transition-opacity"
          style={{ color: 'var(--text-secondary)' }}
        >
          <ArrowLeft size={14} />
          Back to Consensus
        </Link>

        <Card notched elevated className="p-8 flex flex-col gap-6">
          <div className="text-center flex flex-col gap-2">
            <h1 className="text-2xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
              Sign In to Consensus
            </h1>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Sign in with your preferred provider to host polls, launch multi-question surveys, and track your vote history.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            {/* Google */}
            <a href="/auth/login/google" className="w-full">
              <Button variant="secondary" size="md" className="w-full gap-3 justify-center py-2.5">
                <GoogleIcon />
                <span>Continue with Google</span>
              </Button>
            </a>

            {/* GitHub */}
            <a href="/auth/login/github" className="w-full">
              <Button variant="secondary" size="md" className="w-full gap-3 justify-center py-2.5">
                <GithubIcon />
                <span>Continue with GitHub</span>
              </Button>
            </a>

            {/* Shomei */}
            <a href="/auth/login/shomei" className="w-full">
              <Button variant="secondary" size="md" className="w-full gap-3 justify-center py-2.5">
                <Shield size={18} className="text-emerald-500" />
                <span>Login with Shomei (OIDC)</span>
              </Button>
            </a>
          </div>

          {/* Dev Quick Login (Only visible in development) */}
          {isDevMode && (
            <div className="border-t pt-4 flex flex-col gap-3" style={{ borderColor: 'var(--border-hairline)' }}>
              <span className="text-[11px] uppercase tracking-wider text-center font-semibold" style={{ color: 'var(--text-secondary)' }}>
                Development Sandbox
              </span>
              <Button
                variant="primary"
                size="sm"
                isLoading={isDevLoggingIn}
                onClick={handleDevLogin}
                className="w-full gap-2"
              >
                <KeyRound size={14} />
                Quick Dev Login (Localhost Cookie)
              </Button>
            </div>
          )}

          {/* Discreet Operator/Admin Key Panel */}
          <div className="border-t pt-3 flex flex-col gap-2" style={{ borderColor: 'var(--border-hairline)' }}>
            <button
              type="button"
              onClick={() => setShowAdminPanel(!showAdminPanel)}
              className="flex items-center justify-between text-[11px] text-left opacity-75 hover:opacity-100 transition-opacity py-1 px-1 rounded"
              style={{ color: 'var(--text-secondary)' }}
            >
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Lock size={12} />
                Operator Key Access
              </span>
              {showAdminPanel ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            </button>

            {showAdminPanel && (
              <form onSubmit={handleAdminLogin} className="flex flex-col gap-2.5 pt-1">
                <p className="text-[11px] leading-tight" style={{ color: 'var(--text-secondary)' }}>
                  Enter the secure <code className="px-1 py-0.5 rounded text-[10px]" style={{ background: 'var(--surface-sunken)' }}>ADMIN_SECRET_KEY</code> configured in your server environment.
                </p>
                <Input
                  type="password"
                  placeholder="Paste admin secret key..."
                  value={adminKey}
                  onChange={(e) => setAdminKey(e.target.value)}
                  error={adminError}
                  className="text-xs font-mono"
                />
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  isLoading={isAdminLoggingIn}
                  disabled={!adminKey.trim()}
                  className="w-full"
                >
                  Verify Key & Sign In
                </Button>
              </form>
            )}
          </div>

          <div className="rounded-xl p-3.5 border text-xs leading-relaxed" style={{ background: 'var(--surface-elevated)', borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}>
            <span className="font-semibold block mb-0.5" style={{ color: 'var(--text-primary)' }}>
              Anonymous voting is always supported
            </span>
            Polls marked with &quot;Guest Voting Allowed&quot; do not require authentication. You only need to sign in to create rooms or view your personal profile.
          </div>

          <div className="flex items-center justify-center gap-4 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
            <Link to="/privacy" className="hover:underline">
              Privacy &amp; Data Policy
            </Link>
            <span>·</span>
            <Link to="/terms" className="hover:underline">
              Terms of Service
            </Link>
          </div>
        </Card>
      </div>
    </div>
  )
}
