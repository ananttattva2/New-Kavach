import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import AppAuthContext from './AppAuthContext'
import apiClient, { registerUnauthorizedHandler, setAccessToken } from '../api/client'
import { getDashboardRoute, isExpired } from '../utils/auth'

const STORAGE_KEY = 'epr-kavach-auth'

const defaultState = {
  user: null,
  accessToken: null,
  accessTokenExpiresAt: null,
  isAuthenticated: false,
  isInitializing: true,
}

const getStoredSession = () => {
  const rawValue = window.localStorage.getItem(STORAGE_KEY)

  if (!rawValue) {
    return null
  }

  try {
    return JSON.parse(rawValue)
  } catch {
    window.localStorage.removeItem(STORAGE_KEY)
    return null
  }
}

const getInitialState = () => {
  if (typeof window === 'undefined') {
    return defaultState
  }

  const storedSession = getStoredSession()

  if (storedSession && storedSession.accessToken && !isExpired(storedSession.accessTokenExpiresAt)) {
    return {
      user: storedSession.user,
      accessToken: storedSession.accessToken,
      accessTokenExpiresAt: storedSession.accessTokenExpiresAt,
      isAuthenticated: true,
      isInitializing: false,
    }
  }

  return defaultState
}

function AuthProvider({ children }) {
  const navigate = useNavigate()
  const refreshTimeoutRef = useRef(null)
  const refreshPromiseRef = useRef(null)
  const [authState, setAuthState] = useState(getInitialState)

  const clearRefreshTimer = useCallback(() => {
    if (refreshTimeoutRef.current) {
      window.clearTimeout(refreshTimeoutRef.current)
      refreshTimeoutRef.current = null
    }
  }, [])

  const persistSession = useCallback((session) => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
  }, [])

  const clearSession = useCallback(() => {
    clearRefreshTimer()
    setAccessToken(null)
    window.localStorage.removeItem(STORAGE_KEY)
    setAuthState({
      ...defaultState,
      isInitializing: false,
    })
  }, [clearRefreshTimer])

  const applySession = useCallback(
    (payload) => {
      const session = {
        user: payload.user,
        accessToken: payload.accessToken,
        accessTokenExpiresAt: payload.accessTokenExpiresAt,
      }

      setAccessToken(session.accessToken)
      persistSession(session)
      setAuthState({
        ...session,
        isAuthenticated: true,
        isInitializing: false,
      })

      return session
    },
    [persistSession],
  )

  const refreshSession = useCallback(async () => {
    if (refreshPromiseRef.current) {
      return refreshPromiseRef.current
    }

    refreshPromiseRef.current = apiClient
      .post('/auth/refresh')
      .then(({ data }) => {
        const session = applySession(data)
        return session.accessToken
      })
      .catch((error) => {
        clearSession()
        throw error
      })
      .finally(() => {
        refreshPromiseRef.current = null
      })

    return refreshPromiseRef.current
  }, [applySession, clearSession])

  useEffect(() => {
    registerUnauthorizedHandler(refreshSession)

    return () => {
      registerUnauthorizedHandler(null)
    }
  }, [refreshSession])

  useEffect(() => {
    setAccessToken(authState.accessToken)
  }, [authState.accessToken])

  useEffect(() => {
    if (authState.isAuthenticated || !authState.isInitializing) {
      return undefined
    }

    refreshSession().catch(() => {
      setAuthState({
        ...defaultState,
        isInitializing: false,
      })
    })

    return undefined
  }, [authState.isAuthenticated, authState.isInitializing, refreshSession])

  useEffect(() => {
    if (!authState.accessTokenExpiresAt || !authState.isAuthenticated) {
      return undefined
    }

    clearRefreshTimer()

    const delay = new Date(authState.accessTokenExpiresAt).getTime() - Date.now() - 60 * 1000

    if (delay <= 0) {
      refreshSession().catch(() => {
        clearSession()
      })
      return undefined
    }

    refreshTimeoutRef.current = window.setTimeout(() => {
      refreshSession().catch(() => {
        clearSession()
      })
    }, delay)

    return () => clearRefreshTimer()
  }, [
    authState.accessTokenExpiresAt,
    authState.isAuthenticated,
    clearRefreshTimer,
    clearSession,
    refreshSession,
  ])

  const login = useCallback(
    async (credentials) => {
      const { data } = await apiClient.post('/auth/login', credentials)
      const session = applySession(data)
      const nextRoute = data.dashboardRoute || getDashboardRoute(session.user.role)
      navigate(nextRoute, { replace: true })
      return data
    },
    [applySession, navigate],
  )

  const logout = useCallback(async () => {
    try {
      await apiClient.post('/auth/logout')
    } finally {
      clearSession()
      navigate('/login', { replace: true })
    }
  }, [clearSession, navigate])

  const value = useMemo(
    () => ({
      ...authState,
      login,
      logout,
      refreshSession,
    }),
    [authState, login, logout, refreshSession],
  )

  return <AppAuthContext.Provider value={value}>{children}</AppAuthContext.Provider>
}

export { AuthProvider }
