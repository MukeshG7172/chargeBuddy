'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileBadge2,
  FileCheck2,
  FileText,
  Pencil,
  ShieldCheck,
  Trash2,
  Upload,
  Zap,
} from 'lucide-react'
import { getHostVerification, submitHostVerification, uploadHostVerificationDocument } from '@/lib/api'
import { validateFullName, validatePincode } from '@/lib/validators'
import { useAuth } from '@/context/AuthContext'
import ErrorState from '@/components/common/ErrorState'
import {
  Badge,
  PageHeader,
  Pills,
  Skeleton,
  Spinner,
  card,
  cx,
  field,
  inset,
  primaryButton,
  secondaryButton,
} from '@/components/common/ui'

const MAX_FILE_BYTES = 5 * 1024 * 1024 // 5 MB per file
const ALLOWED_MIME = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'application/pdf']

const ID_TYPES = [
  { value: 'Aadhaar', label: 'Aadhaar (12 digits)' },
  { value: 'PAN', label: 'PAN Card' },
  { value: 'Driving Licence', label: 'Driving Licence' },
  { value: 'Passport', label: 'Passport' },
]

const CHARGER_TYPE_OPTIONS = [
  { value: 'Type 2 AC', label: 'Type 2 AC' },
  { value: 'CCS2 DC Fast', label: 'CCS2 DC Fast' },
  { value: 'Bharat AC001', label: 'Bharat AC001' },
  { value: 'CHAdeMO', label: 'CHAdeMO' },
  { value: '3-Pin Socket', label: '3-Pin Socket' },
]

const STATUS_META = {
  APPROVED: { tone: 'green', label: 'Verified Host', icon: CheckCircle2 },
  PENDING: { tone: 'amber', label: 'Under Review', icon: Clock },
  INFO_REQUESTED: { tone: 'amber', label: 'Additional Info Requested', icon: AlertTriangle },
  REJECTED: { tone: 'red', label: 'Verification Rejected', icon: AlertTriangle },
  NOT_SUBMITTED: { tone: 'slate', label: 'Not Submitted', icon: ShieldCheck },
}

const DOC_SLOTS = [
  {
    key: 'GOVERNMENT_ID',
    label: 'Government Photo ID',
    helper: 'Upload a clear photo or PDF of your Aadhaar, PAN, Driving Licence, or Passport.',
    required: true,
    icon: FileBadge2,
  },
  {
    key: 'EB_UTILITY_BILL',
    label: 'Electricity Board (EB) Utility Bill',
    helper: 'Upload your latest residential/commercial EB bill matching your installation premises.',
    required: true,
    icon: FileText,
  },
  {
    key: 'STATION_PREMISES',
    label: 'Charger / Premises Photo (Optional)',
    helper: 'Photo of your installed EV wallbox or parking bay helps speed up approval.',
    required: false,
    icon: Building2,
  },
]

