'use client'

import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { apiRequest } from '@/lib/api'
import { supabase } from '@/lib/supabaseClient'

const AuthContext = createContext(null)

/* ─── Session persistence helpers ───────────────────────────────────────────
 * "Keep me signed in" ON  → credentials live in localStorage (survive restart)
 * "Keep me signed in" OFF → credentials live in sessionStorage (tab scoped)
 * ------------------------------------------------------------------------- */
const PERSIST_KEYS = ['chargebuddy_token', 'chargebuddy_user', 'chargebuddy_session']

const parseStoredUser = (raw) => {
  if (!raw) return null
  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}

/** Reads the persisted session from localStorage, falling back to sessionStorage. */
const readPersistedSession = () => {
  if (typeof window === 'undefined') return { token: null, user: null, mode: 'local' }
  try {
    const localToken = window.localStorage.getItem('chargebuddy_token')
    if (localToken) {
      return {
        token: localToken,
        user: parseStoredUser(window.localStorage.getItem('chargebuddy_user')),
        mode: 'local',
      }
    }

    const sessionToken = window.sessionStorage.getItem('chargebuddy_token')
    if (sessionToken) {
      return {
        token: sessionToken,
        user: parseStoredUser(window.sessionStorage.getItem('chargebuddy_user')),
        mode: 'session',
      }
    }
  } catch {
    // Storage unavailable (private browsing) — treat as unauthenticated
  }
  return { token: null, user: null, mode: 'local' }
}

/** Writes the session into the requested store and clears the other one. */
const persistSession = (mode, { token, user, session }) => {
  if (typeof window === 'undefined') return
  const target = mode === 'session' ? window.sessionStorage : window.localStorage
  const other = mode === 'session' ? window.localStorage : window.sessionStorage
  try {
    PERSIST_KEYS.forEach((key) => other.removeItem(key))
    if (token) target.setItem('chargebuddy_token', token)
    if (user) target.setItem('chargebuddy_user', JSON.stringify(user))
    if (session) target.setItem('chargebuddy_session', JSON.stringify(session))
  } catch {
    // Storage unavailable — session stays in memory for this page only
  }
}

/** Removes every persisted credential from both stores. */
const clearPersistedSession = () => {
  if (typeof window === 'undefined') return
  try {
    PERSIST_KEYS.forEach((key) => {
      window.localStorage.removeItem(key)
      window.sessionStorage.removeItem(key)
    })
  } catch {
    // ignore
  }
}

