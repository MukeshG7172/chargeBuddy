'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import {
  Zap,
  AlertCircle,
  X,
  Truck,
  ShieldCheck,
  Sparkles,
  Loader2,
  Info,
  ShieldLock,
  BadgeCheck,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import RolePillToggle   from '@/components/auth/RolePillToggle'
import RoleHintBanner   from '@/components/auth/RoleHintBanner'
import PhoneInput       from '@/components/auth/PhoneInput'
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
    defaultEmail: 'driver@chargebuddy.in',
    defaultPin: '482917',
    targetPath: '/driver',
    description: 'Find, reserve and charge at verified neighbourhood stations.',
  },
  host: {
    id: 'host',
    label: 'Host',
    name: 'Host Portal',
    roleTitle: 'Host',
    expectedRole: 'HOST',
    defaultEmail: 'host@chargebuddy.in',
    defaultPin: '482917',
    targetPath: '/host',
    description: 'Manage your charging stations, earnings and arriving bookings.',
  },
  fleet: {
    id: 'fleet',
    label: 'Fleet',
    name: 'Fleet Manager',
    roleTitle: 'Fleet Manager',
    expectedRole: 'FLEET',
    defaultEmail: 'fleet@ups-chennai.com',
    defaultPin: '992041',
    targetPath: '/fleet',
    description: 'Monitor fleet telematics, depot charging and delivery routes.',
  },
  admin: {
    id: 'admin',
    label: 'Admin',
    name: 'Admin Console',
    roleTitle: 'Administrator',
    expectedRole: 'ADMIN',
    defaultEmail: 'admin@chargebuddy.in',
    defaultPin: '482917',
    targetPath: '/admin',
    description: 'Platform oversight, host approvals and KYC compliance.',
  },
}

/* ─── Trust badges ─────────────────────────────────────────────────────────── */
const TRUST_BADGES = [
  { icon: '🔐', text: '256-Bit Encrypted' },
  { icon: '⚡', text: '0% Idle Platform Fee' },
  { icon: '✅', text: 'Host Verified' },
]

