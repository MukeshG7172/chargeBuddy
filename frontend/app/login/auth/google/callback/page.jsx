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
        background: 'radial-gradient(circle at 50% 30%, #0d2217 0%, #0a0f0d 55%, #070908 100%)',
        color: '#fff',
        padding: '24px',
        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '400px',
          background: 'rgba(18, 22, 20, 0.56)',
          backdropFilter: 'blur(20px) saturate(150%)',
          WebkitBackdropFilter: 'blur(20px) saturate(150%)',
          border: '1px solid rgba(255, 255, 255, 0.14)',
          borderRadius: '24px',
          padding: '36px 28px',
          color: '#FFFFFF',
          boxShadow: '0 24px 60px rgba(0,0,0,0.45)',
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
              background: '#00C853',
              display: 'grid',
              placeItems: 'center',
              color: '#0F0F11',
            }}
          >
            <Zap size={20} fill="#0F0F11" color="#0F0F11" />
          </div>
          <span style={{ fontSize: '20px', fontWeight: '800', letterSpacing: '-0.5px', color: '#FFFFFF' }}>
            Charge<span style={{ color: '#00C853' }}>Buddy</span>
          </span>
        </div>

        {isProcessing ? (
          <div>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '16px' }}>
              <Loader2 size={36} color="#00C853" style={{ animation: 'spin 1s linear infinite' }} />
            </div>
            <h2 style={{ fontSize: '18px', fontWeight: '700', margin: '0 0 8px 0', color: '#FFFFFF' }}>
              {statusMessage}
            </h2>
            <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.65)', margin: 0, lineHeight: 1.5 }}>
              Preparing your dashboard…
            </p>
          </div>
        ) : (
          <div>
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '50%',
                background: 'rgba(239, 68, 68, 0.16)',
                color: '#fca5a5',
                display: 'grid',
                placeItems: 'center',
                margin: '0 auto 16px auto',
              }}
            >
              <AlertCircle size={26} />
            </div>
            <h2 style={{ fontSize: '18px', fontWeight: '700', margin: '0 0 8px 0', color: '#fecaca' }}>
              Sign-in Incomplete
            </h2>
            <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.72)', margin: '0 0 24px 0', lineHeight: 1.5 }}>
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
                background: '#00C853',
                color: '#0F0F11',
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