export function AuthProvider({ children }) {
  const router = useRouter()
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(null)
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [authError, setAuthError] = useState(null)
  const [authStatus, setAuthStatus] = useState('LOADING') // 'LOADING' | 'AUTHENTICATED_ADMIN' | 'AUTHENTICATED_DRIVER' | 'UNAUTHENTICATED' | 'ERROR'

  const isValidatingRef = useRef(false)
  /* 'local' = remember me across restarts | 'session' = tab scoped only */
  const storageModeRef = useRef('local')

  // Determine landing route for role
  const getRoleRoute = useCallback((role) => {
    const normalized = (role || '').toUpperCase().replace('ROLE_', '')
    if (normalized === 'ADMIN') return '/admin'
    if (normalized === 'DRIVER') return '/driver'
    if (normalized.includes('HOST')) return '/host'
    if (normalized.includes('FLEET')) return '/fleet'
    return '/driver'
  }, [])

  // Call the appropriate backend role-verification endpoint
  const validateBackendRoleEndpoint = useCallback(async (role, jwtToken) => {
    const norm = (role || '').toUpperCase().replace('ROLE_', '')
    const headers = jwtToken ? { Authorization: `Bearer ${jwtToken}` } : {}

    if (norm === 'ADMIN') {
      const res = await apiRequest('/admin/test', { headers })
      if (!res.success && !res.data) {
        throw new Error('Backend rejected Admin authorization verification')
      }
      return 'AUTHENTICATED_ADMIN'
    } else if (norm === 'DRIVER') {
      const res = await apiRequest('/driver/test', { headers })
      if (!res.success && !res.data) {
        throw new Error('Backend rejected Driver authorization verification')
      }
      return 'AUTHENTICATED_DRIVER'
    } else if (norm.includes('HOST')) {
      await apiRequest('/host/test', { headers }).catch(() => null)
      return 'AUTHENTICATED_HOST'
    } else if (norm.includes('FLEET')) {
      await apiRequest('/fleet/test', { headers }).catch(() => null)
      return 'AUTHENTICATED_FLEET'
    }

    return 'AUTHENTICATED_DRIVER'
  }, [])

  // Session validation and role resolution
  const validateAndSyncSession = useCallback(async (existingToken = null, existingUser = null, explicitSupabaseSession = null) => {
    if (isValidatingRef.current) return
    isValidatingRef.current = true

    try {
      // 1. Check Supabase session first
      let currentSupabaseSession = explicitSupabaseSession
      if (!currentSupabaseSession) {
        const { data: { session: sbSession }, error: sbError } = await supabase.auth.getSession().catch(() => ({ data: {}, error: null }))
        if (sbSession && !sbError) {
          currentSupabaseSession = sbSession
        }
      }

      setSession(currentSupabaseSession || null)

      // 2. Determine JWT token to use for backend communication
      const persisted = readPersistedSession()
      if (explicitSupabaseSession) {
        storageModeRef.current = 'local'
      } else if (persisted.token) {
        storageModeRef.current = persisted.mode
      }

      let activeToken = existingToken || persisted.token
      if (!activeToken && currentSupabaseSession?.access_token) {
        activeToken = currentSupabaseSession.access_token
      }

      if (!activeToken) {
        setAuthStatus('UNAUTHENTICATED')
        setUser(null)
        setToken(null)
        setLoading(false)
        return null
      }

      // 3. Fetch authenticated user profile from backend
      let profile = existingUser
      if (!profile || !profile.role) {
        try {
          const res = await apiRequest('/auth/me', {
            headers: { Authorization: `Bearer ${activeToken}` },
          })
          profile = res.data || res
        } catch (fetchErr) {
          console.warn('[AUTH] Session token rejected by backend:', fetchErr.message)
          clearPersistedSession()
          setToken(null)
          setUser(null)
          setAuthStatus('UNAUTHENTICATED')
          setLoading(false)
          return null
        }
      }

      if (!profile || !profile.role) {
        setAuthStatus('UNAUTHENTICATED')
        setLoading(false)
        return null
      }

      // 4. Validate user role against backend endpoint
      let calculatedStatus = 'AUTHENTICATED_DRIVER'
      try {
        calculatedStatus = await validateBackendRoleEndpoint(profile.role, activeToken)
      } catch (roleErr) {
        console.error('[AUTH] Role validation failed:', roleErr.message)
        setAuthError(roleErr.message)
        setAuthStatus('ERROR')
        setLoading(false)
        return null
      }

      // 5. Update persisted storage and context state
      persistSession(storageModeRef.current, {
        token: activeToken,
        user: profile,
        session: {
          role: (profile.role || '').toLowerCase().replace('role_', ''),
          name: profile.fullName,
          email: profile.email,
          loggedInAt: new Date().toISOString(),
          token: activeToken,
        },
      })

      setToken(activeToken)
      setUser(profile)
      setAuthStatus(calculatedStatus)
      setAuthError(null)
      return profile

    } catch (err) {
      console.error('[AUTH] Unexpected session validation error:', err)
      setAuthError(err.message || 'Authentication session validation failed')
      setAuthStatus('ERROR')
      return null
    } finally {
      setLoading(false)
      isValidatingRef.current = false
    }
  }, [validateBackendRoleEndpoint])

  // Initialize session on mount using Supabase getSession & onAuthStateChange
  useEffect(() => {
    let isMounted = true

    const init = async () => {
      const { token: storedToken, user: storedUser } = readPersistedSession()

      if (isMounted) {
        await validateAndSyncSession(storedToken, storedUser)
      }
    }

    init()

    // Listen to Supabase authentication state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, newSession) => {
      if (!isMounted) return

      if (event === 'SIGNED_OUT') {
        clearPersistedSession()
        setToken(null)
        setUser(null)
        setSession(null)
        setAuthStatus('UNAUTHENTICATED')
        setLoading(false)
      } else if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        if (newSession) {
          setSession(newSession)
          await validateAndSyncSession(newSession.access_token, null, newSession)
        }
      }
    })

    return () => {
      isMounted = false
      subscription?.unsubscribe()
    }
  }, [validateAndSyncSession])

  // Centralized Navigation helper based on validated role
  const navigateByRole = useCallback(async (userProfile, explicitRoute = null) => {
    if (!userProfile?.role) return

    const normRole = (userProfile.role || '').toUpperCase().replace('ROLE_', '')
    const destination = explicitRoute || getRoleRoute(userProfile.role)

    if (typeof window !== 'undefined') {
      if (window.location.pathname !== destination) {
        window.location.href = destination
      }
    } else {
      router.push(destination)
    }
  }, [getRoleRoute, router])

  // Standard Login handler (email + password / Quick PIN)
  // options: { rememberMe } — persist across restarts (localStorage) or tab only (sessionStorage)
  const login = async (email, passwordOrPin, explicitRoute = null, expectedRole = null, options = {}) => {
    const rememberMe = options?.rememberMe !== false
    setLoading(true)
    setAuthError(null)

    try {
      const payload = {
        email: email.trim(),
        password: passwordOrPin,
        loginPin: passwordOrPin,
        ...(expectedRole ? { expectedRole } : {}),
      }

      const response = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
      })

      const authData = response.data || response
      const jwtToken = authData.token
      const userProfile = authData.user || {
        id: authData.id,
        email: authData.email,
        fullName: authData.fullName,
        role: authData.role,
      }

      // Role enforcement check
      if (expectedRole) {
        const userRole = (userProfile.role || '').toUpperCase().replace('ROLE_', '')
        const expected = expectedRole.toUpperCase().replace('ROLE_', '')
        const isMatch = userRole === expected || (expected.includes('FLEET') && userRole.includes('FLEET'))
        if (!isMatch) {
          throw new Error(
            `Access restricted: This account is registered as ${userRole === 'DRIVER' ? 'an EV Driver' : userRole === 'ADMIN' ? 'an Administrator' : userRole}, but you are logging in to the ${expected === 'DRIVER' ? 'Driver' : expected} portal.`
          )
        }
      }

      // Validate against the backend role endpoint
      const status = await validateBackendRoleEndpoint(userProfile.role, jwtToken)

      storageModeRef.current = rememberMe ? 'local' : 'session'
      persistSession(storageModeRef.current, {
        token: jwtToken,
        user: userProfile,
        session: {
          role: (userProfile.role || '').toLowerCase().replace('role_', ''),
          name: userProfile.fullName,
          email: userProfile.email,
          loggedInAt: new Date().toISOString(),
          token: jwtToken,
        },
      })

      setToken(jwtToken)
      setUser(userProfile)
      setAuthStatus(status)
      setLoading(false)

      await navigateByRole(userProfile, explicitRoute)
      return userProfile
    } catch (err) {
      setLoading(false)
      setAuthError(err.message)
      throw err
    }
  }

  // Google OAuth Login handler
  const loginWithGoogle = useCallback(async (code, redirectUri = null, expectedRole = null, email = null, fullName = null) => {
    setLoading(true)
    setAuthError(null)

    try {
      const payload = {
        ...(code ? { code } : {}),
        ...(redirectUri ? { redirectUri } : {}),
        ...(expectedRole ? { expectedRole } : {}),
        ...(email ? { email } : {}),
        ...(fullName ? { fullName } : {}),
      }

      const response = await apiRequest('/auth/google/callback', {
        method: 'POST',
        body: JSON.stringify(payload),
      })

      const authData = response.data || response
      const jwtToken = authData.token
      const userProfile = authData.user || {
        id: authData.id,
        email: authData.email,
        fullName: authData.fullName,
        role: authData.role,
      }

      // Validate role with backend endpoint before completing navigation
      const status = await validateBackendRoleEndpoint(userProfile.role, jwtToken)

      storageModeRef.current = 'local'
      persistSession('local', {
        token: jwtToken,
        user: userProfile,
        session: {
          role: (userProfile.role || '').toLowerCase().replace('role_', ''),
          name: userProfile.fullName,
          email: userProfile.email,
          loggedInAt: new Date().toISOString(),
          token: jwtToken,
        },
      })

      setToken(jwtToken)
      setUser(userProfile)
      setAuthStatus(status)
      setLoading(false)

      return { user: userProfile, role: userProfile.role, token: jwtToken }
    } catch (err) {
      setLoading(false)
      setAuthError(err.message)
      throw err
    }
  }, [validateBackendRoleEndpoint])

  // Registration handler
  const register = async (registerData) => {
    setLoading(true)
    setAuthError(null)

    try {
      const response = await apiRequest('/auth/register', {
        method: 'POST',
        body: JSON.stringify(registerData),
      })

      const authData = response.data || response
      const jwtToken = authData.token
      const userProfile = authData.user || authData

      if (jwtToken && typeof window !== 'undefined') {
        storageModeRef.current = 'local'
        persistSession('local', { token: jwtToken, user: userProfile })
        setToken(jwtToken)
        setUser(userProfile)
        setAuthStatus(await validateBackendRoleEndpoint(userProfile.role, jwtToken))
        await navigateByRole(userProfile)
      }

      setLoading(false)
      return userProfile
    } catch (err) {
      setLoading(false)
      setAuthError(err.message)
      throw err
    }
  }

  // Logout handler
  const logout = async () => {
    try {
      if (token) {
        await apiRequest('/auth/logout', { method: 'POST' }).catch(() => null)
      }
      await supabase.auth.signOut().catch(() => null)
    } finally {
      if (typeof window !== 'undefined') {
        clearPersistedSession()
        setToken(null)
        setUser(null)
        setSession(null)
        setAuthStatus('UNAUTHENTICATED')
        window.location.href = '/login'
      } else {
        setToken(null)
        setUser(null)
        setSession(null)
        setAuthStatus('UNAUTHENTICATED')
        router.push('/login')
      }
    }
  }

  // Refresh profile from server
  const refreshUser = useCallback(async () => {
    if (!token) return null
    try {
      const response = await apiRequest('/auth/me')
      const profile = response.data || response
      if (typeof window !== 'undefined') {
        const store = storageModeRef.current === 'session' ? window.sessionStorage : window.localStorage
        store.setItem('chargebuddy_user', JSON.stringify(profile))
      }
      setUser(profile)
      return profile
    } catch (e) {
      console.warn('Failed to refresh user profile:', e)
      return null
    }
  }, [token])

  // Direct local update of user state
  const updateUser = useCallback((patch) => {
    setUser((prev) => {
      const next = { ...prev, ...patch }
      if (typeof window !== 'undefined') {
        const store = storageModeRef.current === 'session' ? window.sessionStorage : window.localStorage
        store.setItem('chargebuddy_user', JSON.stringify(next))
      }
      return next
    })
  }, [])

  // Verification helpers
  const sendEmailOtp = useCallback(async (email = null) => {
    const res = await apiRequest('/verification/send-email-otp', {
      method: 'POST',
      body: JSON.stringify(email ? { email } : {}),
    })
    return res.data || res
  }, [])

  const sendPhoneOtp = useCallback(async (phoneNumber = null) => {
    const res = await apiRequest('/verification/send-phone-otp', {
      method: 'POST',
      body: JSON.stringify(phoneNumber ? { phoneNumber } : {}),
    })
    return res.data || res
  }, [])

  const verifyEmailOtp = useCallback(async (otp, email = null) => {
    const res = await apiRequest('/verification/verify-email', {
      method: 'POST',
      body: JSON.stringify({ emailOtp: otp, ...(email ? { email } : {}) }),
    })
    const data = res.data || res
    if (data.isVerified) {
      await refreshUser()
    }
    return data
  }, [refreshUser])

  const verifyPhoneOtp = useCallback(async (otp, phoneNumber = null) => {
    const res = await apiRequest('/verification/verify-phone', {
      method: 'POST',
      body: JSON.stringify({ phoneOtp: otp, ...(phoneNumber ? { phoneNumber } : {}) }),
    })
    const data = res.data || res
    if (data.isVerified) {
      await refreshUser()
    }
    return data
  }, [refreshUser])

  const verifyBothOtps = useCallback(async (emailOtp, phoneOtp, email = null, phoneNumber = null) => {
    const res = await apiRequest('/verification/verify-both', {
      method: 'POST',
      body: JSON.stringify({
        emailOtp,
        phoneOtp,
        ...(email ? { email } : {}),
        ...(phoneNumber ? { phoneNumber } : {}),
      }),
    })
    const data = res.data || res
    if (data.isVerified) {
      await refreshUser()
    }
    return data
  }, [refreshUser])

  const getVerificationStatus = useCallback(async () => {
    const res = await apiRequest('/verification/status')
    return res.data || res
  }, [])

  const getInitials = (name) => {
    if (!name) return 'CB'
    const parts = name.trim().split(/\s+/)
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        userId: user?.id || null,
        userEmail: user?.email || null,
        userRole: user?.role || null,
        token,
        session,
        authStatus,
        authError,
        role: user?.role || null,
        loading,
        isAuthenticated: !!token && !!user && authStatus !== 'UNAUTHENTICATED' && authStatus !== 'LOADING',
        isAdmin: authStatus === 'AUTHENTICATED_ADMIN' || (user?.role || '').toUpperCase().includes('ADMIN'),
        isDriver: authStatus === 'AUTHENTICATED_DRIVER' || (user?.role || '').toUpperCase().includes('DRIVER'),
        isVerified: user?.isVerified === true,
        login,
        loginWithGoogle,
        register,
        logout,
        refreshUser,
        updateUser,
        sendEmailOtp,
        sendPhoneOtp,
        verifyEmailOtp,
        verifyPhoneOtp,
        verifyBothOtps,
        getVerificationStatus,
        getInitials,
        getRoleRoute,
        validateBackendRoleEndpoint,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
