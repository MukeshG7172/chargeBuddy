'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Zap } from 'lucide-react'

export const SECTIONS = {
  driver: {
    id: 'driver',
    label: 'Driver',
    name: 'Driver app',
    roleTitle: 'driver',
    defaultEmail: 'driver@chargebuddy.in',
    defaultPin: '482917',
    targetPath: '/driver',
  },
  host: {
    id: 'host',
    label: 'Host',
    name: 'Host portal',
    roleTitle: 'host',
    defaultEmail: 'host@chargebuddy.in',
    defaultPin: '482917',
    targetPath: '/host',
  },
  fleet: {
    id: 'fleet',
    label: 'Fleet',
    name: 'Fleet manager (UPS layer)',
    roleTitle: 'fleet manager',
    defaultEmail: 'fleet@chargebuddy.in',
    defaultPin: '992041',
    targetPath: '/fleet',
  },
  admin: {
    id: 'admin',
    label: 'Admin',
    name: 'Admin console',
    roleTitle: 'admin',
    defaultEmail: 'admin@chargebuddy.in',
    defaultPin: '482917',
    targetPath: '/admin',
  },
}

export default function LoginView() {
  const router = useRouter()
  const [section, setSection] = useState('driver')
  const [email, setEmail] = useState(SECTIONS.driver.defaultEmail)
  const [password, setPassword] = useState('••••••••••')
  const [keepSignedIn, setKeepSignedIn] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const videoRef = useRef(null)

  // Ensure video reliably autoplays in background on all browsers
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
    if (SECTIONS[roleKey]) {
      setEmail(SECTIONS[roleKey].defaultEmail)
      setPassword('••••••••••')
    }
  }

  const performLogin = (targetRoleKey) => {
    setIsSubmitting(true)
    const targetSection = SECTIONS[targetRoleKey] || SECTIONS.driver

    if (typeof window !== 'undefined') {
      localStorage.setItem(
        'chargebuddy_session',
        JSON.stringify({
          role: targetSection.id,
          name: targetSection.name,
          email,
          loggedInAt: new Date().toISOString(),
        })
      )
    }

    setTimeout(() => {
      setIsSubmitting(false)
      router.push(targetSection.targetPath)
    }, 180)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    performLogin(section)
  }

  const handleDemoLogin = () => {
    performLogin(section)
  }

  const activeSection = SECTIONS[section] || SECTIONS.driver

  return (
    <div className="cb-login-split-page">
      {/* ── LEFT HERO PANE ────────────────────────────────────────── */}
      <div className="cb-login-hero-pane">
        {/* Gemini Generated Video Running in Background with Glassmorphic Overlay */}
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

            {/* Grid Node 1 (Center right node with concentric rings) */}
            <circle cx="370" cy="554" r="24" stroke="#ffb500" strokeWidth="1.2" strokeOpacity="0.45" />
            <circle cx="370" cy="554" r="8" fill="#ffb500" />

            {/* Grid Node 2 (Lower left node) */}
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
            <p className="cb-auth-subtitle">Choose how you use ChargeBuddy.</p>
          </div>
        </div>

          {/* Segmented Switcher for the 4 Roles */}
          <div className="cb-role-segmented-tabs" role="tablist" aria-label="Select role">
            {Object.values(SECTIONS).map((tab) => {
              const isActive = section === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`cb-role-tab ${isActive ? 'is-active' : ''}`}
                  onClick={() => handleTabChange(tab.id)}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>

          {/* Sign In Form */}
          <form onSubmit={handleSubmit} className="cb-auth-form">
            {/* Email Field */}
            <div className="cb-input-group">
              <label htmlFor="cb-email-input" className="cb-input-label">
                Email
              </label>
              <input
                id="cb-email-input"
                type="text"
                className="cb-text-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@chargebuddy.in"
                required
              />
            </div>

            {/* Password Field */}
            <div className="cb-input-group">
              <div className="cb-label-row">
                <label htmlFor="cb-password-input" className="cb-input-label">
                  Password
                </label>
                <a
                  href="#forgot"
                  onClick={(e) => {
                    e.preventDefault()
                    alert(
                      `Demo credentials for ${activeSection.name}:\nEmail: ${activeSection.defaultEmail}\nPIN / Password: ${activeSection.defaultPin}`
                    )
                  }}
                  className="cb-forgot-link"
                >
                  Forgot password?
                </a>
              </div>
              <input
                id="cb-password-input"
                type="password"
                className="cb-text-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                required
              />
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
              {isSubmitting
                ? 'Signing in…'
                : `Sign in as ${activeSection.roleTitle}`}
            </button>

            {/* Divider */}
            <div className="cb-auth-divider">
              <span className="cb-divider-line" />
              <span className="cb-divider-text">or</span>
              <span className="cb-divider-line" />
            </div>

            {/* Secondary Action Button */}
            <button
              type="button"
              className="cb-btn-secondary"
              onClick={handleDemoLogin}
              disabled={isSubmitting}
            >
              Try the demo account
            </button>

            {/* Footer Registration Link */}
            <div className="cb-auth-footer">
              <span>New here? </span>
              <a
                href="#signup"
                className="cb-signup-link"
                onClick={(e) => {
                  e.preventDefault()
                  handleDemoLogin()
                }}
              >
                Create an account
              </a>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
