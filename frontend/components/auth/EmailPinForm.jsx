'use client'

import { useState } from 'react'
import { Mail, Lock, Eye, EyeOff } from 'lucide-react'

/**
 * EmailPinForm — email + password/PIN form.
 * Props:
 *   email           string
 *   password        string
 *   onEmailChange   fn(val)
 *   onPasswordChange fn(val)
 *   onSwitchToPhone fn()       — switches back to phone/OTP primary mode
 *   activeSectionName string   — e.g. "Driver" for the forgot hint
 */
export default function EmailPinForm({
  email,
  password,
  onEmailChange,
  onPasswordChange,
  onSwitchToPhone,
  onForgotClick,
}) {
  const [showPassword, setShowPassword] = useState(false)

  return (
    <div className="cb-email-pin-form">
      {/* Email field */}
      <div className="cb-input-group">
        <label htmlFor="cb-email-input" className="cb-input-label">
          Email address
        </label>
        <div className="cb-input-wrapper">
          <Mail size={15} className="cb-input-icon" />
          <input
            id="cb-email-input"
            type="email"
            className="cb-text-input has-icon"
            value={email}
            onChange={(e) => onEmailChange(e.target.value)}
            placeholder="name@example.com"
            autoComplete="email"
            required
          />
        </div>
      </div>

      {/* Password / PIN field */}
      <div className="cb-input-group">
        <div className="cb-label-row">
          <label htmlFor="cb-password-input" className="cb-input-label">
            Password or PIN
          </label>
          <button
            type="button"
            className="cb-forgot-link"
            onClick={onForgotClick}
          >
            Forgot password?
          </button>
        </div>
        <div className="cb-input-wrapper">
          <Lock size={15} className="cb-input-icon" />
          <input
            id="cb-password-input"
            type={showPassword ? 'text' : 'password'}
            className="cb-text-input has-icon has-toggle"
            value={password}
            onChange={(e) => onPasswordChange(e.target.value)}
            placeholder="Enter your password or PIN"
            autoComplete="current-password"
            required
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="cb-password-toggle-btn"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            tabIndex={-1}
          >
            {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
          </button>
        </div>
      </div>

      {/* Switch back to phone mode */}
      <div className="cb-switch-mode-row">
        <span className="cb-switch-mode-text">Prefer OTP? </span>
        <button
          type="button"
          className="cb-otp-switch-link"
          onClick={onSwitchToPhone}
        >
          Use mobile number instead
        </button>
      </div>
    </div>
  )
}
