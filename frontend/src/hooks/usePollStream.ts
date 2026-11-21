import { useEffect, useRef, useState, useCallback } from 'react'
import type { Poll, SSEInitPayload, TallyUpdate } from '../types'

interface StreamState {
  poll: Poll | null
  tallies: Record<string, number>
  totalVotes: number
  connected: boolean
  error: string | null
}

export function usePollStream(pollId: string) {
  const [state, setState] = useState<StreamState>({
    poll: null,
    tallies: {},
    totalVotes: 0,
    connected: false,
    error: null,
  })

  const bufferRef = useRef<TallyUpdate[]>([])
  const rafRef = useRef<number | null>(null)

  const flushBuffer = useCallback(() => {
    if (bufferRef.current.length === 0) return
    const latest = bufferRef.current[bufferRef.current.length - 1]
    bufferRef.current = []
    setState(prev => ({
      ...prev,
      tallies: latest.tallies,
      totalVotes: latest.total_votes,
    }))
    rafRef.current = null
  }, [])

  const scheduleFlush = useCallback(() => {
    if (rafRef.current !== null) return
    rafRef.current = requestAnimationFrame(flushBuffer)
  }, [flushBuffer])

  useEffect(() => {
    if (!pollId) return

    const es = new EventSource(`/api/v1/polls/${pollId}/stream`)

    es.addEventListener('init', (e: MessageEvent) => {
      const data = JSON.parse(e.data as string) as SSEInitPayload
      setState(prev => ({
        ...prev,
        poll: prev.poll
          ? { ...prev.poll, is_active: data.is_active, show_voters: data.show_voters }
          : {
              id: data.poll_id,
              title: data.title,
              is_active: data.is_active,
              show_voters: data.show_voters,
              tallies: data.tallies,
              total_votes: data.total_votes,
              options: [],
              allow_multiple: false,
              auth_required: false,
              created_at: new Date().toISOString(),
              creator_id: '',
            },
        tallies: data.tallies,
        totalVotes: data.total_votes,
        connected: true,
        error: null,
      }))
    })

    es.addEventListener('tally_update', (e: MessageEvent) => {
      const data = JSON.parse(e.data as string) as TallyUpdate
      bufferRef.current.push(data)
      scheduleFlush()
    })

    es.onerror = () => {
      setState(prev => ({ ...prev, connected: false, error: 'SSE connection lost' }))
    }

    return () => {
      es.close()
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
      bufferRef.current = []
    }
  }, [pollId, scheduleFlush])

  return state
}
