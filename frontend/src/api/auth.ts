import apiFetch from './client'
import type { User } from '../types'

export async function getCurrentUser(): Promise<User | null> {
  try {
    return await apiFetch<User>('/auth/me')
  } catch {
    return null
  }
}

export async function logout(): Promise<void> {
  try {
    await apiFetch<void>('/auth/logout', { method: 'POST' })
  } catch {
    // ignore errors on logout
  }
}

export function getLoginUrl(provider: 'google' | 'github' | 'shomei'): string {
  return `/auth/login/${provider}`
}
