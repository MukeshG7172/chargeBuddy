'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import {
  ShieldCheck,
  Clock,
  AlertTriangle,
  Upload,
  CheckCircle2,
  FileText,
  Loader2,
  ArrowRight,
} from 'lucide-react'
import { mockHostVerification } from '@/src/mocks/host'
import { validateFullName, validatePincode } from '@/lib/validators'

export default function HostVerificationPage({
  currentStatus = 'APPROVED',
  onStatusChange,
  onShowToast,
}) {
  const router = useRouter()
  const fileInputRef = useRef(null)

  // Status can be: 'NOT_SUBMITTED' | 'PENDING' | 'APPROVED' | 'REJECTED'
  const [status, setStatus] = useState(currentStatus || mockHostVerification.status || 'NOT_SUBMITTED')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSavingDraft, setIsSavingDraft] = useState(false)

  // Form State
  const [form, setForm] = useState({
    fullName: mockHostVerification.fullName || 'Senthil Murugan',
    idType: 'Aadhaar',
    idNumber: '921458291048',
    address: 'Plot 42, 2nd Avenue, Anna Nagar East, Chennai',
    pincode: '600040',
    confirmed: true,
  })

  // File Upload State
  const [selectedFile, setSelectedFile] = useState(null)
  const [fileError, setFileError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})

  // Load draft from sessionStorage on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const savedDraft = sessionStorage.getItem('chargebuddy_host_kyc_draft')
        if (savedDraft) {
          const parsed = JSON.parse(savedDraft)
          setForm((prev) => ({ ...prev, ...parsed }))
        }
      } catch {}
    }
  }, [])

  // Poll verification status every 60s when PENDING
  useEffect(() => {
    if (status !== 'PENDING') return
    const interval = setInterval(() => {
      // Simulate verification review check
      console.log('Polling host verification status...')
    }, 60000)
    return () => clearInterval(interval)
  }, [status])

  const handleFileChange = (e) => {
    setFileError('')
    const file = e.target.files?.[0]
    if (!file) return

    // Allowed types: JPG, PNG, PDF
    const allowed = ['image/jpeg', 'image/png', 'application/pdf']
    if (!allowed.includes(file.type)) {
      setFileError('Invalid file type. Please upload a JPG, PNG or PDF document.')
      return
    }

    // Max 5 MB
    if (file.size > 5 * 1024 * 1024) {
      setFileError('File exceeds 5 MB. Please upload a compressed document.')
      return
    }

    setSelectedFile(file)
  }

  const validate = () => {
    const errs = {}
    const nameErr = validateFullName(form.fullName)
    if (nameErr) errs.fullName = nameErr

    if (form.idType === 'Aadhaar') {
      const cleanAadhaar = form.idNumber.replace(/\s+/g, '')
      if (!/^\d{12}$/.test(cleanAadhaar)) {
        errs.idNumber = 'Aadhaar must be exactly 12 digits.'
      }
    } else if (form.idType === 'PAN') {
      if (!/^[A-Z]{5}\d{4}[A-Z]$/i.test(form.idNumber.trim())) {
        errs.idNumber = 'PAN must be 10 characters (e.g. ABCDE1234F).'
      }
    } else if (!form.idNumber.trim()) {
      errs.idNumber = 'ID document number is required.'
    }

    if (form.address.trim().length < 10) {
      errs.address = 'Enter a complete residential service address (at least 10 characters).'
    }

    const pinErr = validatePincode(form.pincode)
    if (pinErr) errs.pincode = pinErr

    if (!form.confirmed) {
      errs.confirmed = 'You must confirm these details are accurate.'
    }

    setFieldErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return

    setIsSubmitting(true)
    setTimeout(() => {
      setIsSubmitting(false)
      setStatus('PENDING')
      if (onStatusChange) onStatusChange('PENDING')
      if (onShowToast) onShowToast('Submitted for review. Usually takes 1 to 2 working days.', 'success')
    }, 700)
  }

  const handleSaveDraft = () => {
    setIsSavingDraft(true)
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('chargebuddy_host_kyc_draft', JSON.stringify(form))
    }
    setTimeout(() => {
      setIsSavingDraft(false)
      if (onShowToast) onShowToast('Draft saved on this device', 'info')
    }, 300)
  }

  const handleSimulateApproval = () => {
    setStatus('APPROVED')
    if (onStatusChange) onStatusChange('APPROVED')
    if (onShowToast) onShowToast('Verification approved! Host portal is unlocked.', 'success')
  }

  const handleSimulateRejection = () => {
    setStatus('REJECTED')
    if (onStatusChange) onStatusChange('REJECTED')
  }

  return (
    <div style={{ maxWidth: '780px', margin: '0 auto' }}>
      {/* Page Header */}
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 700, color: '#1E1915', margin: '0 0 6px' }}>
          Verify your identity
        </h1>
        <p style={{ fontSize: '13px', color: '#6F665D', margin: 0 }}>
          Neighbours and EV drivers only book verified hosts with certified residential EB connections.
        </p>
      </div>

      {/* ── STATUS PANEL (One of 4 states) ───────────────────────────────── */}
      <div
        style={{
          background: '#FFFFFF',
          border: '1px solid #E4DED5',
          borderRadius: '8px',
          padding: '20px 24px',
          marginBottom: '24px',
        }}
      >
        {status === 'APPROVED' && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span
                  style={{
                    background: '#EBF5EE',
                    color: '#2E7D4F',
                    border: '1px solid #C3E6CD',
                    padding: '3px 9px',
                    borderRadius: '6px',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                  }}
                >
                  <CheckCircle2 size={13} />
                  <span>Verified Host</span>
                </span>
                <span style={{ fontSize: '12px', color: '#6F665D' }}>Approved on 25 Oct 2026</span>
              </div>
              <button
                type="button"
                onClick={() => router.push('/host')}
                style={{
                  padding: '7px 16px',
                  borderRadius: '6px',
                  background: '#F0A500',
                  color: '#3A271C',
                  border: 'none',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <span>Go to overview</span>
                <ArrowRight size={14} />
              </button>
            </div>
            <p style={{ fontSize: '12.5px', color: '#6F665D', margin: 0 }}>
              Your government identity and residential service connection are confirmed. Your chargers are visible on the public driver map.
            </p>
          </div>
        )}

        {status === 'PENDING' && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <Clock size={16} color="#9A5B00" />
              <strong style={{ fontSize: '13.5px', color: '#9A5B00' }}>
                Under review. Usually takes 1 to 2 working days.
              </strong>
            </div>
            <p style={{ fontSize: '12.5px', color: '#6F665D', margin: '0 0 14px' }}>
              Submitted on <strong>24 Oct 2026</strong>. Our compliance team verifies your residential connection against TNEB records.
            </p>
            {/* Dev toggle helper */}
            <div style={{ display: 'flex', gap: '8px', borderTop: '1px solid #E4DED5', paddingTop: '12px' }}>
              <button
                type="button"
                onClick={handleSimulateApproval}
                style={{
                  padding: '5px 12px',
                  borderRadius: '6px',
                  border: '1px solid #2E7D4F',
                  background: '#EBF5EE',
                  color: '#2E7D4F',
                  fontSize: '11px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                (Demo: Simulate Approval)
              </button>
              <button
                type="button"
                onClick={handleSimulateRejection}
                style={{
                  padding: '5px 12px',
                  borderRadius: '6px',
                  border: '1px solid #B42323',
                  background: '#FBEAE9',
                  color: '#B42323',
                  fontSize: '11px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                (Demo: Simulate Rejection)
              </button>
            </div>
          </div>
        )}

        {status === 'REJECTED' && (
          <div style={{ marginBottom: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <span
                style={{
                  background: '#FBEAE9',
                  color: '#B42323',
                  border: '1px solid #F4BDBA',
                  padding: '3px 9px',
                  borderRadius: '6px',
                  fontSize: '11.5px',
                  fontWeight: 700,
                }}
              >
                Verification Rejected
              </span>
            </div>
            <p style={{ fontSize: '12.5px', color: '#B42323', margin: '0 0 12px' }}>
              <strong>Admin feedback:</strong> {mockHostVerification.rejectionReason}
            </p>
            <span style={{ fontSize: '12px', color: '#6F665D' }}>
              Please correct the fields below and submit again.
            </span>
          </div>
        )}

        {status === 'NOT_SUBMITTED' && (
          <div>
            <strong style={{ fontSize: '13.5px', color: '#1E1915', display: 'block', marginBottom: '4px' }}>
              Verification Not Yet Submitted
            </strong>
            <p style={{ fontSize: '12.5px', color: '#6F665D', margin: 0 }}>
              Complete the quick identity check below to start listing your chargers.
            </p>
          </div>
        )}
      </div>

      {/* ── VERIFICATION FORM (Shown when NOT_SUBMITTED or REJECTED) ──────── */}
      {(status === 'NOT_SUBMITTED' || status === 'REJECTED') && (
        <form
          onSubmit={handleSubmit}
          style={{
            background: '#FFFFFF',
            border: '1px solid #E4DED5',
            borderRadius: '8px',
            padding: '24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '18px',
          }}
        >
          {/* Full Name */}
          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#1E1915', marginBottom: '6px' }}>
              Full Legal Name (as per ID)
            </label>
            <input
              type="text"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              placeholder="e.g. Senthil Murugan"
              style={{
                width: '100%',
                padding: '8px 12px',
                borderRadius: '6px',
                border: `1px solid ${fieldErrors.fullName ? '#B42323' : '#E4DED5'}`,
                fontSize: '13px',
                outline: 'none',
              }}
            />
            {fieldErrors.fullName && (
              <span style={{ fontSize: '11px', color: '#B42323', marginTop: '4px', display: 'block' }}>
                {fieldErrors.fullName}
              </span>
            )}
          </div>

          {/* ID Type & Number */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#1E1915', marginBottom: '6px' }}>
                ID Type
              </label>
              <select
                value={form.idType}
                onChange={(e) => setForm({ ...form, idType: e.target.value })}
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  borderRadius: '6px',
                  border: '1px solid #E4DED5',
                  fontSize: '13px',
                  background: '#FFFFFF',
                }}
              >
                <option value="Aadhaar">Aadhaar (12 Digits)</option>
                <option value="Driving Licence">Driving Licence</option>
                <option value="Passport">Passport</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#1E1915', marginBottom: '6px' }}>
                Document Number
              </label>
              <input
                type="text"
                value={form.idNumber}
                onChange={(e) => setForm({ ...form, idNumber: e.target.value })}
                placeholder={form.idType === 'Aadhaar' ? '12-digit Aadhaar number' : 'Document identifier'}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: '6px',
                  border: `1px solid ${fieldErrors.idNumber ? '#B42323' : '#E4DED5'}`,
                  fontSize: '13px',
                  fontFamily: 'monospace',
                  outline: 'none',
                }}
              />
              {fieldErrors.idNumber && (
                <span style={{ fontSize: '11px', color: '#B42323', marginTop: '4px', display: 'block' }}>
                  {fieldErrors.idNumber}
                </span>
              )}
            </div>
          </div>

          {/* Address Line & PIN Code */}
          <div style={{ display: 'grid', gridTemplateColumns: '3fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#1E1915', marginBottom: '6px' }}>
                Address Line (Installation Premise)
              </label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="Plot/Door No, Street Name, Area"
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: '6px',
                  border: `1px solid ${fieldErrors.address ? '#B42323' : '#E4DED5'}`,
                  fontSize: '13px',
                  outline: 'none',
                }}
              />
              {fieldErrors.address && (
                <span style={{ fontSize: '11px', color: '#B42323', marginTop: '4px', display: 'block' }}>
                  {fieldErrors.address}
                </span>
              )}
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#1E1915', marginBottom: '6px' }}>
                PIN Code
              </label>
              <input
                type="text"
                maxLength={6}
                value={form.pincode}
                onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                placeholder="600040"
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: '6px',
                  border: `1px solid ${fieldErrors.pincode ? '#B42323' : '#E4DED5'}`,
                  fontSize: '13px',
                  fontFamily: 'monospace',
                  outline: 'none',
                }}
              />
              {fieldErrors.pincode && (
                <span style={{ fontSize: '11px', color: '#B42323', marginTop: '4px', display: 'block' }}>
                  {fieldErrors.pincode}
                </span>
              )}
            </div>
          </div>

          {/* Proof of Address Upload (JPG, PNG, PDF max 5MB) */}
          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#1E1915', marginBottom: '6px' }}>
              Proof of Address / Electricity Bill (JPG, PNG or PDF, max 5 MB)
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.pdf"
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />
            <div
              onClick={() => fileInputRef.current?.click()}
              style={{
                border: '1.5px dashed #E4DED5',
                borderRadius: '6px',
                padding: '16px',
                textAlign: 'center',
                cursor: 'pointer',
                background: selectedFile ? '#F6F3EE' : '#FFFFFF',
              }}
            >
              <Upload size={20} color="#6F665D" style={{ margin: '0 auto 6px' }} />
              {selectedFile ? (
                <span style={{ fontSize: '12.5px', fontWeight: 600, color: '#1E1915' }}>
                  Selected: {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)
                </span>
              ) : (
                <div>
                  <span style={{ fontSize: '12.5px', fontWeight: 600, color: '#1E1915' }}>
                    Choose file to upload
                  </span>
                  <span style={{ display: 'block', fontSize: '11px', color: '#6F665D', marginTop: '2px' }}>
                    Click here to browse files on your device
                  </span>
                </div>
              )}
            </div>
            {fileError && (
              <span style={{ fontSize: '11px', color: '#B42323', marginTop: '4px', display: 'block' }}>
                {fileError}
              </span>
            )}
          </div>

          {/* Confirmation Checkbox */}
          <div>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '12.5px' }}>
              <input
                type="checkbox"
                checked={form.confirmed}
                onChange={(e) => setForm({ ...form, confirmed: e.target.checked })}
              />
              <span>I confirm these details are correct and match my official TNEB service card.</span>
            </label>
            {fieldErrors.confirmed && (
              <span style={{ fontSize: '11px', color: '#B42323', marginTop: '4px', display: 'block' }}>
                {fieldErrors.confirmed}
              </span>
            )}
          </div>

          {/* Form Actions */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
            <button
              type="button"
              disabled={isSavingDraft}
              onClick={handleSaveDraft}
              style={{
                padding: '8px 16px',
                borderRadius: '6px',
                border: '1px solid #E4DED5',
                background: '#FFFFFF',
                color: '#1E1915',
                fontSize: '12px',
                fontWeight: 600,
                cursor: isSavingDraft ? 'not-allowed' : 'pointer',
              }}
            >
              {isSavingDraft ? 'Saving…' : 'Save draft'}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              style={{
                padding: '8px 18px',
                borderRadius: '6px',
                background: '#F0A500',
                color: '#3A271C',
                border: 'none',
                fontSize: '12px',
                fontWeight: 700,
                cursor: isSubmitting ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              {isSubmitting && <Loader2 size={14} className="cb-spin" />}
              <span>{status === 'REJECTED' ? 'Resubmit for verification' : 'Submit for verification'}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  )
}

