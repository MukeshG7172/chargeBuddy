'use client'

import { useState } from 'react'
import {
  BatteryCharging,
  Car,
  CheckCircle2,
  ChevronDown,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Phone,
  Plug,
  ShieldCheck,
  User,
} from 'lucide-react'
import RolePillToggle from '@/components/auth/RolePillToggle'
import RoleHintBanner from '@/components/auth/RoleHintBanner'
import {
  BATTERY_KWH_LIMITS,
  normalizeIndianPhone,
  preventInvalidNumberKeys,
  sanitizePhoneInput,
  validateEmail,
  validateOtpCode,
  validateRegistrationForm,
} from '@/components/auth/authValidation'

function FieldError({ id, message }) {
  if (!message) return null
  return (
    <p id={id} role="alert" className="cb-field-error">
      {message}
    </p>
  )
}

const INITIAL_REG = {
  fullName: '',
  email: '',
  phoneNumber: '',
  password: '',
  role: 'DRIVER',
  vehicleModel: 'Tata Nexon EV',
  batteryCapacityKwh: 40.5,
  connectorType: 'CCS_2',
}

export default function RegisterForm({
  initialRole = 'DRIVER',
  onRegister,
  onSendEmailOtp,
  onVerifyEmailOtp,
  onError,
  onInfo,
}) {
  const [regData, setRegData] = useState({
    ...INITIAL_REG,
    role: initialRole === 'HOST' ? 'HOST' : 'DRIVER',
  })
  const [fieldErrors, setFieldErrors] = useState({})
  const [showPassword, setShowPassword] = useState(false)
  const [isRegistering, setIsRegistering] = useState(false)

  // Immediate email OTP verification gate
  const [emailOtp, setEmailOtp] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [emailVerified, setEmailVerified] = useState(false)
  const [emailPreview, setEmailPreview] = useState('')
  const [otpError, setOtpError] = useState('')
  const [sendingOtp, setSendingOtp] = useState(false)
  const [verifyingOtp, setVerifyingOtp] = useState(false)

  const clearBanners = () => {
    onError?.('')
    onInfo?.('')
  }

  const updateField = (key, rawValue) => {
    const value = key === 'phoneNumber' ? sanitizePhoneInput(rawValue) : rawValue
    setRegData((prev) => ({ ...prev, [key]: value }))
    clearBanners()
    setFieldErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev))
  }

  const handleRoleToggle = (roleKey) => {
    setRegData((prev) => ({ ...prev, role: roleKey === 'host' ? 'HOST' : 'DRIVER' }))
    clearBanners()
    setFieldErrors((prev) => ({
      ...prev,
      vehicleModel: undefined,
      batteryCapacityKwh: undefined,
      connectorType: undefined,
    }))
  }

  const handleChangeEmail = () => {
    setEmailVerified(false)
    setOtpSent(false)
    setEmailOtp('')
    setEmailPreview('')
    setOtpError('')
    clearBanners()
  }

  const handleSendOtp = async () => {
    clearBanners()
    setOtpError('')
    const emailErr = validateEmail(regData.email)
    if (emailErr) {
      setFieldErrors((prev) => ({ ...prev, email: emailErr }))
      return
    }
    const targetEmail = regData.email.trim().toLowerCase()
    setSendingOtp(true)
    try {
      const res = await onSendEmailOtp(targetEmail)
      setOtpSent(true)
      setEmailOtp('')
      setEmailPreview(res?.emailOtpPreview || '')
      onInfo?.(`Verification code sent to ${targetEmail}.`)
    } catch (err) {
      onError?.(err.message || 'Could not send verification code. Please try again.')
    } finally {
      setSendingOtp(false)
    }
  }

  const handleVerifyOtp = async () => {
    clearBanners()
    const codeErr = validateOtpCode(emailOtp)
    if (codeErr) {
      setOtpError(codeErr)
      return
    }
    const targetEmail = regData.email.trim().toLowerCase()
    setVerifyingOtp(true)
    try {
      await onVerifyEmailOtp(emailOtp.trim(), targetEmail)
      setEmailVerified(true)
      setOtpSent(false)
      setOtpError('')
      setEmailPreview('')
      setFieldErrors((prev) => ({ ...prev, email: undefined }))
      onInfo?.('Email verified! Complete the rest of the form to create your account.')
    } catch (err) {
      setOtpError(err.message || 'Invalid or expired verification code.')
    } finally {
      setVerifyingOtp(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    clearBanners()

    if (!emailVerified) {
      setFieldErrors((prev) => ({ ...prev, email: 'Please verify your email address before continuing.' }))
      onError?.('Verify your email address to unlock and submit registration.')
      return
    }

    const found = validateRegistrationForm(regData)
    setFieldErrors(found)
    if (Object.keys(found).length > 0) {
      onError?.('Please fix the highlighted fields before creating your account.')
      return
    }

    const normalizedPhone = regData.phoneNumber.trim()
      ? normalizeIndianPhone(regData.phoneNumber)
      : null

    setIsRegistering(true)
    try {
      await onRegister({
        fullName: regData.fullName.trim(),
        email: regData.email.trim().toLowerCase(),
        phoneNumber: normalizedPhone,
        password: regData.password,
        role: regData.role,
        vehicleModel: regData.role === 'DRIVER' ? regData.vehicleModel.trim() : null,
        batteryCapacityKwh: regData.role === 'DRIVER' ? parseFloat(regData.batteryCapacityKwh) : null,
        connectorType: regData.role === 'DRIVER' ? regData.connectorType : null,
      })
    } catch (err) {
      onError?.(err.message || 'Registration failed. Please try again.')
    } finally {
      setIsRegistering(false)
    }
  }

  const pillRole = regData.role === 'HOST' ? 'host' : 'driver'
  const roleTitle = regData.role === 'HOST' ? 'Host' : 'EV Driver'

  return (
    <>
      <RolePillToggle role={pillRole} onChange={handleRoleToggle} />
      <RoleHintBanner role={pillRole} />

      <form noValidate onSubmit={handleSubmit} className="cb-auth-form-new">
        {/* Step 1: Email + immediate SMTP OTP verification */}
        <div className="cb-input-group">
          <label htmlFor="cb-reg-email" className="cb-input-label">
            Email address
          </label>
          <div className="cb-input-wrapper">
            <Mail size={15} className="cb-input-icon" />
            <input
              id="cb-reg-email"
              type="email"
              maxLength={254}
              value={regData.email}
              disabled={emailVerified}
              onChange={(e) => {
                updateField('email', e.target.value)
                if (otpSent) {
                  setOtpSent(false)
                  setEmailOtp('')
                  setOtpError('')
                }
              }}
              placeholder="name@example.com"
              autoComplete="email"
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? 'cb-reg-email-error' : undefined}
              className={`cb-text-input has-icon${fieldErrors.email ? ' is-invalid' : ''}`}
              required
            />
          </div>
          <FieldError id="cb-reg-email-error" message={fieldErrors.email} />

          {!emailVerified ? (
            <>
              <button
                type="button"
                id="cb-reg-verify-email-btn"
                onClick={handleSendOtp}
                disabled={sendingOtp}
                className="cb-verify-email-btn"
              >
                {sendingOtp ? <Loader2 size={14} className="cb-spin" /> : <ShieldCheck size={14} />}
                <span>{sendingOtp ? 'Sending OTP…' : otpSent ? 'Resend Verification Code' : 'Verify Email'}</span>
              </button>

              {otpSent && (
                <div className="cb-otp-inline-box">
                  <div className="cb-otp-row">
                    <div className="cb-input-wrapper">
                      <KeyRound size={15} className="cb-input-icon" />
                      <input
                        id="cb-reg-email-otp"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={emailOtp}
                        onChange={(e) => {
                          setEmailOtp(e.target.value.replace(/\D/g, '').slice(0, 6))
                          setOtpError('')
                        }}
                        placeholder="6-digit OTP"
                        aria-label="Email verification code"
                        aria-invalid={Boolean(otpError)}
                        className={`cb-text-input has-icon${otpError ? ' is-invalid' : ''}`}
                      />
                    </div>
                    <button
                      type="button"
                      id="cb-reg-confirm-otp-btn"
                      onClick={handleVerifyOtp}
                      disabled={verifyingOtp || emailOtp.length !== 6}
                      className="cb-verify-confirm-btn"
                    >
                      {verifyingOtp ? <Loader2 size={14} className="cb-spin" /> : 'Confirm'}
                    </button>
                  </div>
                  <FieldError message={otpError} />
                  {emailPreview && (
                    <p className="cb-reg-lock-hint">
                      Dev Preview OTP (SMTP disabled):{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setEmailOtp(emailPreview)
                          setOtpError('')
                        }}
                        className="cb-signup-link"
                        style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
                      >
                        {emailPreview}
                      </button>
                    </p>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="cb-email-verified-bar">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 size={14} />
                <span>Email verified</span>
              </span>
              <button
                type="button"
                onClick={handleChangeEmail}
                className="cb-forgot-link"
              >
                Change email
              </button>
            </div>
          )}
        </div>

        {!emailVerified && (
          <p className="cb-reg-lock-hint">
            <Lock size={12} />
            <span>Verify your email above to continue filling the form.</span>
          </p>
        )}

        {/* Step 2: Remaining registration fields (unlocked after email verification) */}
        <fieldset
          disabled={!emailVerified}
          className={`cb-reg-gated-fields${!emailVerified ? ' is-locked' : ''}`}
        >
          <div className="cb-input-group">
            <label htmlFor="cb-reg-fullName" className="cb-input-label">
              Full Name
            </label>
            <div className="cb-input-wrapper">
              <User size={15} className="cb-input-icon" />
              <input
                id="cb-reg-fullName"
                type="text"
                maxLength={100}
                value={regData.fullName}
                onChange={(e) => updateField('fullName', e.target.value)}
                placeholder="e.g. Arun Kumar"
                autoComplete="name"
                aria-invalid={Boolean(fieldErrors.fullName)}
                aria-describedby={fieldErrors.fullName ? 'cb-reg-fullName-error' : undefined}
                className={`cb-text-input has-icon${fieldErrors.fullName ? ' is-invalid' : ''}`}
                required
              />
            </div>
            <FieldError id="cb-reg-fullName-error" message={fieldErrors.fullName} />
          </div>

          <div className="cb-input-group">
            <label htmlFor="cb-reg-phoneNumber" className="cb-input-label">
              Mobile Phone (Optional)
            </label>
            <div className="cb-input-wrapper">
              <Phone size={15} className="cb-input-icon" />
              <input
                id="cb-reg-phoneNumber"
                type="tel"
                inputMode="tel"
                maxLength={16}
                value={regData.phoneNumber}
                onChange={(e) => updateField('phoneNumber', e.target.value)}
                placeholder="+91 98765 43210"
                autoComplete="tel"
                aria-invalid={Boolean(fieldErrors.phoneNumber)}
                aria-describedby={fieldErrors.phoneNumber ? 'cb-reg-phoneNumber-error' : undefined}
                className={`cb-text-input has-icon${fieldErrors.phoneNumber ? ' is-invalid' : ''}`}
              />
            </div>
            <FieldError id="cb-reg-phoneNumber-error" message={fieldErrors.phoneNumber} />
          </div>

          <div className="cb-input-group">
            <label htmlFor="cb-reg-password" className="cb-input-label">
              Password
            </label>
            <div className="cb-input-wrapper">
              <Lock size={15} className="cb-input-icon" />
              <input
                id="cb-reg-password"
                type={showPassword ? 'text' : 'password'}
                maxLength={128}
                value={regData.password}
                onChange={(e) => updateField('password', e.target.value)}
                placeholder="At least 6 characters"
                autoComplete="new-password"
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={fieldErrors.password ? 'cb-reg-password-error' : undefined}
                className={`cb-text-input has-icon has-toggle${fieldErrors.password ? ' is-invalid' : ''}`}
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
            <FieldError id="cb-reg-password-error" message={fieldErrors.password} />
          </div>

          {regData.role === 'DRIVER' && (
            <>
              <div className="cb-input-group">
                <label htmlFor="cb-reg-vehicleModel" className="cb-input-label">
                  EV Model
                </label>
                <div className="cb-input-wrapper">
                  <Car size={15} className="cb-input-icon" />
                  <input
                    id="cb-reg-vehicleModel"
                    type="text"
                    maxLength={80}
                    value={regData.vehicleModel}
                    onChange={(e) => updateField('vehicleModel', e.target.value)}
                    placeholder="e.g. Tata Nexon EV"
                    aria-invalid={Boolean(fieldErrors.vehicleModel)}
                    aria-describedby={fieldErrors.vehicleModel ? 'cb-reg-vehicleModel-error' : undefined}
                    className={`cb-text-input has-icon${fieldErrors.vehicleModel ? ' is-invalid' : ''}`}
                  />
                </div>
                <FieldError id="cb-reg-vehicleModel-error" message={fieldErrors.vehicleModel} />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="cb-input-group">
                  <label htmlFor="cb-reg-batteryCapacityKwh" className="cb-input-label">
                    Battery (kWh)
                  </label>
                  <div className="cb-input-wrapper">
                    <BatteryCharging size={15} className="cb-input-icon" />
                    <input
                      id="cb-reg-batteryCapacityKwh"
                      type="number"
                      inputMode="decimal"
                      min={BATTERY_KWH_LIMITS.min}
                      max={BATTERY_KWH_LIMITS.max}
                      step="0.1"
                      value={regData.batteryCapacityKwh}
                      onKeyDown={preventInvalidNumberKeys}
                      onChange={(e) => updateField('batteryCapacityKwh', e.target.value)}
                      aria-invalid={Boolean(fieldErrors.batteryCapacityKwh)}
                      aria-describedby={
                        fieldErrors.batteryCapacityKwh ? 'cb-reg-batteryCapacityKwh-error' : undefined
                      }
                      className={`cb-text-input has-icon${fieldErrors.batteryCapacityKwh ? ' is-invalid' : ''}`}
                    />
                  </div>
                  <FieldError
                    id="cb-reg-batteryCapacityKwh-error"
                    message={fieldErrors.batteryCapacityKwh}
                  />
                </div>

                <div className="cb-input-group">
                  <label htmlFor="cb-reg-connectorType" className="cb-input-label">
                    Port Type
                  </label>
                  <div className="cb-select-wrapper">
                    <Plug size={15} className="cb-input-icon" />
                    <select
                      id="cb-reg-connectorType"
                      value={regData.connectorType}
                      onChange={(e) => updateField('connectorType', e.target.value)}
                      aria-invalid={Boolean(fieldErrors.connectorType)}
                      className={`cb-text-input has-icon cb-text-select${fieldErrors.connectorType ? ' is-invalid' : ''}`}
                    >
                      <option value="CCS_2">CCS 2 (Fast DC/AC)</option>
                      <option value="TYPE_2">Type 2 (AC)</option>
                      <option value="CHADEMO">CHAdeMO</option>
                    </select>
                    <ChevronDown size={15} className="cb-select-chevron" />
                  </div>
                  <FieldError message={fieldErrors.connectorType} />
                </div>
              </div>
            </>
          )}

          <button
            type="submit"
            id="cb-register-cta-btn"
            className="cb-btn-primary-new"
            disabled={!emailVerified || isRegistering}
            style={{ marginTop: 4 }}
          >
            {isRegistering ? (
              <span className="flex items-center justify-center gap-2">
                <Loader2 size={16} className="cb-spin" />
                <span>Creating account…</span>
              </span>
            ) : (
              `Create ${roleTitle} Account →`
            )}
          </button>
        </fieldset>
      </form>
    </>
  )
}
