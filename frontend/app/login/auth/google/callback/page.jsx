'use client'

import { useEffect, useState, useRef, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import { supabase } from '@/lib/supabaseClient'
import { Loader2, AlertCircle, ArrowLeft, Zap } from 'lucide-react'

function GoogleCallbackContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user, isAuthenticated, loginWithGoogle, getRoleRoute } = useAuth()

  const [errorMessage, setErrorMessage] = useState('')
  const [statusMessage, setStatusMessage] = useState('Verifying Google Account…')
  const [isProcessing, setIsProcessing] = useState(true)

  // Guard against React StrictMode double execution
  const hasExecutedRef = useRef(false)

  useEffect(() => {
    // 1. If already authenticated in context, immediately forward to role dashboard
    if (isAuthenticated && user?.role) {
      const destination = getRoleRoute(user.role)
      if (typeof window !== 'undefined') {
        window.location.replace(destination)
      } else {
        router.replace(destination)
      }
      return
    }

    const errorParam = searchParams.get('error')
    const codeParam = searchParams.get('code')

    if (errorParam) {
      setIsProcessing(false)
      if (errorParam === 'access_denied') {
        setErrorMessage('Google sign-in was cancelled. Please try again.')
      } else {
        setErrorMessage(`Google sign-in failed: ${errorParam}`)
      }
      return
    }

    if (!codeParam) {
      // Check if existing valid session exists in storage before showing error
      let storedUser = null
      let storedToken = null
      if (typeof window !== 'undefined') {
        try {
          storedToken =
            window.localStorage.getItem('chargebuddy_token') ||
            window.sessionStorage.getItem('chargebuddy_token')
          const rawUser =
            window.localStorage.getItem('chargebuddy_user') ||
            window.sessionStorage.getItem('chargebuddy_user')
          if (rawUser) storedUser = JSON.parse(rawUser)
        } catch {}
      }

      if (storedToken && storedUser?.role) {
        const dest = getRoleRoute(storedUser.role)
        if (typeof window !== 'undefined') {
          window.location.replace(dest)
        } else {
          router.replace(dest)
        }
        return
      }

      setIsProcessing(false)
      setErrorMessage('No authorization code was received from Google.')
      return
    }

    if (hasExecutedRef.current) {
      return
    }
    hasExecutedRef.current = true

    const processAuth = async () => {
      try {
        setStatusMessage('Exchanging authorization code with backend…')

        const effectiveRedirectUri =
          process.env.NEXT_PUBLIC_GOOGLE_REDIRECT_URI ||
          (typeof window !== 'undefined'
            ? `${window.location.origin}/login/auth/google/callback`
            : 'http://localhost:3000/login/auth/google/callback')

        // Authenticate with backend database via Google OAuth code exchange
        let authResult
        try {
          authResult = await loginWithGoogle(codeParam, effectiveRedirectUri)
        } catch (backendExchangeErr) {
          // If direct exchange fails, check if Supabase session can be exchanged as fallback
          try {
            const { data: sbData, error: sbError } = await supabase.auth.exchangeCodeForSession(codeParam)
            if (!sbError && sbData?.session?.user) {
              const sbUser = sbData.session.user
              authResult = await loginWithGoogle(
                null,
                effectiveRedirectUri,
                null,
                sbUser.email,
                sbUser.user_metadata?.full_name || sbUser.email?.split('@')[0]
              )
            } else {
              throw backendExchangeErr
            }
          } catch {
            throw backendExchangeErr
          }
        }

        const role = (authResult?.role || authResult?.user?.role || 'DRIVER').toUpperCase().replace('ROLE_', '')
        const destination = getRoleRoute(role)

        setStatusMessage(`Authorizing ${role === 'ADMIN' ? 'Administrator' : 'EV Driver'} access…`)

        // 3. Immediate role-based navigation: replace URL so user never remains on callback page
        if (typeof window !== 'undefined') {
          window.location.replace(destination)
        } else {
          router.replace(destination)
        }
      } catch (err) {
        console.error('[AUTH] Callback processing error:', err)

        // Fallback: Check if user already has an active valid session in localStorage
        let storedUser = null
        let storedToken = null
        if (typeof window !== 'undefined') {
          try {
            storedToken =
              window.localStorage.getItem('chargebuddy_token') ||
              window.sessionStorage.getItem('chargebuddy_token')
            const rawUser =
              window.localStorage.getItem('chargebuddy_user') ||
              window.sessionStorage.getItem('chargebuddy_user')
            if (rawUser) storedUser = JSON.parse(rawUser)
          } catch {}
        }

        if (storedToken && storedUser?.role) {
          console.log('[AUTH] Valid existing session detected, routing to dashboard…')
          const dest = getRoleRoute(storedUser.role)
          if (typeof window !== 'undefined') {
            window.location.replace(dest)
            return
          }
        }

        setIsProcessing(false)
        setErrorMessage(err.message || 'Authentication failed. Please try signing in again.')
      }
    }

    processAuth()
  }, [searchParams, isAuthenticated, user, loginWithGoogle, getRoleRoute, router])

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#2a160f',
        color: '#fff',
        padding: '24px',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '420px',
          background: '#ffffff',
          borderRadius: '20px',
          padding: '36px 28px',
          color: '#351c15',
          boxShadow: '0 20px 48px rgba(0,0,0,0.3)',
          textAlign: 'center',
        }}
      >
        {/* Brand Header */}
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginBottom: '20px' }}>
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              background: '#ffb500',
              display: 'grid',
              placeItems: 'center',
              color: '#351c15',
            }}
          >
            <Zap size={20} />
          </div>
          <span style={{ fontSize: '20px', fontWeight: '800', letterSpacing: '-0.5px' }}>
            Charge<span style={{ color: '#ffb500' }}>Buddy</span>
          </span>
        </div>

        {isProcessing ? (
          <div>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '16px' }}>
              <Loader2 size={36} color="#ffb500" style={{ animation: 'spin 1s linear infinite' }} />
            </div>
            <h2 style={{ fontSize: '18px', fontWeight: '700', margin: '0 0 8px 0' }}>
              {statusMessage}
            </h2>
            <p style={{ fontSize: '13px', color: '#6b625c', margin: 0, lineHeight: 1.5 }}>
              Securing connection and navigating to your dashboard…
            </p>
          </div>
        ) : (
          <div>
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '50%',
                background: '#fef2f2',
                color: '#dc2626',
                display: 'grid',
                placeItems: 'center',
                margin: '0 auto 16px auto',
              }}
            >
              <AlertCircle size={26} />
            </div>
            <h2 style={{ fontSize: '18px', fontWeight: '700', margin: '0 0 8px 0', color: '#b91c1c' }}>
              Authentication Incomplete
            </h2>
            <p style={{ fontSize: '13px', color: '#6b625c', margin: '0 0 24px 0', lineHeight: 1.5 }}>
              {errorMessage}
            </p>
            <button
              type="button"
              onClick={() => {
                if (typeof window !== 'undefined') {
                  window.location.replace('/login')
                } else {
                  router.replace('/login')
                }
              }}
              style={{
                width: '100%',
                height: '44px',
                background: '#ffb500',
                color: '#351c15',
                border: 0,
                borderRadius: '10px',
                fontSize: '13px',
                fontWeight: '700',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              <ArrowLeft size={16} />
              <span>Back to Sign In</span>
            </button>
          </div>
        )}
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  )
}

export default function GoogleCallbackPage() {
  return (
    <Suspense
      fallback={
        <div
          style={{
            minHeight: '100vh',
            display: 'grid',
            placeItems: 'center',
            background: '#2a160f',
            color: '#ffb500',
          }}
        >
          <Loader2 size={32} style={{ animation: 'spin 1s linear infinite' }} />
        </div>
      }
    >
      <GoogleCallbackContent />
    </Suspense>
  )
}
