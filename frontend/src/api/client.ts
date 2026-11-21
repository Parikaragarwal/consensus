interface ApiError {
  status: number
  message: string
}

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  })

  if (res.status === 401) {
    window.location.href = '/login'
    throw { status: 401, message: 'Unauthorized' } as ApiError
  }

  if (!res.ok) {
    let message = 'An error occurred'
    try {
      const data = await res.json() as { detail?: string; message?: string }
      message = data.detail ?? data.message ?? message
    } catch {
      // ignore parse error
    }
    throw { status: res.status, message } as ApiError
  }

  if (res.status === 204) {
    return undefined as T
  }

  return res.json() as Promise<T>
}

export default apiFetch
export type { ApiError }
