'use client'

import { useState } from 'react'
import { Mail, Lock, Eye, EyeOff } from 'lucide-react'

/**
 * EmailPinForm — email + password/PIN form (primary sign-in method).
 * Props:
 *   email             string
 *   password          string
 *   onEmailChange     fn(val)
 *   onPasswordChange  fn(val)
 *   onForgotClick     fn()       — forgot password hint
 *   rememberMe        bool       — "Keep me signed in" state
 *   onRememberChange  fn(bool)   — omit the checkbox entirely when not provided
 */
export default function EmailPinForm({
  email,
  password,
  onEmailChange,
  onPasswordChange,
  onForgotClick,
  rememberMe = true,
  onRememberChange,
  errors = {},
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
            className={`cb-text-input has-icon${errors.email ? ' is-invalid' : ''}`}
            value={email}
            onChange={(e) => onEmailChange(e.target.value)}
            placeholder="name@example.com"
            autoComplete="email"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'cb-email-error' : undefined}
            required
          />
        </div>
        {errors.email && (
          <p id="cb-email-error" role="alert" className="cb-field-error">
            {errors.email}
          </p>
        )}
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
            className={`cb-text-input has-icon has-toggle${errors.password ? ' is-invalid' : ''}`}
            value={password}
            onChange={(e) => onPasswordChange(e.target.value)}
            placeholder="Enter your password or 6-digit PIN"
            autoComplete="current-password"
            maxLength={128}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? 'cb-password-error' : undefined}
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
        {errors.password && (
          <p id="cb-password-error" role="alert" className="cb-field-error">
            {errors.password}
          </p>
        )}
      </div>

      {/* Keep me signed in */}
      {onRememberChange && (
        <label className="cb-keep-row">
          <input
            id="cb-keep-signed-in"
            type="checkbox"
            className="cb-keep-checkbox"
            checked={rememberMe}
            onChange={(e) => onRememberChange(e.target.checked)}
          />
          <span className="cb-keep-text">Keep me signed in</span>
        </label>
      )}
    </div>
  )
}
