import apiFetch from './client'
import type { VoteHistory, UserHistoryResponse } from '../types'

export async function getHistory(): Promise<VoteHistory[]> {
  const res = await apiFetch<UserHistoryResponse | VoteHistory[]>('/api/v1/users/me/history')
  if (Array.isArray(res)) {
    return res
  }
  return res.history || []
}
