'use client'

import { useState, useEffect, useRef } from 'react'
import {
  Zap,
  AlertCircle,
  Loader2,
  Info,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import RolePillToggle from '@/components/auth/RolePillToggle'
import RoleHintBanner from '@/components/auth/RoleHintBanner'
import EmailPinForm from '@/components/auth/EmailPinForm'
import RegisterForm from '@/components/auth/RegisterForm'
import SocialButtons from '@/components/auth/SocialButtons'
import { validateLoginForm } from '@/components/auth/authValidation'

/* ─── Section data ─────────────────────────────────────────────────────────── */
export const SECTIONS = {
  driver: {
    id: 'driver',
    label: 'Driver',
    name: 'Driver App',
    roleTitle: 'EV Driver',
    expectedRole: 'DRIVER',
    targetPath: '/driver',
    description: 'Find, reserve and charge at verified neighbourhood stations.',
  },
  host: {
    id: 'host',
    label: 'Host',
    name: 'Host Portal',
    roleTitle: 'Host',
    expectedRole: 'HOST',
    targetPath: '/host',
    description: 'Manage your charging stations, earnings and arriving bookings.',
  },
  admin: {
    id: 'admin',
    label: 'Admin',
    name: 'Admin Console',
    roleTitle: 'Administrator',
    expectedRole: 'ADMIN',
    targetPath: '/admin',
    description: 'Platform oversight, host approvals and KYC compliance.',
  },
}

/* ─── Main component ───────────────────────────────────────────────────────── */
export default function LoginView({ initialSection = 'driver', initialMode = 'login' }) {
  const { login, register, sendEmailOtp, verifyEmailOtp } = useAuth()

  /* Role state — pill only controls driver/host; admin via link */
  const [section, setSection] = useState(
    SECTIONS[initialSection] ? initialSection : 'driver'
  )
  const [authMode, setAuthMode] = useState(initialMode === 'register' ? 'register' : 'login')

  useEffect(() => {
    if (initialSection && SECTIONS[initialSection]) setSection(initialSection)
  }, [initialSection])

  useEffect(() => {
    setAuthMode(initialMode === 'register' ? 'register' : 'login')
  }, [initialMode])

  /* Email + password state */
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(true)

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [loginErrors, setLoginErrors] = useState({})
  const [infoNotice, setInfoNotice] = useState('')

  /* Background video ref (deferred playback so it doesn't compete with initial paint/hydration) */
  const videoRef = useRef(null)
  useEffect(() => {
    const play = () => {
      if (!videoRef.current) return
      videoRef.current.defaultMuted = true
      videoRef.current.muted = true
      videoRef.current.play().catch(() => {})
    }
    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      const id = window.requestIdleCallback(play, { timeout: 500 })
      return () => window.cancelIdleCallback(id)
    }
    const t = setTimeout(play, 250)
    return () => clearTimeout(t)
  }, [])

  /* ── handlers ── */
  const clearMessages = () => {
    setError('')
    setInfoNotice('')
  }

  const switchMode = (nextMode) => {
    clearMessages()
    setLoginErrors({})
    setAuthMode(nextMode)
  }

  const handleRoleChange = (roleKey) => {
    setSection(roleKey)
    clearMessages()
    setLoginErrors({})
    setEmail('')
    setPassword('')
  }

  const updateLoginField = (field, value) => {
    if (field === 'email') setEmail(value)
    else setPassword(value)
    setError('')
    setLoginErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev))
  }

  /* Email + password submit → AuthContext.login → POST /api/v1/auth/login */
  const handleEmailSubmit = async (e) => {
    e.preventDefault()
    clearMessages()

    const found = validateLoginForm({ email, password })
    setLoginErrors(found)
    if (Object.keys(found).length > 0) {
      setError('Please fix the highlighted fields to sign in.')
      return
    }

    setIsSubmitting(true)
    const enforceAdmin = initialSection === 'admin'
    try {
      await login(
        email.trim(),
        password,
        enforceAdmin ? '/admin' : null,
        enforceAdmin ? 'ADMIN' : null,
        { rememberMe },
      )
    } catch (err) {
      setError(err.message || 'Authentication failed. Please verify your credentials.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleGoogleSignIn = () => {
    clearMessages()
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '4564526556-90nsg7bt5vf53pmr7g6gm8um5gcpsb7q.apps.googleusercontent.com'
    const redirectUri = process.env.NEXT_PUBLIC_GOOGLE_REDIRECT_URI || 'http://localhost:3000/login/auth/google/callback'
    if (!clientId) {
      setError('Google Client ID is not configured.')
      return
    }
    const scope = encodeURIComponent('openid email profile')
    window.location.href =
      `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(clientId)}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=${scope}&access_type=offline&prompt=select_account`
  }

  const activeSection = SECTIONS[section]
  const isPrimaryRole = section === 'driver' || section === 'host'
  const isRegisterMode = authMode === 'register'

  return (
    <div className="cb-login-fullscreen-root">

      {/* ── Full-screen background video ──────────────────────────────────── */}
      <div className="cb-login-video-bg" aria-hidden="true">
        <video
          ref={videoRef}
          autoPlay
          loop
          muted
          playsInline
          preload="metadata"
          className="cb-login-video"
        >
          <source src="/gemini_generated_video_d74b510f.mp4" type="video/mp4" />
          <source src="/login-bg.mp4" type="video/mp4" />
        </video>
        <div className="cb-login-video-overlay" />
        <div className="cb-login-glow-tl" aria-hidden="true" />
      </div>

      {/* ── Main centred content ──────────────────────────────────────────── */}
      <main className="cb-login-main">
        <h1 className="cb-login-brand-title">
          ChargeBuddy<span className="cb-green-dot">•</span>
        </h1>
        <p className="cb-login-brand-sub">
          {isRegisterMode
            ? 'Create Your Account\u00A0•\u00A0Find or Share EV Chargers'
            : 'Community EV Charging\u00A0•\u00A0Share & Rent Idle Chargers'}
        </p>

        {/* Auth card */}
        <div className="cb-auth-card" role="main">

          {/* Error banner */}
          {error && (
            <div className="cb-auth-error-banner" role="alert">
              <AlertCircle size={15} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Info notice */}
          {infoNotice && (
            <div className="cb-auth-info-banner" role="status">
              <Info size={15} className="shrink-0" />
              <span>{infoNotice}</span>
            </div>
          )}

          {isRegisterMode ? (
            <RegisterForm
              initialRole={section === 'host' ? 'HOST' : 'DRIVER'}
              onRegister={register}
              onSendEmailOtp={sendEmailOtp}
              onVerifyEmailOtp={verifyEmailOtp}
              onError={setError}
              onInfo={setInfoNotice}
            />
          ) : (
            <>
              <RolePillToggle role={isPrimaryRole ? section : 'driver'} onChange={handleRoleChange} />
              <RoleHintBanner role={isPrimaryRole ? section : 'driver'} />

              <form noValidate onSubmit={handleEmailSubmit} className="cb-auth-form-new">
                <EmailPinForm
                  email={email}
                  password={password}
                  onEmailChange={(v) => updateLoginField('email', v)}
                  onPasswordChange={(v) => updateLoginField('password', v)}
                  rememberMe={rememberMe}
                  onRememberChange={setRememberMe}
                  errors={loginErrors}
                  onForgotClick={() =>
                    setInfoNotice('Please contact support@chargebuddy.in to reset your credentials.')
                  }
                />

                <button
                  type="submit"
                  id="cb-login-cta-btn"
                  className="cb-btn-primary-new"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <span className="flex items-center justify-center gap-2">
                      <Loader2 size={16} className="cb-spin" />
                      <span>Signing in…</span>
                    </span>
                  ) : (
                    `Sign in as ${activeSection.roleTitle} →`
                  )}
                </button>
              </form>

              <SocialButtons onGoogleClick={handleGoogleSignIn} disabled={isSubmitting} />
            </>
          )}

          <p className="cb-terms-text">
            By proceeding, you agree to ChargeBuddy&apos;s{' '}
            <a href="/terms" className="cb-terms-link">Terms of Service</a>
            {' '}&amp;{' '}
            <a href="/privacy" className="cb-terms-link">Privacy Policy</a>.
          </p>
        </div>

        {/* Mode switch link */}
        <p className="cb-signup-row">
          {isRegisterMode ? (
            <>
              Already have an account?{' '}
              <button
                type="button"
                className="cb-signup-link"
                style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
                onClick={() => switchMode('login')}
              >
                Sign in
              </button>
            </>
          ) : (
            <>
              New to ChargeBuddy?{' '}
              <button
                type="button"
                className="cb-signup-link"
                style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
                onClick={() => switchMode('register')}
              >
                Create an account
              </button>
            </>
          )}
        </p>
      </main>

      {/* ── Page footer ──────────────────────────────────────────────────── */}
      <footer className="cb-login-footer">
        <div className="cb-footer-left">
          <Zap size={14} fill="#00C853" color="#00C853" />
          <span>ChargeBuddy Ecosystem</span>
        </div>
        <div className="cb-footer-links">
          <a href="/help" className="cb-footer-link">Need Help?</a>
          <span className="cb-footer-sep">·</span>
          <a href="/list-charger" className="cb-footer-link">List a Charger</a>
          <span className="cb-footer-sep">·</span>
          <span className="cb-footer-link">English (IN)</span>
        </div>
        <p className="cb-footer-copy">
          © 2024 ChargeBuddy Inc. All rights reserved. Seamless EV Discovery &amp; Booking.
        </p>
      </footer>
    </div>
  )
}
