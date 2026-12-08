'use client'

import { useState, useEffect, useRef } from 'react'
import {
  Zap,
  AlertCircle,
  X,
  Loader2,
  Info,
  Eye,
  EyeOff,
  ChevronDown,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import {
  sanitizeMobileInput,
  validateEmail,
  validateFullName,
  validateMobile10,
  validatePassword,
} from '@/lib/validators'
import RolePillToggle   from '@/components/auth/RolePillToggle'
import RoleHintBanner   from '@/components/auth/RoleHintBanner'
import EmailPinForm     from '@/components/auth/EmailPinForm'
import SocialButtons    from '@/components/auth/SocialButtons'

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
export default function LoginView({ initialSection = 'driver' }) {
  const { login, register } = useAuth()

  /* Role state — pill only controls driver/host; admin via link */
  const [section, setSection] = useState(
    SECTIONS[initialSection] ? initialSection : 'driver'
  )

  useEffect(() => {
    if (initialSection && SECTIONS[initialSection]) setSection(initialSection)
  }, [initialSection])

  /* Email + password state */
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(true)

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError]               = useState('')
  const [infoNotice, setInfoNotice]     = useState('')

  /* Register modal */
  const [showRegisterModal, setShowRegisterModal] = useState(false)
  const [regData, setRegData] = useState({
    fullName: '',
    email: '',
    phoneNumber: '',
    password: '',
    role: 'DRIVER',
    vehicleModel: 'Tata Nexon EV',
    batteryCapacityKwh: 40.5,
    connectorType: 'CCS_2',
  })
  const [regError, setRegError]               = useState('')
  const [isRegistering, setIsRegistering]     = useState(false)
  const [showRegPassword, setShowRegPassword] = useState(false)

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
  const clearMessages = () => { setError(''); setInfoNotice('') }

  const handleRoleChange = (roleKey) => {
    setSection(roleKey)
    clearMessages()
    setEmail('')
    setPassword('')
  }

  /* Email + password submit → AuthContext.login → POST /api/v1/auth/login */
  const handleEmailSubmit = async (e) => {
    e.preventDefault()
    clearMessages()

    const emailErr = validateEmail(email)
    if (emailErr) {
      setError(emailErr)
      return
    }
    const passwordErr = validatePassword(password, { minLength: 4, label: 'Password or PIN' })
    if (passwordErr) {
      setError(passwordErr)
      return
    }

    setIsSubmitting(true)
    const enforceAdmin = initialSection === 'admin'
    try {
      await login(
        email,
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
    if (!clientId) { setError('Google Client ID is not configured.'); return }
    const scope = encodeURIComponent('openid email profile')
    window.location.href =
      `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(clientId)}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=${scope}&access_type=offline&prompt=select_account`
  }

  const handleRegisterSubmit = async (e) => {
    e.preventDefault()
    setRegError('')

    const nameErr = validateFullName(regData.fullName)
    if (nameErr) {
      setRegError(nameErr)
      return
    }
    const emailErr = validateEmail(regData.email)
    if (emailErr) {
      setRegError(emailErr)
      return
    }
    const phoneErr = validateMobile10(regData.phoneNumber, { required: true })
    if (phoneErr) {
      setRegError(phoneErr)
      return
    }
    const passErr = validatePassword(regData.password, { minLength: 6, label: 'Password' })
    if (passErr) {
      setRegError(passErr)
      return
    }
    if (regData.role === 'DRIVER') {
      if (!String(regData.vehicleModel || '').trim()) {
        setRegError('EV model is required for driver registration.')
        return
      }
      const cap = Number(regData.batteryCapacityKwh)
      if (!Number.isFinite(cap) || cap < 5 || cap > 250) {
        setRegError('Battery capacity must be between 5 and 250 kWh.')
        return
      }
    }

    setIsRegistering(true)
    try {
      await register({
        fullName: regData.fullName.trim(),
        email: regData.email.trim(),
        phoneNumber: sanitizeMobileInput(regData.phoneNumber),
        password: regData.password,
        role: regData.role,
        vehicleModel: regData.role === 'DRIVER' ? regData.vehicleModel : null,
        batteryCapacityKwh: regData.role === 'DRIVER' ? parseFloat(regData.batteryCapacityKwh) : null,
        connectorType: regData.role === 'DRIVER' ? regData.connectorType : null,
      })
      setShowRegisterModal(false)
    } catch (err) {
      setRegError(err.message || 'Registration failed. Please try again.')
    } finally {
      setIsRegistering(false)
    }
  }

  const activeSection = SECTIONS[section]
  const isPrimaryRole = section === 'driver' || section === 'host'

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
        {/* Dark + subtle green-tinted overlay */}
        <div className="cb-login-video-overlay" />
        {/* Green radial glow top-left (matches Figma) */}
        <div className="cb-login-glow-tl" aria-hidden="true" />
      </div>

      {/* ── Main centred content ──────────────────────────────────────────── */}
      <main className="cb-login-main">
        {/* Brand name */}
        <h1 className="cb-login-brand-title">
          ChargeBuddy<span className="cb-green-dot">•</span>
        </h1>
        <p className="cb-login-brand-sub">
          Community EV Charging&nbsp;•&nbsp;Share &amp; Rent Idle Chargers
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

          {/* Driver / Host pill toggle */}
          <RolePillToggle role={isPrimaryRole ? section : 'driver'} onChange={handleRoleChange} />

          {/* Hint banner */}
          <RoleHintBanner role={isPrimaryRole ? section : 'driver'} />

          {/* Email + password form */}
          <form onSubmit={handleEmailSubmit} noValidate className="cb-auth-form-new">
            <EmailPinForm
              email={email}
              password={password}
              onEmailChange={setEmail}
              onPasswordChange={setPassword}
              rememberMe={rememberMe}
              onRememberChange={setRememberMe}
              onForgotClick={() =>
                setInfoNotice('Please contact support@chargebuddy.in to reset your credentials.')
              }
            />

            {/* Primary CTA */}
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

          {/* Google SSO */}
          <SocialButtons onGoogleClick={handleGoogleSignIn} disabled={isSubmitting} />

          {/* Terms */}
          <p className="cb-terms-text">
            By proceeding, you agree to ChargeBuddy&apos;s{' '}
            <a href="/terms" className="cb-terms-link">Terms of Service</a>
            {' '}&amp;{' '}
            <a href="/privacy" className="cb-terms-link">Privacy Policy</a>.
          </p>
        </div>

        {/* Sign up link */}
        <p className="cb-signup-row">
          New to ChargeBuddy?{' '}
          <a
            href="#signup"
            className="cb-signup-link"
            onClick={(e) => { e.preventDefault(); setShowRegisterModal(true) }}
          >
            Create an account
          </a>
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

      {/* ── Registration modal ───────────────────────────────────────────── */}
      {showRegisterModal && (
        <div
          className="cb-register-backdrop"
          onClick={() => setShowRegisterModal(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="cb-register-modal-title"
        >
          <div className="cb-register-card" onClick={(e) => e.stopPropagation()}>
            <div className="cb-register-header">
              <div className="cb-register-title-group">
                <h3 id="cb-register-modal-title" className="cb-register-title">
                  Create Account
                </h3>
                <p className="cb-register-subtitle">
                  Join ChargeBuddy to find or share EV chargers
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowRegisterModal(false)}
                className="cb-register-close"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            {regError && (
              <div className="cb-auth-error-banner" role="alert">
                <AlertCircle size={14} className="shrink-0" />
                <span>{regError}</span>
              </div>
            )}

            <div className="cb-input-group">
              <span className="cb-input-label">Account Role</span>
              <RolePillToggle
                role={regData.role === 'HOST' ? 'host' : 'driver'}
                onChange={(r) => setRegData({ ...regData, role: r === 'host' ? 'HOST' : 'DRIVER' })}
              />
            </div>

            <form onSubmit={handleRegisterSubmit} noValidate className="cb-email-pin-form">
              {[
                { label: 'Full Name',    key: 'fullName',    type: 'text',     ph: 'e.g. Arun Kumar' },
                { label: 'Email',        key: 'email',       type: 'email',    ph: 'arun@example.com' },
                { label: 'Mobile Phone', key: 'phoneNumber', type: 'tel',      ph: '10-digit mobile (e.g. 9876543210)' },
                { label: 'Password',     key: 'password',    type: 'password', ph: 'At least 6 characters' },
              ].map(({ label, key, type, ph }) => {
                const isPassword = key === 'password'
                const isPhone = key === 'phoneNumber'
                return (
                  <div key={key} className="cb-input-group">
                    <label htmlFor={`cb-reg-${key}`} className="cb-input-label">{label}</label>
                    {isPassword ? (
                      <div className="cb-input-wrapper">
                        <input
                          id={`cb-reg-${key}`}
                          type={showRegPassword ? 'text' : 'password'}
                          required
                          minLength={6}
                          value={regData[key]}
                          onChange={(e) => setRegData({ ...regData, [key]: e.target.value })}
                          placeholder={ph}
                          className="cb-text-input has-toggle"
                        />
                        <button
                          type="button"
                          onClick={() => setShowRegPassword((v) => !v)}
                          className="cb-password-toggle-btn"
                          aria-label={showRegPassword ? 'Hide password' : 'Show password'}
                        >
                          {showRegPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      </div>
                    ) : (
                      <input
                        id={`cb-reg-${key}`}
                        type={type}
                        required
                        inputMode={isPhone ? 'numeric' : undefined}
                        maxLength={isPhone ? 10 : undefined}
                        pattern={isPhone ? '[6-9][0-9]{9}' : undefined}
                        value={regData[key]}
                        onChange={(e) =>
                          setRegData({
                            ...regData,
                            [key]: isPhone ? sanitizeMobileInput(e.target.value) : e.target.value,
                          })
                        }
                        placeholder={ph}
                        className="cb-text-input"
                      />
                    )}
                  </div>
                )
              })}

              {regData.role === 'DRIVER' && (
                <>
                  <div className="cb-input-group">
                    <label htmlFor="cb-reg-vehicleModel" className="cb-input-label">EV Model</label>
                    <input
                      id="cb-reg-vehicleModel"
                      type="text"
                      value={regData.vehicleModel}
                      onChange={(e) => setRegData({ ...regData, vehicleModel: e.target.value })}
                      placeholder="e.g. Tata Nexon EV"
                      className="cb-text-input"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="cb-input-group">
                      <label htmlFor="cb-reg-batteryCapacityKwh" className="cb-input-label">Battery (kWh)</label>
                      <input
                        id="cb-reg-batteryCapacityKwh"
                        type="number"
                        step="0.1"
                        value={regData.batteryCapacityKwh}
                        onChange={(e) => setRegData({ ...regData, batteryCapacityKwh: e.target.value })}
                        className="cb-text-input"
                      />
                    </div>
                    <div className="cb-input-group">
                      <label htmlFor="cb-reg-connectorType" className="cb-input-label">Port Type</label>
                      <div className="cb-select-wrapper">
                        <select
                          id="cb-reg-connectorType"
                          value={regData.connectorType}
                          onChange={(e) => setRegData({ ...regData, connectorType: e.target.value })}
                          className="cb-text-input cb-text-select"
                        >
                          <option value="CCS_2">CCS 2 (Fast DC/AC)</option>
                          <option value="TYPE_2">Type 2 (AC)</option>
                          <option value="CHADEMO">CHAdeMO</option>
                        </select>
                        <ChevronDown size={15} className="cb-select-chevron" />
                      </div>
                    </div>
                  </div>
                </>
              )}

              <div className="cb-register-actions">
                <button
                  type="button"
                  onClick={() => setShowRegisterModal(false)}
                  className="cb-register-btn-cancel"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isRegistering}
                  className="cb-btn-primary-new"
                >
                  {isRegistering && <Loader2 size={16} className="cb-spin" />}
                  {isRegistering ? 'Registering…' : 'Register Account'}
                </button>
              </div>
            </form>

            <div className="cb-signup-row" style={{ marginTop: 0 }}>
              <span>Already have an account? </span>
              <button
                type="button"
                onClick={() => setShowRegisterModal(false)}
                className="cb-signup-link"
                style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
              >
                Sign in
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
