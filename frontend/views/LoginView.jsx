'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Zap,
  Home,
  Truck,
  ShieldCheck,
  Lock,
  Mail,
  ChevronDown,
  ArrowRight,
  KeyRound,
} from 'lucide-react'
import Brand from '@/components/common/Brand'

export const SECTIONS = {
  driver: {
    id: 'driver',
    name: 'Driver app',
    badge: 'EV Driver',
    defaultEmail: 'driver@chargebuddy.in',
    defaultPin: '482917',
    icon: Zap,
    targetPath: '/driver',
  },
  host: {
    id: 'host',
    name: 'Host portal',
    badge: 'Charger Host',
    defaultEmail: 'host@chargebuddy.in',
    defaultPin: '482917',
    icon: Home,
    targetPath: '/host',
  },
  fleet: {
    id: 'fleet',
    name: 'Fleet manager (UPS layer)',
    badge: 'Fleet Dispatcher',
    defaultEmail: 'fleet@ups-chennai.com',
    defaultPin: '992041',
    icon: Truck,
    targetPath: '/fleet',
  },
  admin: {
    id: 'admin',
    name: 'Admin console',
    badge: 'Administrator',
    defaultEmail: 'admin@chargebuddy.in',
    defaultPin: '482917',
    icon: ShieldCheck,
    targetPath: '/admin',
  },
}

export default function LoginView() {
  const router = useRouter()
  const [section, setSection] = useState('driver')
  const [email, setEmail] = useState(SECTIONS.driver.defaultEmail)
  const [password, setPassword] = useState(SECTIONS.driver.defaultPin)
  const [rememberMe, setRememberMe] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // When dropdown selection changes, sync credentials
  const handleSectionChange = (e) => {
    const selectedKey = e.target.value
    setSection(selectedKey)
    if (SECTIONS[selectedKey]) {
      setEmail(SECTIONS[selectedKey].defaultEmail)
      setPassword(SECTIONS[selectedKey].defaultPin)
    }
  }

  const handleLogin = (e) => {
    e.preventDefault()
    setIsSubmitting(true)

    const targetSection = SECTIONS[section] || SECTIONS.driver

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
    }, 150)
  }

  const activeSection = SECTIONS[section] || SECTIONS.driver
  const ActiveIcon = activeSection.icon

  return (
    <div className="login-page-wrapper">
      {/* Background Video with Opacity & Gradient Overlay */}
      <div className="login-video-bg-container" aria-hidden="true">
        <video
          autoPlay
          loop
          muted
          playsInline
          className="login-video-bg"
        >
          <source src="/login-bg.mp4" type="video/mp4" />
        </video>
        <div className="login-video-overlay" />
      </div>

      {/* Top minimal bar */}
      <header className="login-minimal-header">
        <Brand />
        <div className="login-security-pill">
          <ShieldCheck size={14} />
          <span>Secured Access Portal</span>
        </div>
      </header>

      {/* Centered Normal Login Card */}
      <main className="login-centered-container">
        <div className="login-card">
          <div className="login-card-header">
            <div className={`login-icon-circle ${activeSection.id}`}>
              <ActiveIcon size={24} />
            </div>
            <h2>Sign In to ChargeBuddy</h2>
            <p>Select your section and enter credentials to continue</p>
          </div>

          <form onSubmit={handleLogin} className="login-form">
            {/* Dropdown for the 4 workflow roles */}
            <div className="login-field">
              <label htmlFor="section-select">Portal Section</label>
              <div className="login-select-wrapper">
                <select
                  id="section-select"
                  className="login-select"
                  value={section}
                  onChange={handleSectionChange}
                  aria-label="Select section"
                >
                  <option value="driver">Driver app (/driver)</option>
                  <option value="host">Host portal (/host)</option>
                  <option value="fleet">Fleet manager (/fleet - UPS layer)</option>
                  <option value="admin">Admin console (/admin)</option>
                </select>
                <ChevronDown className="select-arrow-icon" size={16} />
              </div>
            </div>

            {/* Email / Username */}
            <div className="login-field">
              <label htmlFor="login-email">Email or Username</label>
              <div className="login-input-wrapper">
                <Mail className="input-icon" size={16} />
                <input
                  id="login-email"
                  type="text"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@chargebuddy.in"
                  required
                />
              </div>
            </div>

            {/* Password / PIN */}
            <div className="login-field">
              <label htmlFor="login-password">Password / PIN</label>
              <div className="login-input-wrapper">
                <Lock className="input-icon" size={16} />
                <input
                  id="login-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your security PIN or password"
                  required
                />
              </div>
            </div>

            {/* Remember Me & Demo Info */}
            <div className="login-actions-row">
              <label className="remember-checkbox">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span>Remember me</span>
              </label>
              <button
                type="button"
                className="login-hint-link"
                onClick={() =>
                  alert(
                    `Demo credentials for ${activeSection.name}:\nEmail: ${activeSection.defaultEmail}\nPIN: ${activeSection.defaultPin}`
                  )
                }
              >
                <KeyRound size={12} />
                <span>Demo PIN: {activeSection.defaultPin}</span>
              </button>
            </div>

            {/* Sign In Button */}
            <button
              type="submit"
              className="login-btn-primary"
              disabled={isSubmitting}
            >
              <span>{isSubmitting ? 'Signing In…' : `Enter ${activeSection.name}`}</span>
              <ArrowRight size={16} />
            </button>
          </form>
        </div>
      </main>

      <footer className="login-footer">
        <p>ChargeBuddy EV Community Logistics · ISO 27001 Certified</p>
      </footer>
    </div>
  )
}
