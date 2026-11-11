'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import {
  Zap,
  AlertCircle,
  X,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Car,
  Home,
  Truck,
  ShieldCheck,
  Sparkles,
  Loader2,
  Info,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'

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
    description: 'Find, reserve and charge at verified neighborhood stations.',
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

const ROLE_ICONS = {
  driver: Car,
  host: Home,
  fleet: Truck,
  admin: ShieldCheck,
}

export default function LoginView({ initialSection = 'driver' }) {
  const router = useRouter()
  const { login, register } = useAuth()

  const [section, setSection] = useState(initialSection || 'driver')

  useEffect(() => {
    if (initialSection && SECTIONS[initialSection]) {
      setSection(initialSection)
    }
  }, [initialSection])

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [keepSignedIn, setKeepSignedIn] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [infoNotice, setInfoNotice] = useState('')

  // Registration modal state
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
  const [regError, setRegError] = useState('')
  const [isRegistering, setIsRegistering] = useState(false)
  const videoRef = useRef(null)

  // Autoplay background video reliably across all browsers
  useEffect(() => {
    const playVideo = () => {
      if (videoRef.current) {
        videoRef.current.defaultMuted = true
        videoRef.current.muted = true
        videoRef.current.play().catch(() => {})
      }
    }
    playVideo()
    const timer = setTimeout(playVideo, 150)
    return () => clearTimeout(timer)
  }, [])

  // Handle switching tabs (Driver, Host, Fleet, Admin)
  const handleTabChange = (roleKey) => {
    setSection(roleKey)
    setError('')
    setInfoNotice('')
    setEmail('')
    setPassword('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setInfoNotice('')
    setIsSubmitting(true)

    const activeSec = SECTIONS[section] || SECTIONS.driver

    try {
      await login(email, password, activeSec.targetPath, activeSec.expectedRole)
    } catch (err) {
      setError(err.message || 'Authentication failed. Please verify your credentials.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleGoogleSignIn = () => {
    setError('')
    setInfoNotice('')

    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '4564526556-90nsg7bt5vf53pmr7g6gm8um5gcpsb7q.apps.googleusercontent.com'
    const redirectUri = process.env.NEXT_PUBLIC_GOOGLE_REDIRECT_URI || 'http://localhost:3000/login/auth/google/callback'

    if (!clientId) {
      setError('Google Client ID is not configured.')
      return
    }

    const scope = encodeURIComponent('openid email profile')
    const authUrl = "https://accounts.google.com/o/oauth2/v2/auth?client_id=" + encodeURIComponent(clientId) + "&redirect_uri=" + encodeURIComponent(redirectUri) + "&response_type=code&scope=" + scope + "&access_type=offline&prompt=select_account"

    window.location.href = authUrl
  }

  const handleDemoLogin = async () => {
    setError('')
    setInfoNotice('')
    setIsSubmitting(true)
    const activeSec = SECTIONS[section] || SECTIONS.driver

    try {
      await login(activeSec.defaultEmail, activeSec.defaultPin, activeSec.targetPath, activeSec.expectedRole)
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

  const activeSection = SECTIONS[section] || SECTIONS.driver

  return (
    <div className="cb-login-split-page">
      {/* ── LEFT HERO PANE ────────────────────────────────────────── */}
      <div className="cb-login-hero-pane">
        {/* Generated Video Running in Background with Glassmorphic Overlay */}
        <div className="cb-hero-bg-media" aria-hidden="true">
          <video
            ref={videoRef}
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            className="cb-hero-video"
          >
            <source src="/gemini_generated_video_d74b510f.mp4" type="video/mp4" />
            <source src="/login-bg.mp4" type="video/mp4" />
          </video>
          <div className="cb-hero-video-tint" />
        </div>

        {/* Topographic EV grid SVG overlay with glowing connection nodes */}
        <div className="cb-hero-topo-overlay" aria-hidden="true">
          <svg
            className="cb-hero-topo-svg"
            viewBox="0 0 700 800"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Smooth topographic contour paths */}
            <path
              d="M-50 480 C120 450, 240 520, 380 490 C500 465, 600 510, 750 470"
              stroke="#ffb500"
              strokeWidth="1.2"
              strokeOpacity="0.3"
            />
            <path
              d="M-80 540 C140 500, 260 600, 420 560 C560 525, 640 590, 780 550"
              stroke="#ffb500"
              strokeWidth="1.2"
              strokeOpacity="0.25"
            />
            <path
              d="M-30 630 C160 580, 280 690, 440 650 C580 615, 680 670, 760 640"
              stroke="#ffb500"
              strokeWidth="1.2"
              strokeOpacity="0.2"
            />
            <path
              d="M-40 710 C180 670, 310 770, 480 730 C610 695, 710 740, 790 720"
              stroke="#ffb500"
              strokeWidth="1"
              strokeOpacity="0.16"
            />
            <path
              d="M-20 400 C150 360, 290 440, 460 410 C590 385, 680 430, 760 395"
              stroke="#ffb500"
              strokeWidth="0.8"
              strokeOpacity="0.2"
            />

            {/* Grid Node 1 */}
            <circle cx="370" cy="554" r="24" stroke="#ffb500" strokeWidth="1.2" strokeOpacity="0.45" />
            <circle cx="370" cy="554" r="8" fill="#ffb500" />

            {/* Grid Node 2 */}
            <circle cx="230" cy="630" r="6" fill="#ffb500" fillOpacity="0.95" />
          </svg>
        </div>

        {/* Brand Logo at Top-Left */}
        <div className="cb-hero-top">
          <div className="cb-hero-brand">
            <span className="cb-brand-icon">
              <Zap size={18} fill="#351c15" color="#351c15" />
            </span>
            <span className="cb-brand-name">ChargeBuddy</span>
          </div>
        </div>

        {/* Center Headline & Value Proposition */}
        <div className="cb-hero-center">
          <h1 className="cb-hero-title">
            Home chargers, shared across your neighbourhood.
          </h1>
          <p className="cb-hero-desc">
            Find a verified charger nearby, book a slot and pay by UPI. Plan
            whole trips with the charging stops already booked.
          </p>
        </div>

        {/* Bottom Feature Tags */}
        <div className="cb-hero-bottom">
          <span className="cb-feature-pill">Verified hosts</span>
          <span className="cb-feature-pill">Live availability</span>
          <span className="cb-feature-pill">UPI payments</span>
        </div>
      </div>

      {/* ── RIGHT AUTH PANE ───────────────────────────────────────── */}
      <div className="cb-login-auth-pane">
        <div className="cb-auth-box">
          <div className="cb-auth-heading-group">
            <h2 className="cb-auth-title">Sign in</h2>
            <p className="cb-auth-subtitle">
              {activeSection.description}
            </p>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="cb-auth-error-banner" role="alert">
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Informative Notice */}
          {infoNotice && (
            <div className="cb-auth-info-banner" role="status">
              <Info size={16} className="shrink-0 mt-0.5" />
              <span>{infoNotice}</span>
            </div>
          )}

          {/* Segmented Switcher for the 4 Roles with Icons */}
          <div className="cb-role-segmented-tabs" role="tablist" aria-label="Select role">
            {Object.values(SECTIONS).map((tab) => {
              const isActive = section === tab.id
              const IconComp = ROLE_ICONS[tab.id] || Car
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`cb-role-tab ${isActive ? 'is-active' : ''}`}
                  onClick={() => handleTabChange(tab.id)}
                >
                  <IconComp size={14} className="cb-role-tab-icon" />
                  <span>{tab.label}</span>
                </button>
              )
            })}
          </div>

          {/* Sign In Form */}
          <form onSubmit={handleSubmit} className="cb-auth-form">
            {/* Email Field with Leading Icon & Clean Professional Placeholder */}
            <div className="cb-input-group">
              <label htmlFor="cb-email-input" className="cb-input-label">
                Email address
              </label>
              <div className="cb-input-wrapper">
                <Mail size={16} className="cb-input-icon" />
                <input
                  id="cb-email-input"
                  type="email"
                  className="cb-text-input has-icon"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            {/* Password Field with Leading Icon & Visibility Toggle */}
            <div className="cb-input-group">
              <div className="cb-label-row">
                <label htmlFor="cb-password-input" className="cb-input-label">
                  Password or PIN
                </label>
                <a
                  href="#forgot"
                  onClick={(e) => {
                    e.preventDefault()
                    setInfoNotice(
                      `Need credentials? Click "Sign in with Demo Account" below to test the ${activeSection.name}, or contact support@chargebuddy.in.`
                    )
                  }}
                  className="cb-forgot-link"
                >
                  Forgot password?
                </a>
              </div>
              <div className="cb-input-wrapper">
                <Lock size={16} className="cb-input-icon" />
                <input
                  id="cb-password-input"
                  type={showPassword ? 'text' : 'password'}
                  className="cb-text-input has-icon has-toggle"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password or PIN"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="cb-password-toggle-btn"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Keep me signed in Checkbox */}
            <div className="cb-checkbox-row">
              <label className="cb-checkbox-label">
                <input
                  type="checkbox"
                  checked={keepSignedIn}
                  onChange={(e) => setKeepSignedIn(e.target.checked)}
                  className="cb-native-checkbox"
                />
                <span className="cb-custom-checkbox"></span>
                <span className="cb-checkbox-text">Keep me signed in</span>
              </label>
            </div>

            {/* Primary Action Button */}
            <button
              type="submit"
              className="cb-btn-primary"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <span className="flex items-center justify-center gap-2">
                  <Loader2 size={16} className="cb-spin" />
                  <span>Authenticating…</span>
                </span>
              ) : (
                <span>Sign in as {activeSection.roleTitle}</span>
              )}
            </button>

            {/* Divider */}
            <div className="cb-auth-divider">
              <span className="cb-divider-line" />
              <span className="cb-divider-text">or continue with</span>
              <span className="cb-divider-line" />
            </div>

            {/* Google Sign-In Button */}
            <button
              type="button"
              className="cb-btn-google"
              onClick={handleGoogleSignIn}
              disabled={isSubmitting}
            >
              <svg width="18" height="18" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>

            {/* Secondary Action: Demo Sign-in Button */}
            <button
              type="button"
              className="cb-btn-secondary"
              onClick={handleDemoLogin}
              disabled={isSubmitting}
            >
              <Sparkles size={15} color="#e89800" />
              <span>Sign in with Demo {activeSection.roleTitle} ({activeSection.defaultEmail})</span>
            </button>

            {/* Footer Registration Link */}
            <div className="cb-auth-footer">
              <span>New to ChargeBuddy? </span>
              <a
                href="#signup"
                className="cb-signup-link"
                onClick={(e) => {
                  e.preventDefault()
                  setShowRegisterModal(true)
                }}
              >
                Create an account
              </a>
            </div>
          </form>
        </div>
      </div>

      {/* ── REGISTRATION MODAL ─────────────────────────────────────── */}
      {showRegisterModal && (
        <div className="cb-modal-backdrop" role="dialog" aria-modal="true">
          <div className="cb-modal-card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-[#351c15]">Create ChargeBuddy Account</h3>
              <button
                type="button"
                onClick={() => setShowRegisterModal(false)}
                className="text-[#8c7e75] hover:text-[#351c15]"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            {regError && (
              <div className="cb-auth-error-banner" role="alert">
                <AlertCircle size={15} className="shrink-0" />
                <span>{regError}</span>
              </div>
            )}

            <form onSubmit={handleRegisterSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#524944] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={regData.fullName}
                  onChange={(e) => setRegData({ ...regData, fullName: e.target.value })}
                  placeholder="e.g. Arun Kumar"
                  className="w-full text-xs p-2.5 border border-[#ded9d3] rounded-lg outline-none focus:border-[#ffb500]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#524944] mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={regData.email}
                  onChange={(e) => setRegData({ ...regData, email: e.target.value })}
                  placeholder="arun@example.com"
                  className="w-full text-xs p-2.5 border border-[#ded9d3] rounded-lg outline-none focus:border-[#ffb500]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#524944] mb-1">Mobile Phone (for SMS Verification)</label>
                <input
                  type="tel"
                  required
                  value={regData.phoneNumber}
                  onChange={(e) => setRegData({ ...regData, phoneNumber: e.target.value })}
                  placeholder="+91 98765 43210"
                  className="w-full text-xs p-2.5 border border-[#ded9d3] rounded-lg outline-none focus:border-[#ffb500]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#524944] mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={regData.password}
                  onChange={(e) => setRegData({ ...regData, password: e.target.value })}
                  placeholder="At least 6 characters"
                  className="w-full text-xs p-2.5 border border-[#ded9d3] rounded-lg outline-none focus:border-[#ffb500]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#524944] mb-1">Account Role</label>
                <select
                  value={regData.role}
                  onChange={(e) => setRegData({ ...regData, role: e.target.value })}
                  className="w-full text-xs p-2.5 border border-[#ded9d3] rounded-lg outline-none focus:border-[#ffb500] bg-white"
                >
                  <option value="DRIVER">EV Driver (Find & Book Chargers)</option>
                  <option value="HOST">Charger Host (Share Home Charger)</option>
                </select>
              </div>

              {regData.role === 'DRIVER' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-[#524944] mb-1">EV Model</label>
                    <input
                      type="text"
                      value={regData.vehicleModel}
                      onChange={(e) => setRegData({ ...regData, vehicleModel: e.target.value })}
                      placeholder="e.g. Tata Nexon EV"
                      className="w-full text-xs p-2.5 border border-[#ded9d3] rounded-lg outline-none focus:border-[#ffb500]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-semibold text-[#524944] mb-1">Battery (kWh)</label>
                      <input
                        type="number"
                        step="0.1"
                        value={regData.batteryCapacityKwh}
                        onChange={(e) => setRegData({ ...regData, batteryCapacityKwh: e.target.value })}
                        className="w-full text-xs p-2.5 border border-[#ded9d3] rounded-lg outline-none focus:border-[#ffb500]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#524944] mb-1">Port Type</label>
                      <select
                        value={regData.connectorType}
                        onChange={(e) => setRegData({ ...regData, connectorType: e.target.value })}
                        className="w-full text-xs p-2.5 border border-[#ded9d3] rounded-lg outline-none focus:border-[#ffb500] bg-white"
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
                  className="flex-1 py-2.5 border border-[#ded9d3] text-xs font-semibold text-[#524944] rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isRegistering}
                  className="flex-1 py-2.5 bg-[#ffb500] text-xs font-bold text-[#351c15] rounded-lg hover:bg-[#e6a300] transition-colors"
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
