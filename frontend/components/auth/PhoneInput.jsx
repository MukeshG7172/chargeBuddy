'use client'

import { ChevronDown } from 'lucide-react'

/**
 * PhoneInput — India-focused mobile number field.
 * Props:
 *   value       string        — phone number value (10 digits)
 *   onChange    fn(val)       — setter
 *   onSwitchToEmail  fn()     — called when user clicks "Instant OTP Login" (email/pin mode)
 */
export default function PhoneInput({ value, onChange, onSwitchToEmail }) {
  return (
    <div className="cb-phone-input-block">
      <div className="cb-phone-label-row">
        <label htmlFor="cb-phone-input" className="cb-input-label">
          Mobile Phone Number
        </label>
        <button
          type="button"
          className="cb-otp-switch-link"
          onClick={onSwitchToEmail}
          tabIndex={0}
        >
          Instant OTP Login
        </button>
      </div>

      <div className="cb-phone-field-wrapper">
        {/* Country dial code — IN +91 hardcoded for India */}
        <div className="cb-dial-code" aria-label="Country code India +91">
          <span className="cb-flag-emoji" aria-hidden="true">🇮🇳</span>
          <span className="cb-dial-num">+91</span>
          <ChevronDown size={12} className="cb-dial-chevron" aria-hidden="true" />
        </div>

        <div className="cb-dial-divider" aria-hidden="true" />

        <input
          id="cb-phone-input"
          type="tel"
          inputMode="numeric"
          pattern="[6-9][0-9]{9}"
          maxLength={10}
          className="cb-phone-text-input"
          value={value}
          onChange={(e) => {
            // Allow digits only, max 10
            const cleaned = e.target.value.replace(/\D/g, '').slice(0, 10)
            onChange(cleaned)
          }}
          placeholder="Enter 10-digit mobile number"
          autoComplete="tel-national"
          required
        />
      </div>
    </div>
  )
}