function formatFileSize(bytes) {
  if (!bytes) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function formatDisplayDate(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return String(iso)
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

function DocumentUploadBox({ slot, fileState, existingDoc, uploading = false, error, onSelectFile, onClear }) {
  const inputRef = useRef(null)
  const Icon = slot.icon
  const activeFile = fileState || existingDoc
  const assetUrl = activeFile?.fileUrl || activeFile?.documentUrl || activeFile?.dataUrl
  const isPdf = Boolean(
    assetUrl &&
      (/\.pdf(\?|$)/i.test(assetUrl) ||
        assetUrl.includes('/raw/upload/') ||
        String(activeFile?.mimeType || '').toLowerCase() === 'application/pdf')
  )
  const isImage = Boolean(
    assetUrl &&
      !isPdf &&
      (activeFile?.mimeType?.startsWith('image/') ||
        /\.(jpe?g|png|webp)(\?|$)/i.test(assetUrl) ||
        assetUrl.includes('/image/upload/'))
  )

  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-solid border-[#E5E7EB] bg-[#F8F9FA] p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#111111] ring-1 ring-[#E5E7EB]">
            <Icon size={16} aria-hidden="true" />
          </div>
          <div>
            <p className="text-[14px] font-semibold text-[#111111]">
              {slot.label}{' '}
              {slot.required ? (
                <span className="text-[#C62828]">*</span>
              ) : (
                <span className="text-[12px] font-normal text-[#6B7280]">(Optional)</span>
              )}
            </p>
            <p className="mt-0.5 text-[12px] text-[#6B7280]">{slot.helper}</p>
          </div>
        </div>
        {activeFile && (
          <button
            type="button"
            onClick={() => onClear(slot.key)}
            aria-label={`Remove ${slot.label}`}
            className="inline-flex size-8 items-center justify-center rounded-xl border border-solid border-[#E5E7EB] bg-white text-[#6B7280] hover:text-[#C62828]"
          >
            <Trash2 size={14} aria-hidden="true" />
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,.pdf"
        onChange={(e) => {
          const picked = e.target.files?.[0]
          if (picked) onSelectFile(slot.key, picked)
          e.target.value = ''
        }}
        className="hidden"
      />

      {uploading ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#D1D5DB] bg-white px-4 py-5 text-center">
          <Spinner />
          <span className="text-[13px] font-semibold text-[#111111]">Uploading to Cloudinary…</span>
          <span className="text-[11px] text-[#6B7280]">Securing your verification document</span>
        </div>
      ) : activeFile ? (
        <div className="flex flex-col gap-3 rounded-xl border border-solid border-[#E5E7EB] bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            {isImage ? (
              <img
                src={assetUrl}
                alt={activeFile.fileName || slot.label}
                className="size-14 shrink-0 rounded-lg border border-solid border-[#E5E7EB] object-cover"
              />
            ) : (
              <div className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-[#00C853]/10 text-[#00692C]">
                <FileCheck2 size={20} aria-hidden="true" />
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold text-[#111111]">
                {activeFile.fileName || 'Uploaded document'}
              </p>
              <p className="mt-0.5 text-[12px] text-[#6B7280]">
                {activeFile.fileUrl ? (
                  <span className="font-semibold text-[#00692C]">Uploaded to Cloudinary</span>
                ) : (
                  activeFile.mimeType || 'Document'
                )}
                {activeFile.fileSize ? ` · ${formatFileSize(activeFile.fileSize)}` : ''}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {assetUrl && /^https?:\/\//i.test(assetUrl) && (
              <a
                href={assetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={cx(secondaryButton, 'min-h-9 rounded-xl px-3 text-[12px] no-underline')}
              >
                <ExternalLink size={13} aria-hidden="true" />
                View
              </a>
            )}
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className={cx(secondaryButton, 'min-h-9 rounded-xl px-3.5 text-[12px]')}
            >
              Replace file
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#D1D5DB] bg-white px-4 py-5 text-center transition-colors hover:border-[#0F0F11] hover:bg-[#F8F9FA]"
        >
          <Upload size={18} className="text-[#6B7280]" aria-hidden="true" />
          <span className="text-[13px] font-semibold text-[#111111]">Click to upload JPG, PNG, WebP, or PDF</span>
          <span className="text-[11px] text-[#6B7280]">Maximum file size 5 MB · Uploaded via Cloudinary</span>
        </button>
      )}

      {error && (
        <p role="alert" className="text-[12px] font-medium text-[#C62828]">
          {error}
        </p>
      )}
    </div>
  )
}

export default function HostVerificationPage({
  currentStatus,
  onStatusChange,
  onShowToast,
}) {
  const router = useRouter()
  const { user } = useAuth()

  const [record, setRecord] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [editing, setEditing] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    phoneNumber: user?.phoneNumber || '',
    idType: 'Aadhaar',
    idNumber: '',
    ebConsumerNo: '',
    chargerType: 'Type 2 AC',
    address: '',
    pincode: '',
    confirmed: false,
  })
  const [files, setFiles] = useState({})
  const [uploadingSlots, setUploadingSlots] = useState({})
  const [existingDocs, setExistingDocs] = useState({})
  const [fieldErrors, setFieldErrors] = useState({})

  const onStatusChangeRef = useRef(onStatusChange)
  onStatusChangeRef.current = onStatusChange
  const currentStatusRef = useRef(currentStatus)
  currentStatusRef.current = currentStatus
  const userRef = useRef(user)
  userRef.current = user

  const applyRecordToState = useCallback((data, { updateEditing = true } = {}) => {
    setRecord(data)
    const statusNorm = String(data?.status || currentStatusRef.current || 'NOT_SUBMITTED').toUpperCase()
    onStatusChangeRef.current?.(statusNorm)

    const matchedType =
      CHARGER_TYPE_OPTIONS.find((opt) =>
        String(data?.chargerType || '').toLowerCase().includes(opt.value.toLowerCase())
      )?.value ||
      data?.chargerType ||
      'Type 2 AC'

    setForm((prev) => ({
      ...prev,
      fullName: data?.fullName || userRef.current?.fullName || prev.fullName || '',
      phoneNumber: data?.phoneNumber || userRef.current?.phoneNumber || prev.phoneNumber || '',
      idType: ID_TYPES.some((t) => t.value === data?.idType) ? data.idType : 'Aadhaar',
      idNumber: '',
      ebConsumerNo: data?.ebConsumerNo || '',
      chargerType: matchedType,
      address: data?.address || data?.chargerLocation || '',
      pincode: data?.pincode || '',
      confirmed: Boolean(data?.hasSubmission),
    }))

    const docsMap = {}
    for (const doc of Array.isArray(data?.documents) ? data.documents : []) {
      if (doc?.key && (doc.fileUrl || doc.documentUrl || doc.dataUrl || doc.fileName)) {
        docsMap[doc.key] = doc
      }
    }
    setExistingDocs(docsMap)
    setFiles({})

    if (updateEditing) {
      const needsForm =
        !data?.hasSubmission ||
        ['NOT_SUBMITTED', 'REJECTED', 'INFO_REQUESTED'].includes(statusNorm)
      setEditing(needsForm)
    }
  }, [])

  const loadVerification = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      const data = await getHostVerification()
      applyRecordToState(data, { updateEditing: true })
    } catch (err) {
      setLoadError(err?.message || 'Unable to load host verification status.')
    } finally {
      setLoading(false)
    }
  }, [applyRecordToState])

  useEffect(() => {
    loadVerification()
  }, [loadVerification])

  const handleSelectFile = async (slotKey, pickedFile) => {
    setFieldErrors((prev) => ({ ...prev, [slotKey]: '' }))
    const extAllowed = /\.(jpe?g|png|webp|pdf)$/i.test(pickedFile.name || '')
    if (!ALLOWED_MIME.includes((pickedFile.type || '').toLowerCase()) && !extAllowed) {
      setFieldErrors((prev) => ({
        ...prev,
        [slotKey]: 'Invalid file type. Upload a JPG, PNG, WebP, or PDF file.',
      }))
      return
    }
    if (pickedFile.size > MAX_FILE_BYTES) {
      setFieldErrors((prev) => ({
        ...prev,
        [slotKey]: 'File exceeds 5 MB limit. Please choose a smaller file.',
      }))
      return
    }

    setUploadingSlots((prev) => ({ ...prev, [slotKey]: true }))
    try {
      const uploaded = await uploadHostVerificationDocument(pickedFile, slotKey)
      const fileUrl = uploaded?.secureUrl || uploaded?.url
      if (!fileUrl) {
        throw new Error('Upload succeeded but no Cloudinary URL was returned.')
      }
      setFiles((prev) => ({
        ...prev,
        [slotKey]: {
          fileName: uploaded.originalFilename || pickedFile.name,
          mimeType: pickedFile.type || (uploaded.format === 'pdf' ? 'application/pdf' : `image/${uploaded.format || 'jpeg'}`),
          fileSize: uploaded.bytes || pickedFile.size,
          fileUrl,
          publicId: uploaded.publicId || '',
        },
      }))
      const slotMeta = DOC_SLOTS.find((s) => s.key === slotKey)
      onShowToast?.(`${slotMeta?.label || 'Document'} uploaded to Cloudinary.`, 'success')
    } catch (err) {
      const msg = err?.message || 'Unable to upload document to Cloudinary.'
      setFieldErrors((prev) => ({ ...prev, [slotKey]: msg }))
      onShowToast?.(msg, 'error')
    } finally {
      setUploadingSlots((prev) => ({ ...prev, [slotKey]: false }))
    }
  }

  const handleClearFile = (slotKey) => {
    setFiles((prev) => {
      const next = { ...prev }
      delete next[slotKey]
      return next
    })
    setExistingDocs((prev) => {
      const next = { ...prev }
      delete next[slotKey]
      return next
    })
  }

  const validate = () => {
    const errs = {}
    const nameErr = validateFullName(form.fullName)
    if (nameErr) errs.fullName = nameErr

    const phoneDigits = String(form.phoneNumber || '').replace(/\D/g, '')
    if (phoneDigits.length < 10 || phoneDigits.length > 15) {
      errs.phoneNumber = 'Enter a valid contact number (at least 10 digits).'
    }

    const cleanId = String(form.idNumber || '').trim()
    if (!cleanId && !record?.hasSubmission) {
      errs.idNumber = 'Document number is required.'
    } else if (cleanId) {
      if (form.idType === 'Aadhaar' && !/^\d{12}$/.test(cleanId.replace(/\s+/g, ''))) {
        errs.idNumber = 'Aadhaar must be exactly 12 digits.'
      } else if (form.idType === 'PAN' && !/^[A-Z]{5}\d{4}[A-Z]$/i.test(cleanId)) {
        errs.idNumber = 'PAN must be 10 characters (e.g. ABCDE1234F).'
      } else if (cleanId.length < 5) {
        errs.idNumber = 'Enter a valid ID document number.'
      }
    }

    if (String(form.ebConsumerNo || '').trim().length < 4) {
      errs.ebConsumerNo = 'Enter your Electricity Board (EB) consumer number.'
    }

    if (String(form.address || '').trim().length < 8) {
      errs.address = 'Enter your complete charger installation address.'
    }

    const pinErr = validatePincode(form.pincode)
    if (pinErr) errs.pincode = pinErr

    if (!files.GOVERNMENT_ID && !existingDocs.GOVERNMENT_ID) {
      errs.GOVERNMENT_ID = 'Please upload your Government Photo ID.'
    }
    if (!files.EB_UTILITY_BILL && !existingDocs.EB_UTILITY_BILL) {
      errs.EB_UTILITY_BILL = 'Please upload your Electricity Board (EB) utility bill.'
    }

    if (!form.confirmed) {
      errs.confirmed = 'Please confirm that these details and documents are accurate.'
    }

    setFieldErrors(errs)
    return Object.keys(errs).length === 0
  }

  const isUploadingAny = Object.values(uploadingSlots).some(Boolean)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitError('')
    if (isUploadingAny) {
      setSubmitError('Please wait for your KYC documents to finish uploading to Cloudinary.')
      return
    }
    if (!validate()) return

    setSubmitting(true)
    try {
      const documentsPayload = DOC_SLOTS.map((slot) => {
        const uploaded = files[slot.key]
        const prev = existingDocs[slot.key]
        if (!uploaded && !prev) return null
        return {
          key: slot.key,
          label: slot.label,
          documentType:
            slot.key === 'GOVERNMENT_ID'
              ? form.idType
              : slot.key === 'EB_UTILITY_BILL'
              ? 'EB Consumer Service Card / Bill'
              : form.chargerType || 'Station Premises Photo',
          fileName: uploaded?.fileName || prev?.fileName || '',
          mimeType: uploaded?.mimeType || prev?.mimeType || '',
          fileSize: uploaded?.fileSize || prev?.fileSize || null,
          fileUrl: uploaded?.fileUrl || undefined,
          publicId: uploaded?.publicId || undefined,
          keepExisting: !uploaded && Boolean(prev?.fileUrl || prev?.documentUrl || prev?.dataUrl),
        }
      }).filter(Boolean)

      const updated = await submitHostVerification({
        fullName: form.fullName.trim(),
        phoneNumber: form.phoneNumber.trim(),
        idType: form.idType,
        idNumber: form.idNumber.trim() || undefined,
        ebConsumerNo: form.ebConsumerNo.trim(),
        chargerType: form.chargerType,
        chargerLocation: form.address.trim(),
        address: form.address.trim(),
        pincode: form.pincode.trim(),
        documents: documentsPayload,
      })

      applyRecordToState(updated)
      setEditing(false)
      onShowToast?.('Verification details submitted! Our admin team will review them shortly.', 'success')
    } catch (err) {
      const msg = err?.message || 'Unable to submit host verification details.'
      setSubmitError(msg)
      onShowToast?.(msg, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading && !record) {
    return (
      <>
        <PageHeader
          title="Host verification"
          description="Submit your identity, electricity connection, and charger premises documents."
        />
        <Skeleton rows={3} className="h-36" />
      </>
    )
  }

  if (loadError && !record) {
    return (
      <>
        <PageHeader title="Host verification" />
        <ErrorState message={loadError} onRetry={loadVerification} />
      </>
    )
  }

  const statusNorm = String(record?.status || 'NOT_SUBMITTED').toUpperCase()
  const statusMeta = STATUS_META[statusNorm] || STATUS_META.NOT_SUBMITTED
  const StatusIcon = statusMeta.icon
  const submittedDocs = Array.isArray(record?.documents) ? record.documents : []

  return (
    <>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-3">
            <span>Host verification</span>
            <Badge tone={statusMeta.tone}>
              {statusNorm === 'APPROVED' && <span className="size-1.5 rounded-full bg-[#00C853]" />}
              {statusMeta.label}
            </Badge>
          </span>
        }
        description="Submit your KYC identity, EB service number, and premises documents so ChargeBuddy admins can verify your host account."
      >
        {record?.hasSubmission && !editing && (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className={secondaryButton}
          >
            <Pencil size={15} aria-hidden="true" />
            Update & resubmit
          </button>
        )}
        {statusNorm === 'APPROVED' && (
          <button type="button" onClick={() => router.push('/host')} className={primaryButton}>
            Overview
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        )}
      </PageHeader>

      {/* Cloudinary Configuration Notice */}
      {record?.cloudinaryConfigured === false && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-2xl border border-solid border-[#FFAB00]/40 bg-[#FFAB00]/10 px-4 py-3 text-[13px] text-[#7A4F00]"
        >
          <AlertCircle size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
          <div>
            <strong className="font-semibold">Cloudinary credentials required:</strong> Replace{' '}
            <code className="font-mono text-[12px]">CLOUDINARY_CLOUD_NAME</code>,{' '}
            <code className="font-mono text-[12px]">CLOUDINARY_API_KEY</code>, and{' '}
            <code className="font-mono text-[12px]">CLOUDINARY_API_SECRET</code> in{' '}
            <code className="font-mono text-[12px]">backend/.env</code> and restart the backend server to enable KYC image uploads.
          </div>
        </div>
      )}

      {/* Current Verification Status Card */}
      <section className={cx(card, 'flex flex-col gap-4 p-5 sm:p-6')}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={cx(
                'flex size-10 shrink-0 items-center justify-center rounded-xl',
                statusMeta.tone === 'green'
                  ? 'bg-[#00C853]/12 text-[#00692C]'
                  : statusMeta.tone === 'amber'
                  ? 'bg-[#FFAB00]/15 text-[#8A5A00]'
                  : statusMeta.tone === 'red'
                  ? 'bg-[#E53935]/10 text-[#C62828]'
                  : 'bg-[#F1F2F4] text-[#4B5563]'
              )}
            >
              <StatusIcon size={18} aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-[17px] font-bold text-[#111111]">
                {statusNorm === 'APPROVED' && record?.hasSubmission
                  ? 'Your host KYC verification is approved'
                  : statusNorm === 'APPROVED'
                  ? 'Submit your KYC verification dossier'
                  : statusNorm === 'PENDING'
                  ? 'Verification request is under admin review'
                  : statusNorm === 'INFO_REQUESTED'
                  ? 'Admin requested additional verification information'
                  : statusNorm === 'REJECTED'
                  ? 'Verification rejected — please update and resubmit'
                  : 'Complete verification to get verified by an admin'}
              </h2>
              <p className="mt-1 text-[13px] text-[#6B7280]">
                {record?.hasSubmission
                  ? `Submitted on ${formatDisplayDate(record.submittedAt)}${
                      record.reviewedAt ? ` · Reviewed on ${formatDisplayDate(record.reviewedAt)}` : ''
                    }`
                  : 'Fill out the form below and attach your Government ID and EB utility bill. Your details will appear directly in the Admin Verification dashboard.'}
              </p>
            </div>
          </div>
          {record?.id && (
            <span className="rounded-lg bg-[#F1F2F4] px-2.5 py-1 font-mono text-[12px] font-semibold text-[#4B5563]">
              {record.id}
            </span>
          )}
        </div>

        {record?.reviewNote && (
          <div
            className={cx(
              'rounded-xl border border-solid px-4 py-3 text-[13px]',
              statusNorm === 'REJECTED'
                ? 'border-[#E53935]/25 bg-[#E53935]/8 text-[#C62828]'
                : 'border-[#00C853]/25 bg-[#00C853]/8 text-[#00692C]'
            )}
          >
            <strong className="block text-[11px] tracking-wide uppercase">Reviewer feedback</strong>
            <span className="mt-0.5 block">{record.reviewNote}</span>
          </div>
        )}

        {/* Summary of submitted details when not in edit mode */}
        {record?.hasSubmission && !editing && (
          <div className="flex flex-col gap-4 border-t border-solid border-[#E5E7EB] pt-4">
            <dl className={cx(inset, 'grid grid-cols-1 gap-4 text-[13px] sm:grid-cols-2 lg:grid-cols-3')}>
              <div>
                <dt className="text-[11px] font-semibold text-[#6B7280] uppercase">Full Legal Name</dt>
                <dd className="mt-1 font-semibold text-[#111111]">{record.fullName}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold text-[#6B7280] uppercase">Contact Number</dt>
                <dd className="mt-1 font-semibold text-[#111111]">{record.phoneNumber || '—'}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold text-[#6B7280] uppercase">Government ID</dt>
                <dd className="mt-1 font-semibold text-[#111111]">
                  {record.idType} · <span className="font-mono">{record.maskedIdNumber}</span>
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold text-[#6B7280] uppercase">EB Consumer Number</dt>
                <dd className="mt-1 font-mono font-semibold text-[#111111]">{record.ebConsumerNo || '—'}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold text-[#6B7280] uppercase">Charger Type</dt>
                <dd className="mt-1 flex items-center gap-1.5 font-semibold text-[#111111]">
                  <Zap size={13} className="text-[#00C853]" aria-hidden="true" />
                  {record.chargerType || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold text-[#6B7280] uppercase">Charger Location</dt>
                <dd className="mt-1 font-semibold text-[#111111]">
                  {record.chargerLocation || record.address || '—'}
                  {record.pincode ? ` · PIN ${record.pincode}` : ''}
                </dd>
              </div>
            </dl>

            {submittedDocs.length > 0 && (
              <div>
                <h3 className="mb-2.5 text-[14px] font-bold text-[#111111]">
                  Submitted Documents ({submittedDocs.length})
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {submittedDocs.map((doc) => {
                    const assetUrl = doc.fileUrl || doc.documentUrl || doc.dataUrl
                    const isPdf = Boolean(
                      assetUrl &&
                        (/\.pdf(\?|$)/i.test(assetUrl) ||
                          assetUrl.includes('/raw/upload/') ||
                          String(doc.mimeType || '').toLowerCase() === 'application/pdf')
                    )
                    const isImg = Boolean(
                      assetUrl &&
                        !isPdf &&
                        (doc.mimeType?.startsWith('image/') ||
                          /\.(jpe?g|png|webp)(\?|$)/i.test(assetUrl) ||
                          assetUrl.includes('/image/upload/'))
                    )
                    return (
                      <div
                        key={doc.key}
                        className="flex items-center gap-3 rounded-xl border border-solid border-[#E5E7EB] bg-[#F8F9FA] p-3"
                      >
                        {isImg ? (
                          <img
                            src={assetUrl}
                            alt={doc.fileName || doc.label}
                            className="size-12 shrink-0 rounded-lg border border-solid border-[#E5E7EB] object-cover"
                          />
                        ) : (
                          <div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-white text-[#00692C] ring-1 ring-[#E5E7EB]">
                            <FileCheck2 size={18} aria-hidden="true" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-semibold text-[#111111]">{doc.label}</p>
                          <p className="truncate text-[12px] text-[#6B7280]">
                            {doc.fileName || doc.referenceNumber || doc.documentType}
                          </p>
                        </div>
                        {assetUrl && /^https?:\/\//i.test(assetUrl) && (
                          <a
                            href={assetUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`View ${doc.label}`}
                            className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-solid border-[#E5E7EB] bg-white text-[#111111] hover:bg-[#F1F2F4]"
                          >
                            <ExternalLink size={14} aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* KYC Collection Form */}
      {editing && (
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          {/* 1. Host Personal & Contact Information */}
          <section className={cx(card, 'flex flex-col gap-4 p-5 sm:p-6')}>
            <div>
              <h2 className="text-[18px] font-bold">1. Host Personal & Contact Details</h2>
              <p className="mt-1 text-[13px] text-[#6B7280]">
                These details are displayed to platform administrators for KYC verification.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-[13px] font-semibold text-[#111111]">
                  Full Legal Name <span className="text-[#C62828]">*</span>
                </span>
                <input
                  type="text"
                  value={form.fullName}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, fullName: e.target.value }))
                    setFieldErrors((prev) => ({ ...prev, fullName: '' }))
                  }}
                  placeholder="Name as on Government ID"
                  className={cx(field, 'mt-1.5', fieldErrors.fullName && 'border-[#E53935]')}
                />
                {fieldErrors.fullName && (
                  <span className="mt-1 block text-[12px] text-[#C62828]">{fieldErrors.fullName}</span>
                )}
              </label>

              <label className="block">
                <span className="text-[13px] font-semibold text-[#111111]">
                  Contact Number <span className="text-[#C62828]">*</span>
                </span>
                <input
                  type="tel"
                  value={form.phoneNumber}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, phoneNumber: e.target.value }))
                    setFieldErrors((prev) => ({ ...prev, phoneNumber: '' }))
                  }}
                  placeholder="e.g. 9876543210"
                  className={cx(field, 'mt-1.5', fieldErrors.phoneNumber && 'border-[#E53935]')}
                />
                {fieldErrors.phoneNumber && (
                  <span className="mt-1 block text-[12px] text-[#C62828]">{fieldErrors.phoneNumber}</span>
                )}
              </label>
            </div>

            <label className="block">
              <span className="text-[13px] font-semibold text-[#111111]">Registered Email Address</span>
              <input
                type="email"
                disabled
                value={record?.email || user?.email || ''}
                className={cx(field, 'mt-1.5')}
              />
            </label>
          </section>

          {/* 2. Identity Verification */}
          <section className={cx(card, 'flex flex-col gap-4 p-5 sm:p-6')}>
            <div>
              <h2 className="text-[18px] font-bold">2. Government Identity Proof</h2>
              <p className="mt-1 text-[13px] text-[#6B7280]">
                Provide your government-issued ID number and upload the supporting document.
              </p>
            </div>

            <div>
              <span className="mb-2 block text-[13px] font-semibold text-[#111111]">ID Document Type</span>
              <Pills
                label="ID Document Type"
                options={ID_TYPES}
                value={form.idType}
                onChange={(val) => {
                  setForm((prev) => ({ ...prev, idType: val }))
                  setFieldErrors((prev) => ({ ...prev, idNumber: '' }))
                }}
              />
            </div>

            <label className="block">
              <span className="text-[13px] font-semibold text-[#111111]">
                {form.idType} Number {record?.hasSubmission ? '(leave blank to keep existing)' : <span className="text-[#C62828]">*</span>}
              </span>
              <input
                type="text"
                value={form.idNumber}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, idNumber: e.target.value }))
                  setFieldErrors((prev) => ({ ...prev, idNumber: '' }))
                }}
                placeholder={
                  form.idType === 'Aadhaar'
                    ? 'Enter 12-digit Aadhaar number'
                    : form.idType === 'PAN'
                    ? 'e.g. ABCDE1234F'
                    : 'Enter document number'
                }
                className={cx(field, 'mt-1.5 font-mono', fieldErrors.idNumber && 'border-[#E53935]')}
              />
              {fieldErrors.idNumber && (
                <span className="mt-1 block text-[12px] text-[#C62828]">{fieldErrors.idNumber}</span>
              )}
            </label>

            <DocumentUploadBox
              slot={DOC_SLOTS[0]}
              fileState={files.GOVERNMENT_ID}
              existingDoc={existingDocs.GOVERNMENT_ID}
              uploading={Boolean(uploadingSlots.GOVERNMENT_ID)}
              error={fieldErrors.GOVERNMENT_ID}
              onSelectFile={handleSelectFile}
              onClear={handleClearFile}
            />
          </section>

          {/* 3. Charger Location, Type & Electricity Bill Proof */}
          <section className={cx(card, 'flex flex-col gap-4 p-5 sm:p-6')}>
            <div>
              <h2 className="text-[18px] font-bold">3. Charger Details & EB Utility Proof</h2>
              <p className="mt-1 text-[13px] text-[#6B7280]">
                Verify the installation location, charger connector type, and residential/commercial electricity connection.
              </p>
            </div>

            <div>
              <span className="mb-2 block text-[13px] font-semibold text-[#111111]">Primary Charger Type</span>
              <Pills
                label="Primary Charger Type"
                options={CHARGER_TYPE_OPTIONS}
                value={form.chargerType}
                onChange={(val) => setForm((prev) => ({ ...prev, chargerType: val }))}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <label className="block sm:col-span-2">
                <span className="text-[13px] font-semibold text-[#111111]">
                  Charger & Premises Address <span className="text-[#C62828]">*</span>
                </span>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, address: e.target.value }))
                    setFieldErrors((prev) => ({ ...prev, address: '' }))
                  }}
                  placeholder="Door/Plot No, Street, Area, City"
                  className={cx(field, 'mt-1.5', fieldErrors.address && 'border-[#E53935]')}
                />
                {fieldErrors.address && (
                  <span className="mt-1 block text-[12px] text-[#C62828]">{fieldErrors.address}</span>
                )}
              </label>

              <label className="block">
                <span className="text-[13px] font-semibold text-[#111111]">
                  PIN Code <span className="text-[#C62828]">*</span>
                </span>
                <input
                  type="text"
                  maxLength={6}
                  value={form.pincode}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, pincode: e.target.value }))
                    setFieldErrors((prev) => ({ ...prev, pincode: '' }))
                  }}
                  placeholder="600040"
                  className={cx(field, 'mt-1.5 font-mono', fieldErrors.pincode && 'border-[#E53935]')}
                />
                {fieldErrors.pincode && (
                  <span className="mt-1 block text-[12px] text-[#C62828]">{fieldErrors.pincode}</span>
                )}
              </label>
            </div>

            <label className="block">
              <span className="text-[13px] font-semibold text-[#111111]">
                EB Consumer / Service Number <span className="text-[#C62828]">*</span>
              </span>
              <input
                type="text"
                value={form.ebConsumerNo}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, ebConsumerNo: e.target.value }))
                  setFieldErrors((prev) => ({ ...prev, ebConsumerNo: '' }))
                }}
                placeholder="e.g. 09-123-456-789"
                className={cx(field, 'mt-1.5 font-mono', fieldErrors.ebConsumerNo && 'border-[#E53935]')}
              />
              {fieldErrors.ebConsumerNo && (
                <span className="mt-1 block text-[12px] text-[#C62828]">{fieldErrors.ebConsumerNo}</span>
              )}
            </label>

            <DocumentUploadBox
              slot={DOC_SLOTS[1]}
              fileState={files.EB_UTILITY_BILL}
              existingDoc={existingDocs.EB_UTILITY_BILL}
              uploading={Boolean(uploadingSlots.EB_UTILITY_BILL)}
              error={fieldErrors.EB_UTILITY_BILL}
              onSelectFile={handleSelectFile}
              onClear={handleClearFile}
            />

            <DocumentUploadBox
              slot={DOC_SLOTS[2]}
              fileState={files.STATION_PREMISES}
              existingDoc={existingDocs.STATION_PREMISES}
              uploading={Boolean(uploadingSlots.STATION_PREMISES)}
              error={fieldErrors.STATION_PREMISES}
              onSelectFile={handleSelectFile}
              onClear={handleClearFile}
            />

            <label className="flex cursor-pointer items-start gap-2.5 pt-1 text-[13px] text-[#111111]">
              <input
                type="checkbox"
                checked={form.confirmed}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, confirmed: e.target.checked }))
                  setFieldErrors((prev) => ({ ...prev, confirmed: '' }))
                }}
                className="mt-0.5 size-4 accent-[#0F0F11]"
              />
              <span>
                I confirm that the identity, address, and EB service details above are authentic and match the uploaded documents.
              </span>
            </label>
            {fieldErrors.confirmed && (
              <p className="text-[12px] text-[#C62828]">{fieldErrors.confirmed}</p>
            )}

            {submitError && (
              <p
                role="alert"
                className="rounded-xl border border-solid border-[#E53935]/30 bg-[#E53935]/8 px-3.5 py-2.5 text-[13px] text-[#C62828]"
              >
                {submitError}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-solid border-[#E5E7EB] pt-4">
              {record?.hasSubmission && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setEditing(false)}
                  className={secondaryButton}
                >
                  Cancel
                </button>
              )}
              <button type="submit" disabled={submitting || isUploadingAny} className={primaryButton}>
                {submitting && <Spinner />}
                {isUploadingAny
                  ? 'Uploading documents…'
                  : statusNorm === 'REJECTED' || record?.hasSubmission
                  ? 'Resubmit for verification'
                  : 'Submit for verification'}
              </button>
            </div>
          </section>
        </form>
      )}
    </>
  )
}
