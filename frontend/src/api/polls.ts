import apiFetch from './client'
import type { Poll, PollCreate, VoteResult, Analytics } from '../types'

export async function getPoll(id: string): Promise<Poll> {
  return apiFetch<Poll>(`/api/v1/polls/${id}`)
}

export async function createPoll(data: PollCreate): Promise<Poll> {
  return apiFetch<Poll>('/api/v1/polls', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function castVote(pollId: string, optionIds: string[]): Promise<VoteResult> {
  return apiFetch<VoteResult>(`/api/v1/polls/${pollId}/vote`, {
    method: 'POST',
    body: JSON.stringify({ option_ids: optionIds }),
  })
}

export async function updatePollStatus(pollId: string, isActive: boolean): Promise<void> {
  return apiFetch<void>(`/api/v1/polls/${pollId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ is_active: isActive }),
  })
}

export async function getPollAnalytics(pollId: string): Promise<Analytics> {
  return apiFetch<Analytics>(`/api/v1/polls/${pollId}/analytics`)
}

export async function getMyPolls(): Promise<Poll[]> {
  return apiFetch<Poll[]>('/api/v1/polls/user/me')
}

export async function updatePoll(
  pollId: string,
  data: Partial<{
    title: string
    description?: string
    is_active: boolean
    auth_required: boolean
    show_voters: boolean
    starts_at?: string
    expires_at?: string
    clear_starts_at?: boolean
    clear_expires_at?: boolean
  }>
): Promise<Poll> {
  return apiFetch<Poll>(`/api/v1/polls/${pollId}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

export async function deletePoll(pollId: string): Promise<void> {
  return apiFetch<void>(`/api/v1/polls/${pollId}`, {
    method: 'DELETE',
  })
}
