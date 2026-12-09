'use client'

import { useState, useEffect, useRef } from 'react'
import {
  Mail,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  X,
  Loader2,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'

export default function VerificationModal({ isOpen, onClose, onVerified }) {
  const {
    user,
    sendEmailOtp,
    verifyEmailOtp,
    getVerificationStatus,
    refreshUser,
  } = useAuth()

  const [email, setEmail] = useState('')
  const [emailOtp, setEmailOtp] = useState('')
  const [emailSent, setEmailSent] = useState(false)
  const [emailVerified, setEmailVerified] = useState(false)
  const [emailPreview, setEmailPreview] = useState('')
  const [loadingEmailSend, setLoadingEmailSend] = useState(false)
  const [loadingEmailVerify, setLoadingEmailVerify] = useState(false)
  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const closeTimerRef = useRef(null)

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current)
    }
  }, [])

  useEffect(() => {
    if (!isOpen) return

    setEmail(user?.email || '')
    setEmailOtp('')
    setEmailSent(false)
    setEmailPreview('')
    setError('')
    setSuccessMsg('')

    async function loadStatus() {
      try {
        const status = await getVerificationStatus()
        if (status) {
          setEmailVerified(Boolean(status.emailVerified || status.isVerified))
          if (status.emailOtpPreview) setEmailPreview(status.emailOtpPreview)
        }
      } catch {
        if (user?.isVerified) {
          setEmailVerified(true)
        }
      }
    }
    loadStatus()
  }, [isOpen, user, getVerificationStatus])

  if (!isOpen) return null

  const finishVerification = async () => {
    await refreshUser()
    closeTimerRef.current = setTimeout(() => {
      if (onVerified) onVerified()
      onClose()
    }, 1500)
  }

  const handleSendEmailOtp = async () => {
    const targetEmail = (email || user?.email || '').trim()
    if (!targetEmail) {
      setError('No email address found for your account.')
      return
    }
    try {
      setError('')
      setSuccessMsg('')
      setLoadingEmailSend(true)
      const res = await sendEmailOtp(targetEmail)
      setEmailSent(true)
      setSuccessMsg(`A 6-digit verification code has been emailed to ${targetEmail}.`)
      setEmailPreview(res?.emailOtpPreview || '')
    } catch (err) {
      setError(err.message || 'Failed to send email OTP. Please try again.')
    } finally {
      setLoadingEmailSend(false)
    }
  }

  const handleVerifyEmail = async () => {
    if (!/^\d{6}$/.test(emailOtp.trim())) {
      setError('Please enter the 6-digit verification code sent to your email.')
      return
    }
    try {
      setError('')
      setSuccessMsg('')
      setLoadingEmailVerify(true)
      const res = await verifyEmailOtp(emailOtp.trim(), email || user?.email)
      setEmailVerified(true)
      setSuccessMsg('Email verified! Your account is now unlocked.')
      if (res?.isVerified || res?.emailVerified) {
        await finishVerification()
      }
    } catch (err) {
      setError(err.message || 'Invalid or expired email verification code.')
    } finally {
      setLoadingEmailVerify(false)
    }
  }

  const isRoleHost = (user?.role || '').toUpperCase().includes('HOST')
  const roleName = isRoleHost ? 'Host' : 'Driver'

  return (
    <div className="cb-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div
        className="cb-modal-card cb-verify-modal-card"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '480px', width: '100%', position: 'relative' }}
      >
        <button
          className="cb-modal-close-btn"
          onClick={onClose}
          type="button"
          aria-label="Close verification modal"
          style={{
            position: 'absolute',
            top: '16px',
            right: '16px',
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
            color: '#6b625c',
            padding: '4px',
            borderRadius: '6px',
          }}
        >
          <X size={18} />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '12px',
              background: '#fff9e6',
              border: '1px solid #ffd269',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#b45309',
            }}
          >
            <ShieldCheck size={24} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '700', color: '#1c1917' }}>
              Verify Your {roleName} Email
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: '#78716c' }}>
              Confirm your email with a 6-digit OTP to unlock {isRoleHost ? 'charging station listings' : 'station booking'}.
            </p>
          </div>
        </div>

        {error && (
          <div className="cb-auth-error-banner" style={{ margin: '0 0 14px' }} role="alert">
            <AlertCircle size={15} style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>{error}</span>
          </div>
        )}
        {successMsg && (
          <div
            className="cb-auth-info-banner"
            style={{ margin: '0 0 14px', background: '#ecfdf5', borderColor: '#a7f3d0', color: '#065f46' }}
            role="status"
          >
            <CheckCircle2 size={15} style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>{successMsg}</span>
          </div>
        )}

        <div
          style={{
            background: emailVerified ? '#f0fdf4' : '#fafaf9',
            border: `1px solid ${emailVerified ? '#bbf7d0' : '#e7e5e4'}`,
            borderRadius: '12px',
            padding: '16px',
            marginBottom: '16px',
            transition: 'all 0.2s ease',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Mail size={16} color={emailVerified ? '#15803d' : '#6b625c'} />
              <strong style={{ fontSize: '13px', color: '#292524' }}>Email Address</strong>
            </div>
            {emailVerified ? (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  background: '#dcfce7',
                  color: '#15803d',
                  padding: '3px 8px',
                  borderRadius: '100px',
                  fontSize: '11px',
                  fontWeight: '600',
                }}
              >
                <CheckCircle2 size={12} /> Verified
              </span>
            ) : (
              <span style={{ fontSize: '11px', color: '#b45309', background: '#fef3c7', padding: '3px 8px', borderRadius: '100px', fontWeight: '600' }}>
                Unverified
              </span>
            )}
          </div>

          <div style={{ fontSize: '12.5px', color: '#57534e', marginBottom: emailVerified ? 0 : '12px' }}>
            {email || user?.email || 'No email registered'}
          </div>

          {!emailVerified && (
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <input
                type="text"
                inputMode="numeric"
                placeholder="Enter 6-digit Email OTP"
                value={emailOtp}
                onChange={(e) => setEmailOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                maxLength={6}
                style={{
                  flex: 1,
                  padding: '8px 12px',
                  fontSize: '13px',
                  borderRadius: '8px',
                  border: '1px solid #d6d3d1',
                  letterSpacing: '1px',
                  fontWeight: '600',
                }}
              />
              <button
                type="button"
                onClick={handleSendEmailOtp}
                disabled={loadingEmailSend}
                style={{
                  padding: '8px 12px',
                  fontSize: '12px',
                  fontWeight: '600',
                  background: '#f5f5f4',
                  border: '1px solid #d6d3d1',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                {loadingEmailSend ? <Loader2 size={14} className="animate-spin" /> : emailSent ? 'Resend' : 'Send Code'}
              </button>
              <button
                type="button"
                onClick={handleVerifyEmail}
                disabled={loadingEmailVerify || emailOtp.length !== 6}
                style={{
                  padding: '8px 14px',
                  fontSize: '12px',
                  fontWeight: '600',
                  background: '#ffb500',
                  color: '#241a00',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: emailOtp.length === 6 ? 'pointer' : 'not-allowed',
                  opacity: emailOtp.length === 6 ? 1 : 0.6,
                  whiteSpace: 'nowrap',
                }}
              >
                {loadingEmailVerify ? <Loader2 size={14} className="animate-spin" /> : 'Verify'}
              </button>
            </div>
          )}

          {emailPreview && !emailVerified && (
            <div style={{ marginTop: '8px', fontSize: '11px', color: '#6b625c', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span>Dev Preview OTP (SMTP disabled):</span>
              <code
                onClick={() => setEmailOtp(emailPreview)}
                style={{
                  background: '#fef08a',
                  padding: '2px 6px',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontWeight: '700',
                  color: '#854d0e',
                }}
                title="Click to copy to field"
              >
                {emailPreview}
              </code>
            </div>
          )}
        </div>

        {emailVerified && (
          <div
            style={{
              background: '#ecfdf5',
              border: '1px solid #a7f3d0',
              color: '#065f46',
              padding: '12px',
              borderRadius: '10px',
              textAlign: 'center',
              fontWeight: '700',
              fontSize: '13px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              marginBottom: '12px',
            }}
          >
            <CheckCircle2 size={18} />
            <span>Email Verified! Closing window…</span>
          </div>
        )}

        <div style={{ textAlign: 'center', fontSize: '11px', color: '#a8a29e' }}>
          ChargeBuddy Trust &amp; Safety: Verified email addresses protect residential hosts and drivers.
        </div>
      </div>
    </div>
  )
}
