import { createContext, useContext, useEffect, useState, useCallback, createElement } from 'react'
import type { ReactNode } from 'react'
import { getCurrentUser, logout as apiLogout } from '../api/auth'
import type { User } from '../types'

interface AuthContextValue {
  user: User | null
  isLoading: boolean
  logout: () => Promise<void>
  refresh: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue>({
  user: null,
  isLoading: true,
  logout: async () => {},
  refresh: async () => {},
})

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const refresh = useCallback(async () => {
    setIsLoading(true)
    const u = await getCurrentUser()
    setUser(u)
    setIsLoading(false)
  }, [])

  const logout = useCallback(async () => {
    await apiLogout()
    setUser(null)
    window.location.href = '/login'
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  return createElement(
    AuthContext.Provider,
    { value: { user, isLoading, logout, refresh } },
    children
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
