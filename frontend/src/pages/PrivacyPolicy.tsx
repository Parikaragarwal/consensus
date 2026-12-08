import { Link } from 'react-router-dom'
import { ArrowLeft, Shield, Database, Cookie, Trash2, Lock, Mail } from 'lucide-react'
import { Card } from '../components/ui/Card'

export default function PrivacyPolicy() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-24 flex flex-col gap-8">
      <div className="flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium hover:opacity-80 transition-opacity"
          style={{ color: 'var(--text-secondary)' }}
        >
          <ArrowLeft size={14} />
          Back to Consensus
        </Link>
        <span className="text-xs font-mono" style={{ color: 'var(--text-secondary)' }}>
          Effective: December 2026
        </span>
      </div>

      <Card notched className="p-6 sm:p-10 flex flex-col gap-8 border shadow-xl">
        <div className="border-b pb-6" style={{ borderColor: 'var(--border-hairline)' }}>
          <span
            className="text-xs font-bold uppercase tracking-wider"
            style={{ color: 'var(--accent-text, var(--accent-primary))' }}
          >
            Legal & Compliance
          </span>
          <h1 className="text-2xl sm:text-4xl font-extrabold mt-1 tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Privacy & Data Policy
          </h1>
          <p className="text-sm mt-2 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Consensus (<strong>https://consensus.parikar.in</strong>) is committed to transparent, minimal data collection.
            This policy explains what information we collect, how it is processed, and how you can delete it.
          </p>
        </div>

        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-bold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <Shield size={18} style={{ color: 'var(--accent-text, var(--accent-primary))' }} />
            1. Information We Collect
          </h2>
          <div className="text-sm leading-relaxed flex flex-col gap-2.5" style={{ color: 'var(--text-secondary)' }}>
            <p>
              <strong style={{ color: 'var(--text-primary)' }}>OAuth / OIDC Account Data:</strong> When you sign in using
              Google, GitHub, or Shomei OIDC, we request only basic identity scopes (<code>openid email profile</code> for
              Google; <code>read:user user:email</code> for GitHub). We store your display name (<code>username</code>),
              email address, and provider-scoped subject identifier. We do <strong>not</strong> access your emails, files,
              contacts, or private repositories.
            </p>
            <p>
              <strong style={{ color: 'var(--text-primary)' }}>Poll & Survey Content:</strong> Titles, descriptions,
              choices, and governance settings you author when creating a poll or survey.
            </p>
            <p>
              <strong style={{ color: 'var(--text-primary)' }}>Guest / Anonymous Voting Fingerprints:</strong> On open
              polls that do not require sign-in, Consensus computes a one-way salted SHA-256 hash (combining client IP,
              User-Agent, server salt, and Poll ID) to enforce single-vote deduplication and prevent ballot stuffing. Raw
              IP addresses are not stored in the persistent vote ledger.
            </p>
          </div>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-bold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <Database size={18} style={{ color: 'var(--accent-text, var(--accent-primary))' }} />
            2. Google API Services User Data Policy (Limited Use)
          </h2>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Consensus&apos;s use and transfer to any other app of information received from Google APIs adheres to the{' '}
            <a
              href="https://developers.google.com/terms/api-services-user-data-policy"
              target="_blank"
              rel="noreferrer"
              className="underline font-medium"
              style={{ color: 'var(--text-primary)' }}
            >
              Google API Services User Data Policy
            </a>
            , including the Limited Use requirements. Your Google profile information is used solely to authenticate your
            session, attribute polls you create, and record your personal voting history. We never sell user data or use it
            for advertising.
          </p>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-bold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <Cookie size={18} style={{ color: 'var(--accent-text, var(--accent-primary))' }} />
            3. Cookies & Local Storage
          </h2>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            We use strictly necessary, cryptographically signed <code>HttpOnly</code>, <code>SameSite=Lax</code> cookies
            (<code>consensus_session</code> and temporary <code>consensus_oauth_state</code>) to maintain authenticated
            sessions and prevent CSRF attacks during OAuth redirects. In production, cookies are transmitted exclusively over
            HTTPS (<code>Secure</code>). We do not use third-party tracking or advertising cookies.
          </p>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-bold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <Lock size={18} style={{ color: 'var(--accent-text, var(--accent-primary))' }} />
            4. Data Storage & Security
          </h2>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            All traffic to <code>consensus.parikar.in</code> is encrypted in transit using TLS/HTTPS. Persistent relational
            data is stored in Amazon RDS (PostgreSQL) and ephemeral vote/rate-limit state in Amazon ElastiCache (Redis)
            within an isolated private AWS VPC inaccessible from the public internet.
          </p>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-bold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <Trash2 size={18} style={{ color: 'var(--accent-text, var(--accent-primary))' }} />
            5. Data Retention & Deletion
          </h2>
          <div className="text-sm leading-relaxed flex flex-col gap-2" style={{ color: 'var(--text-secondary)' }}>
            <p>
              • Ephemeral Redis vote-choice and rate-limit keys expire automatically via TTL (up to 30 days for vote-swap
              tracking).
            </p>
            <p>
              • Poll creators can permanently delete any poll they own from <strong>Host Controls</strong> (<code>/polls/:id/manage</code>),
              which immediately deletes the poll, its options, and all associated vote records from PostgreSQL and purges
              its Redis keys.
            </p>
            <p>
              • You may request full account and vote-history deletion at any time by contacting us below.
            </p>
          </div>
        </section>

        <section className="flex flex-col gap-3 border-t pt-6" style={{ borderColor: 'var(--border-hairline)' }}>
          <h2 className="text-lg font-bold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <Mail size={18} style={{ color: 'var(--accent-text, var(--accent-primary))' }} />
            6. Contact
          </h2>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            For privacy inquiries or data deletion requests, contact Parikar Agarwal at{' '}
            <a href="mailto:parikaragarwal@gmail.com" className="underline font-medium" style={{ color: 'var(--text-primary)' }}>
              parikaragarwal@gmail.com
            </a>
            .
          </p>
        </section>
      </Card>
    </div>
  )
}
