import React, { useState, useMemo } from 'react'
import type { VoterAudit } from '../../types'
import { Search, ShieldAlert, Clock, UserCheck } from 'lucide-react'

export interface VoterAuditTableProps {
  voters?: VoterAudit[]
  isCreator: boolean
  showVotersPublicly: boolean
}

export const VoterAuditTable: React.FC<VoterAuditTableProps> = ({
  voters = [],
  isCreator,
  showVotersPublicly,
}) => {
  const [searchTerm, setSearchTerm] = useState('')
  const [page, setPage] = useState(1)
  const pageSize = 10

  const filtered = useMemo(() => {
    if (!searchTerm) return voters
    const term = searchTerm.toLowerCase()
    return voters.filter(
      v =>
        v.username.toLowerCase().includes(term) ||
        (v.option_text && v.option_text.toLowerCase().includes(term))
    )
  }, [voters, searchTerm])

  const paginated = useMemo(() => {
    const start = (page - 1) * pageSize
    return filtered.slice(start, start + pageSize)
  }, [filtered, page])

  const totalPages = Math.ceil(filtered.length / pageSize) || 1

  return (
    <div className="w-full flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
            Voter Audit Log
          </h3>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            {isCreator && !showVotersPublicly && (
              <span className="inline-flex items-center gap-1 text-amber-500 font-medium">
                <ShieldAlert size={12} />
                Creator Override: Public visibility is disabled, but you can audit voters.
              </span>
            )}
            {showVotersPublicly && 'Audit log is visible to the public.'}
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            placeholder="Search voters or options..."
            value={searchTerm}
            onChange={e => {
              setSearchTerm(e.target.value)
              setPage(1)
            }}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg outline-none border focus:ring-2 focus:ring-indigo-500/20"
            style={{
              background: 'var(--surface-elevated)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          />
        </div>
      </div>

      <div
        className="w-full rounded-xl border overflow-hidden"
        style={{ borderColor: 'var(--border-hairline)' }}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead
              style={{
                background: 'var(--surface-elevated)',
                borderBottom: '1px solid var(--border-hairline)',
                color: 'var(--text-secondary)',
              }}
            >
              <tr>
                <th className="py-3 px-4 font-semibold uppercase tracking-wider">Voter</th>
                <th className="py-3 px-4 font-semibold uppercase tracking-wider">Option Chosen</th>
                <th className="py-3 px-4 font-semibold uppercase tracking-wider">Voted At</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border-hairline)' }}>
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-8 text-center text-xs" style={{ color: 'var(--text-secondary)' }}>
                    No matching voters recorded.
                  </td>
                </tr>
              ) : (
                paginated.map((v, i) => (
                  <tr
                    key={i}
                    className="hover:bg-amber-500/5 transition-colors"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    <td className="py-3 px-4 font-medium flex items-center gap-2">
                      <UserCheck size={14} className="text-emerald-500 shrink-0" />
                      <span>{v.username || 'Anonymous'}</span>
                    </td>
                    <td className="py-3 px-4">{v.option_text || v.option_id}</td>
                    <td className="py-3 px-4 text-stone-400 tabular flex items-center gap-1.5">
                      <Clock size={12} />
                      {v.voted_at ? new Date(v.voted_at).toLocaleString() : 'Recent'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div
            className="flex items-center justify-between px-4 py-2 text-xs border-t"
            style={{
              borderColor: 'var(--border-hairline)',
              background: 'var(--surface-card)',
              color: 'var(--text-secondary)',
            }}
          >
            <span>
              Page {page} of {totalPages} ({filtered.length} total)
            </span>
            <div className="flex items-center gap-1">
              <button
                disabled={page <= 1}
                onClick={() => setPage(p => Math.max(1, p - 1))}
                className="px-2 py-1 rounded border disabled:opacity-30"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                Previous
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                className="px-2 py-1 rounded border disabled:opacity-30"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
