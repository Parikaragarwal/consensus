import { Link } from 'react-router-dom'
import { ArrowLeft, FileText, Scale, AlertCircle, Mail } from 'lucide-react'
import { Card } from '../components/ui/Card'

export default function TermsOfService() {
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
            Terms of Service
          </h1>
          <p className="text-sm mt-2 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            By accessing or using Consensus (<strong>https://consensus.parikar.in</strong>), you agree to be bound by these
            Terms of Service and our{' '}
            <Link to="/privacy" className="underline font-medium" style={{ color: 'var(--text-primary)' }}>
              Privacy &amp; Data Policy
            </Link>
            .
          </p>
        </div>

        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-bold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <FileText size={18} style={{ color: 'var(--accent-text, var(--accent-primary))' }} />
            1. Use of Service
          </h2>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Consensus provides real-time polling, multi-question surveys, and live quorum analytics. You may participate in
            public polls as a guest (where permitted by the poll creator) or sign in via supported OAuth/OIDC providers
            (Google, GitHub, Shomei) to create and manage consensus rooms.
          </p>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-bold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <AlertCircle size={18} style={{ color: 'var(--accent-text, var(--accent-primary))' }} />
            2. User Content & Acceptable Use
          </h2>
          <div className="text-sm leading-relaxed flex flex-col gap-2" style={{ color: 'var(--text-secondary)' }}>
            <p>You are solely responsible for the polls, surveys, and descriptions you publish. You agree not to:</p>
            <p>• Publish unlawful, harassing, defamatory, or fraudulent content.</p>
            <p>• Attempt to bypass rate limits, manipulate tallies via automated bots, or probe system infrastructure.</p>
            <p>• Impersonate another individual or collect sensitive personal data (e.g., passwords, financial details) through poll prompts.</p>
          </div>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-bold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <Scale size={18} style={{ color: 'var(--accent-text, var(--accent-primary))' }} />
            3. Availability & Disclaimer
          </h2>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Consensus is provided on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis without warranties of
            any kind. We reserve the right to suspend or remove polls that violate these terms or threaten service
            stability.
          </p>
        </section>

        <section className="flex flex-col gap-3 border-t pt-6" style={{ borderColor: 'var(--border-hairline)' }}>
          <h2 className="text-lg font-bold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <Mail size={18} style={{ color: 'var(--accent-text, var(--accent-primary))' }} />
            4. Contact
          </h2>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Questions regarding these Terms may be directed to{' '}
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
