'use client'

import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { apiRequest } from '@/lib/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const router = useRouter()
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(null)
  const [loading, setLoading] = useState(true)

  // Determine landing route for role
  const getRoleRoute = (role) => {
    const normalized = (role || '').toUpperCase()
    if (normalized.includes('HOST')) return '/host'
    if (normalized.includes('FLEET')) return '/fleet'
    if (normalized.includes('ADMIN')) return '/admin'
    return '/driver'
  }

  // Load existing session on initial mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const storedToken = localStorage.getItem('chargebuddy_token')
        const storedUser = localStorage.getItem('chargebuddy_user')

        if (storedToken && storedUser) {
          setToken(storedToken)
          setUser(JSON.parse(storedUser))
        }
      } catch (e) {
        console.warn('Failed to parse cached user session:', e)
      } finally {
        setLoading(false)
      }
    } else {
      setLoading(false)
    }
  }, [])

  // Login handler
  const login = async (email, passwordOrPin, explicitRoute = null, expectedRole = null) => {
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
          `Access restricted: This account is registered as ${userRole === 'DRIVER' ? 'an EV Driver' : userRole === 'HOST' ? 'a Host' : userRole}, but you are logging in to the ${expected === 'DRIVER' ? 'Driver' : expected} portal.`
        )
      }
    }

    if (typeof window !== 'undefined') {
      localStorage.setItem('chargebuddy_token', jwtToken)
      localStorage.setItem('chargebuddy_user', JSON.stringify(userProfile))

      // Also set legacy chargebuddy_session for any UI components depending on it
      localStorage.setItem(
        'chargebuddy_session',
        JSON.stringify({
          role: (userProfile.role || '').toLowerCase().replace('role_', ''),
          name: userProfile.fullName,
          email: userProfile.email,
          loggedInAt: new Date().toISOString(),
          token: jwtToken,
        })
      )
    }

    setToken(jwtToken)
    setUser(userProfile)

    const destination = explicitRoute || getRoleRoute(userProfile.role)
    router.push(destination)

    return userProfile
  }

  // Registration handler
  const register = async (registerData) => {
    const response = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify(registerData),
    })

    const authData = response.data || response
    const jwtToken = authData.token
    const userProfile = authData.user || authData

    if (jwtToken && typeof window !== 'undefined') {
      localStorage.setItem('chargebuddy_token', jwtToken)
      localStorage.setItem('chargebuddy_user', JSON.stringify(userProfile))
      setToken(jwtToken)
      setUser(userProfile)
      router.push(getRoleRoute(userProfile.role))
    }

    return userProfile
  }

  // Logout handler
  const logout = async () => {
    try {
      if (token) {
        await apiRequest('/auth/logout', { method: 'POST' }).catch(() => null)
      }
    } finally {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('chargebuddy_token')
        localStorage.removeItem('chargebuddy_user')
        localStorage.removeItem('chargebuddy_session')
      }
      setToken(null)
      setUser(null)
      router.push('/login')
    }
  }

  // Refresh profile from server
  const refreshUser = useCallback(async () => {
    if (!token) return null
    try {
      const response = await apiRequest('/auth/me')
      const profile = response.data || response
      if (typeof window !== 'undefined') {
        localStorage.setItem('chargebuddy_user', JSON.stringify(profile))
      }
      setUser(profile)
      return profile
    } catch (e) {
      console.warn('Failed to refresh user profile:', e)
      return null
    }
  }, [token])

  // Get user initials (e.g. "Ravi Kumar" -> "RK")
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
        token,
        role: user?.role || null,
        loading,
        isAuthenticated: !!token && !!user,
        login,
        register,
        logout,
        refreshUser,
        getInitials,
        getRoleRoute,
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

