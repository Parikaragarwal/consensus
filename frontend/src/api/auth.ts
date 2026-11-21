import type { User } from '../types'

export async function getCurrentUser(): Promise<User | null> {
  try {
    const res = await fetch('/auth/me', {
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
    })
    if (!res.ok) {
      return null
    }
    return (await res.json()) as User
  } catch {
    return null
  }
}

export async function logout(): Promise<void> {
  try {
    await fetch('/auth/logout', {
      method: 'POST',
      credentials: 'include',
    })
  } catch {
    // ignore errors on logout
  }
}

export function getLoginUrl(provider: 'google' | 'github' | 'shomei'): string {
  return `/auth/login/${provider}`
}