/* ─── Main component ───────────────────────────────────────────────────────── */
export default function LoginView({ initialSection = 'driver' }) {
  const router = useRouter()
  const { login, register } = useAuth()

  /* Role state — pill only controls driver/host; fleet/admin via link */
  const [section, setSection] = useState(
    SECTIONS[initialSection] ? initialSection : 'driver'
  )

  useEffect(() => {
    if (initialSection && SECTIONS[initialSection]) setSection(initialSection)
  }, [initialSection])

  /* Input mode: 'phone' (primary OTP) | 'email' (email+password) */
  const [inputMode, setInputMode] = useState('phone')

  /* Phone mode state */
  const [phone, setPhone] = useState('')

  /* Email/PIN mode state */
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')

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
  const [regError, setRegError]         = useState('')
  const [isRegistering, setIsRegistering] = useState(false)

  /* Background video ref */
  const videoRef = useRef(null)
  useEffect(() => {
    const play = () => {
      if (!videoRef.current) return
      videoRef.current.defaultMuted = true
      videoRef.current.muted = true
      videoRef.current.play().catch(() => {})
    }
    play()
    const t = setTimeout(play, 150)
    return () => clearTimeout(t)
  }, [])

  /* ── handlers ── */
  const clearMessages = () => { setError(''); setInfoNotice('') }

  const handleRoleChange = (roleKey) => {
    setSection(roleKey)
    clearMessages()
    setPhone('')
    setEmail('')
    setPassword('')
  }

  /* Email/PIN submit → AuthContext.login → POST /api/v1/auth/login */
  const handleEmailSubmit = async (e) => {
    e.preventDefault()
    clearMessages()
    setIsSubmitting(true)
    const sec = SECTIONS[section]
    try {
      await login(email, password, sec.targetPath, sec.expectedRole)
    } catch (err) {
      setError(err.message || 'Authentication failed. Please verify your credentials.')
    } finally {
      setIsSubmitting(false)
    }
  }

  /* Phone OTP submit (placeholder — hook up your OTP backend as needed) */
  const handlePhoneSubmit = async (e) => {
    e.preventDefault()
    clearMessages()
    if (phone.length !== 10) {
      setError('Please enter a valid 10-digit mobile number.')
      return
    }
    setInfoNotice(`OTP sent to +91 ${phone}. Enter it on the next screen.`)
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

  const handleDemoLogin = async () => {
    clearMessages()
    setIsSubmitting(true)
    const sec = SECTIONS[section]
    try {
      await login(sec.defaultEmail, sec.defaultPin, sec.targetPath, sec.expectedRole)
    } catch (err) {
      setError(err.message || 'Demo authentication failed.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleRegisterSubmit = async (e) => {
    e.preventDefault()
    setRegError('')
    setIsRegistering(true)
    try {
      await register({
        fullName: regData.fullName.trim(),
        email: regData.email.trim(),
        phoneNumber: regData.phoneNumber ? regData.phoneNumber.trim() : null,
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
          preload="auto"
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

      {/* ── Topbar ────────────────────────────────────────────────────────── */}
      <header className="cb-login-topbar">
        <div className="cb-login-brand">
          <span className="cb-login-brand-icon"><Zap size={16} fill="#0F0F11" color="#0F0F11" /></span>
          <span className="cb-login-brand-name">ChargeBuddy</span>
        </div>
        <nav className="cb-login-nav-links">
          <a href="/explore" className="cb-login-nav-link">Explore Map</a>
          <a href="/trip-planner" className="cb-login-nav-link">Trip Planner</a>
          <a href="/rewards" className="cb-login-nav-link">Rewards</a>
        </nav>
      </header>

      {/* ── Main centred content ──────────────────────────────────────────── */}
      <main className="cb-login-main">
        {/* Logo + badge */}
        <div className="cb-login-hero-logo">
          <div className="cb-logo-ring-outer">
            <div className="cb-logo-ring-mid">
              <div className="cb-logo-ring-inner">
                <Zap size={32} fill="#0F0F11" color="#0F0F11" />
              </div>
            </div>
          </div>
          <div className="cb-active-plug-badge">
            <span className="cb-plug-dot" />
            <span>1,420 Active Plugs</span>
          </div>
        </div>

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

          {/* Fleet / Admin small link */}
          <div className="cb-advanced-role-row">
            <span className="cb-advanced-role-label">Signing in as</span>
            {!isPrimaryRole ? (
              <span className="cb-advanced-role-active">
                {activeSection.roleTitle}
                <button
                  type="button"
                  className="cb-advanced-role-clear"
                  onClick={() => handleRoleChange('driver')}
                  aria-label="Switch back to Driver"
                >
                  ✕
                </button>
              </span>
            ) : (
              <div className="cb-advanced-role-links">
                <button
                  type="button"
                  className="cb-advanced-role-link"
                  onClick={() => handleRoleChange('fleet')}
                >
                  Fleet Manager
                </button>
                <span className="cb-advanced-role-sep">·</span>
                <button
                  type="button"
                  className="cb-advanced-role-link"
                  onClick={() => handleRoleChange('admin')}
                >
                  Admin
                </button>
              </div>
            )}
          </div>

          {/* Input form */}
          <form
            onSubmit={inputMode === 'phone' ? handlePhoneSubmit : handleEmailSubmit}
            className="cb-auth-form-new"
          >
            {inputMode === 'phone' ? (
              <PhoneInput
                value={phone}
                onChange={setPhone}
                onSwitchToEmail={() => { clearMessages(); setInputMode('email') }}
              />
            ) : (
              <EmailPinForm
                email={email}
                password={password}
                onEmailChange={setEmail}
                onPasswordChange={setPassword}
                onSwitchToPhone={() => { clearMessages(); setInputMode('phone') }}
                onForgotClick={() =>
                  setInfoNotice(
                    `Need credentials? Click "Demo Login" below or contact support@chargebuddy.in.`
                  )
                }
              />
            )}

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
                  <span>Authenticating…</span>
                </span>
              ) : inputMode === 'phone' ? (
                'Send Verification OTP →'
              ) : (
                `Sign in as ${activeSection.roleTitle} →`
              )}
            </button>
          </form>

          {/* Google SSO */}
          <SocialButtons onGoogleClick={handleGoogleSignIn} disabled={isSubmitting} />

          {/* Trust badges */}
          <div className="cb-trust-badges">
            {TRUST_BADGES.map((b) => (
              <span key={b.text} className="cb-trust-badge">
                <span>{b.icon}</span>
                <span>{b.text}</span>
              </span>
            ))}
          </div>

          {/* Terms */}
          <p className="cb-terms-text">
            By proceeding, you agree to ChargeBuddy&apos;s{' '}
            <a href="/terms" className="cb-terms-link">Terms of Service</a>
            {' '}&amp;{' '}
            <a href="/privacy" className="cb-terms-link">Privacy Policy</a>.
          </p>
        </div>

        {/* Demo login */}
        <button
          type="button"
          id="cb-demo-login-btn"
          className="cb-demo-login-btn"
          onClick={handleDemoLogin}
          disabled={isSubmitting}
        >
          <Sparkles size={13} />
          <span>Sign in with Demo {activeSection.roleTitle} ({activeSection.defaultEmail})</span>
        </button>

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
          className="cb-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cb-register-modal-title"
        >
          <div className="cb-modal-card">
            <div className="flex items-center justify-between mb-4">
              <h3 id="cb-register-modal-title" className="cb-modal-title">
                Create ChargeBuddy Account
              </h3>
              <button
                type="button"
                onClick={() => setShowRegisterModal(false)}
                className="cb-modal-close"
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

            <form onSubmit={handleRegisterSubmit} className="space-y-3">
              {[
                { label: 'Full Name',   key: 'fullName',    type: 'text',     ph: 'e.g. Arun Kumar' },
                { label: 'Email',       key: 'email',       type: 'email',    ph: 'arun@example.com' },
                { label: 'Mobile Phone',key: 'phoneNumber', type: 'tel',      ph: '+91 98765 43210' },
                { label: 'Password',    key: 'password',    type: 'password', ph: 'At least 6 characters' },
              ].map(({ label, key, type, ph }) => (
                <div key={key}>
                  <label className="cb-modal-field-label">{label}</label>
                  <input
                    type={type}
                    required={key !== 'phoneNumber'}
                    value={regData[key]}
                    onChange={(e) => setRegData({ ...regData, [key]: e.target.value })}
                    placeholder={ph}
                    className="cb-modal-input"
                  />
                </div>
              ))}

              <div>
                <label className="cb-modal-field-label">Account Role</label>
                <select
                  value={regData.role}
                  onChange={(e) => setRegData({ ...regData, role: e.target.value })}
                  className="cb-modal-input"
                >
                  <option value="DRIVER">EV Driver (Find &amp; Book Chargers)</option>
                  <option value="HOST">Charger Host (Share Home Charger)</option>
                </select>
              </div>

              {regData.role === 'DRIVER' && (
                <>
                  <div>
                    <label className="cb-modal-field-label">EV Model</label>
                    <input
                      type="text"
                      value={regData.vehicleModel}
                      onChange={(e) => setRegData({ ...regData, vehicleModel: e.target.value })}
                      placeholder="e.g. Tata Nexon EV"
                      className="cb-modal-input"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="cb-modal-field-label">Battery (kWh)</label>
                      <input
                        type="number"
                        step="0.1"
                        value={regData.batteryCapacityKwh}
                        onChange={(e) => setRegData({ ...regData, batteryCapacityKwh: e.target.value })}
                        className="cb-modal-input"
                      />
                    </div>
                    <div>
                      <label className="cb-modal-field-label">Port Type</label>
                      <select
                        value={regData.connectorType}
                        onChange={(e) => setRegData({ ...regData, connectorType: e.target.value })}
                        className="cb-modal-input"
                      >
                        <option value="CCS_2">CCS 2 (Fast DC/AC)</option>
                        <option value="TYPE_2">Type 2 (AC)</option>
                        <option value="CHADEMO">CHAdeMO</option>
                      </select>
                    </div>
                  </div>
                </>
              )}

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowRegisterModal(false)}
                  className="cb-modal-btn-cancel"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isRegistering}
                  className="cb-modal-btn-submit"
                >
                  {isRegistering ? 'Registering…' : 'Register Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
