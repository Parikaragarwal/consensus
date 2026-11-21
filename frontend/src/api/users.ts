import apiFetch from './client'
import type { VoteHistory } from '../types'

export async function getHistory(): Promise<VoteHistory[]> {
  return apiFetch<VoteHistory[]>('/api/v1/users/me/history')
}
