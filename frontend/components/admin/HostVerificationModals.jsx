'use client'

import { useState, useEffect } from 'react'
import {
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Eye,
  FileBadge2,
  FileCheck2,
  FileText,
  HelpCircle,
  Loader2,
  Mail,
  MapPin,
  Phone,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  XCircle,
  Zap,
} from 'lucide-react'
import {
  AdminSkyPanel,
  CONNECTOR_LABELS,
  ModalShell,
  StatusPill,
  formatDateTime,
  formatShortDate,
} from '@/components/admin/adminShared'

const REJECT_PRESETS = [
  'ID document image is blurry or unreadable',
  'EB consumer number does not match station address',
  'Premises address proof is incomplete or expired',
  'Submitted charger specifications cannot be verified',
]

const DOC_ICONS = {
  GOVERNMENT_ID: FileBadge2,
  EB_UTILITY_BILL: FileText,
  STATION_PREMISES: Building2,
}

export function formatVerificationStatusLabel(status) {
  const s = String(status || 'PENDING').toUpperCase()
  if (s === 'APPROVED' || s === 'VERIFIED') return s === 'VERIFIED' ? 'Verified' : 'Approved'
  if (s === 'REJECTED') return 'Rejected'
  if (s === 'INFO_REQUESTED') return 'Info Requested'
  return 'Pending'
}

export function buildFallbackDocuments(record) {
  if (!record) return []
  if (Array.isArray(record.documents) && record.documents.length > 0) return record.documents
  if (record.hasSubmittedKyc === false) return []
  const statusNorm = String(record.status || 'PENDING').toUpperCase()
  const docStatus =
    statusNorm === 'APPROVED'
      ? 'VERIFIED'
      : statusNorm === 'REJECTED'
      ? 'REJECTED'
      : statusNorm === 'INFO_REQUESTED'
      ? 'INFO_REQUESTED'
      : 'PENDING'
  return [
    {
      key: 'GOVERNMENT_ID',
      label: 'Government Photo ID',
      documentType: record.idType || 'Aadhaar / PAN KYC',
      referenceNumber: record.maskedIdNumber || 'On file',
      status: docStatus,
      submittedAt: record.submittedAt,
      requiresAuditReveal: true,
      summary: 'Host KYC identity proof on file',
    },
    {
      key: 'EB_UTILITY_BILL',
      label: 'Electricity Board (EB) Utility Bill',
      documentType: 'EB Consumer Connection',
      referenceNumber: record.ebConsumerNo || 'Not provided',
      status: docStatus,
      submittedAt: record.submittedAt,
      requiresAuditReveal: false,
      summary: 'Sanctioned load & tariff category check',
    },
    {
      key: 'STATION_PREMISES',
      label: 'Charger Installation & Address Proof',
      documentType: record.chargerType || 'Residential Service Address',
      referenceNumber: record.chargerLocation || record.address || 'Residential address on file',
      status: docStatus,
      submittedAt: record.submittedAt,
      requiresAuditReveal: false,
      summary: `${record.chargersListedCount ?? 0} registered station(s) linked`,
    },
  ]
}

function openDataUrlInNewTab(dataUrl, mimeType) {
  if (!dataUrl || typeof window === 'undefined') return
  try {
    const [header, base64] = dataUrl.split(',')
    if (!base64) {
      window.open(dataUrl, '_blank', 'noopener,noreferrer')
      return
    }
    const byteString = atob(base64)
    const bytes = new Uint8Array(byteString.length)
    for (let i = 0; i < byteString.length; i += 1) bytes[i] = byteString.charCodeAt(i)
    const detectedType = mimeType || header?.match(/data:([^;]+)/)?.[1] || 'application/octet-stream'
    const blob = new Blob([bytes], { type: detectedType })
    const blobUrl = URL.createObjectURL(blob)
    window.open(blobUrl, '_blank', 'noopener,noreferrer')
    setTimeout(() => URL.revokeObjectURL(blobUrl), 60000)
  } catch {
    window.open(dataUrl, '_blank', 'noopener,noreferrer')
  }
}

function openAttachmentInNewTab(attachmentUrl, mimeType) {
  if (!attachmentUrl || typeof window === 'undefined') return
  if (/^https?:\/\//i.test(attachmentUrl)) {
    window.open(attachmentUrl, '_blank', 'noopener,noreferrer')
    return
  }
  openDataUrlInNewTab(attachmentUrl, mimeType)
}

export function VerificationDocumentsSection({
  verification,
  isRevealed = false,
  revealedId = '',
  revealing = false,
  onRevealId,
}) {
  const docs = buildFallbackDocuments(verification)

  if (docs.length === 0) {
    return (
      <div className="rounded-[14px] border border-dashed border-[#CBD5E1] bg-[#F6FAFF] p-5 text-center">
        <p className="m-0 text-[13px] font-semibold text-[#141D23]">
          No verification documents uploaded yet
        </p>
        <p className="mt-1 mb-0 text-[12px] text-[#64748B]">
          Documents will appear here once the host submits them from their Verification page.
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {docs.map((doc) => {
        const Icon = DOC_ICONS[doc.key] || FileCheck2
        const displayId = isRevealed && revealedId ? revealedId : doc.referenceNumber
        const refValue =
          doc.key === 'GOVERNMENT_ID' && isRevealed
            ? `${displayId} (Access Audited)`
            : doc.referenceNumber || 'Not provided'
        const attachmentUrl = doc.fileUrl || doc.documentUrl || doc.dataUrl
        const isPdf = Boolean(
          attachmentUrl &&
            (/\.pdf(\?|$)/i.test(attachmentUrl) ||
              attachmentUrl.includes('/raw/upload/') ||
              String(doc.mimeType || '').toLowerCase() === 'application/pdf')
        )
        const isImage = Boolean(
          attachmentUrl &&
            !isPdf &&
            (String(doc.mimeType || '').startsWith('image/') ||
              /\.(jpe?g|png|webp)(\?|$)/i.test(attachmentUrl) ||
              attachmentUrl.includes('/image/upload/'))
        )
        const hasAttachment = Boolean(attachmentUrl)

        return (
          <div
            key={doc.key}
            className="rounded-[14px] border border-[#E6EFF8] bg-[#F6FAFF] p-4 transition-colors hover:border-[#DBE4ED]"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex min-w-0 items-start gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-white text-[#006E2A] ring-1 ring-[#DBE4ED]">
                  <Icon size={18} />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="m-0 text-[14px] font-bold text-[#141D23]">{doc.label}</p>
                    <StatusPill status={doc.status} label={formatVerificationStatusLabel(doc.status)} />
                  </div>
                  <p className="mt-0.5 mb-0 text-[12px] font-medium text-[#47464A]">
                    {doc.documentType} • {doc.summary}
                  </p>
                </div>
              </div>

              {doc.requiresAuditReveal && onRevealId && (
                <button
                  type="button"
                  disabled={revealing || isRevealed}
                  onClick={onRevealId}
                  className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-[#DBE4ED] bg-white px-3 text-[11px] font-semibold text-[#006E2A] transition-colors hover:bg-[#E8F8EE] disabled:opacity-65"
                >
                  <Eye size={13} />
                  {revealing ? 'Logging…' : isRevealed ? 'Inspection Logged' : 'Log ID Access'}
                </button>
              )}
            </div>

            {/* Structured document preview card */}
            <div className="mt-3 flex flex-col gap-2 rounded-[12px] border border-dashed border-[#CBD5E1] bg-white px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <span className="text-[10px] font-bold tracking-[0.06em] text-[#64748B] uppercase">
                  Submitted Reference / Proof
                </span>
                <p className="mt-0.5 mb-0 truncate font-mono text-[13px] font-semibold text-[#141D23]">
                  {refValue}
                </p>
              </div>
              <div className="shrink-0 text-left sm:text-right">
                <span className="text-[10px] font-bold tracking-[0.06em] text-[#64748B] uppercase">
                  Submitted
                </span>
                <p className="mt-0.5 mb-0 text-[12px] font-medium text-[#47464A]">
                  {formatShortDate(doc.submittedAt || verification?.submittedAt)}
                </p>
              </div>
            </div>

            {/* Real uploaded file preview / download */}
            {hasAttachment && (
              <div className="mt-3 flex flex-col gap-3 rounded-[12px] border border-[#E6EFF8] bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  {isImage ? (
                    <button
                      type="button"
                      onClick={() => openAttachmentInNewTab(attachmentUrl, doc.mimeType)}
                      className="shrink-0 overflow-hidden rounded-[10px] border border-[#DBE4ED] bg-[#F6FAFF] p-0"
                      title="Open full image"
                    >
                      <img
                        src={attachmentUrl}
                        alt={doc.fileName || doc.label}
                        className="block size-16 object-cover"
                      />
                    </button>
                  ) : (
                    <div className="flex size-12 shrink-0 items-center justify-center rounded-[10px] bg-[#E8F8EE] text-[#006E2A]">
                      <FileText size={20} />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="m-0 truncate text-[13px] font-semibold text-[#141D23]">
                      {doc.fileName || `${doc.label}`}
                    </p>
                    <p className="mt-0.5 mb-0 text-[11px] text-[#64748B]">
                      {doc.fileUrl ? 'Cloudinary document' : doc.mimeType || 'Uploaded file'}
                      {doc.fileSize ? ` • ${(doc.fileSize / 1024).toFixed(1)} KB` : ''}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openAttachmentInNewTab(attachmentUrl, doc.mimeType)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[#DBE4ED] bg-[#F6FAFF] px-3 text-[11px] font-semibold text-[#141D23] hover:bg-[#ECF5FE]"
                  >
                    <ExternalLink size={12} /> Preview
                  </button>
                  <a
                    href={attachmentUrl}
                    target={/^https?:\/\//i.test(attachmentUrl) ? '_blank' : undefined}
                    rel={/^https?:\/\//i.test(attachmentUrl) ? 'noopener noreferrer' : undefined}
                    download={doc.fileName || `${doc.key.toLowerCase()}`}
                    className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[#DBE4ED] bg-white px-3 text-[11px] font-semibold text-[#141D23] no-underline hover:bg-[#ECF5FE]"
                  >
                    <Download size={12} /> Download
                  </a>
                </div>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

export function VerificationDecisionModal({
  open,
  mode, // 'APPROVE' | 'REJECT' | 'REQUEST_INFO'
  application,
  submitting = false,
  onClose,
  onConfirm,
}) {
  const [reason, setReason] = useState('')
  const [messageToHost, setMessageToHost] = useState('')
  const [validationError, setValidationError] = useState('')

  useEffect(() => {
    if (!open) return
    setValidationError('')
    setMessageToHost('')
    if (mode === 'APPROVE') {
      setReason('Identity, EB connection, and charger premises verified')
    } else if (mode === 'REQUEST_INFO') {
      setReason('Please upload an updated electricity bill matching your station address')
    } else {
      setReason('')
    }
  }, [open, mode, application?.id])

  if (!open || !application) return null

  const isReject = mode === 'REJECT'
  const isApprove = mode === 'APPROVE'

  const handleSubmit = () => {
    const trimmed = reason.trim()
    if (isReject && trimmed.length < 5) {
      setValidationError('Please provide a clear rejection reason (at least 5 characters).')
      return
    }
    onConfirm({
      decision: mode,
      reason: trimmed || `Administrator ${String(mode).toLowerCase()} decision`,
      messageToHost: messageToHost.trim() || trimmed,
    })
  }

  return (
    <ModalShell
      open={open}
      onClose={submitting ? undefined : onClose}
      title={
        isApprove
          ? 'Confirm Host Approval'
          : isReject
          ? 'Reject Host Application'
          : 'Request Additional Documentation'
      }
      subtitle="This decision updates the host's verification status and records an immutable admin audit entry."
      footer={
        <>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="h-10 rounded-[10px] border border-[#DBE4ED] bg-white px-4 text-[13px] font-semibold text-[#141D23] hover:bg-[#ECF5FE] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={submitting || (isReject && reason.trim().length < 5)}
            onClick={handleSubmit}
            className={`inline-flex h-10 items-center gap-2 rounded-[10px] border-0 px-5 text-[13px] font-bold transition-colors disabled:opacity-50 ${
              isReject
                ? 'bg-[#BA1A1A] text-white hover:bg-[#991B1B]'
                : isApprove
                ? 'bg-[#00C853] text-[#141D23] hover:bg-[#00b248]'
                : 'bg-[#0F0F11] text-white hover:bg-[#1B1B1D]'
            }`}
          >
            {submitting && <Loader2 size={14} className="animate-spin" />}
            {submitting
              ? 'Saving…'
              : isApprove
              ? 'Confirm & Approve Host'
              : isReject
              ? 'Confirm Rejection'
              : 'Send Info Request'}
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <AdminSkyPanel className="p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="m-0 text-[14px] font-bold text-[#141D23]">{application.hostName}</p>
              <p className="mt-0.5 mb-0 truncate text-[12px] text-[#47464A]">
                {application.hostEmail} • {application.chargerLocation || application.address}
              </p>
            </div>
            <StatusPill
              status={application.status}
              label={formatVerificationStatusLabel(application.status)}
            />
          </div>
        </AdminSkyPanel>

        {isReject && (
          <div>
            <p className="m-0 mb-2 text-[11px] font-bold tracking-[0.04em] text-[#47464A] uppercase">
              Quick Rejection Reasons
            </p>
            <div className="flex flex-wrap gap-1.5">
              {REJECT_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setReason(preset)
                    setValidationError('')
                  }}
                  className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                    reason === preset
                      ? 'border-[#BA1A1A] bg-[#FFDAD6]/60 text-[#BA1A1A]'
                      : 'border-[#DBE4ED] bg-white text-[#47464A] hover:bg-[#ECF5FE]'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>
        )}

        <label className="block text-[12px] font-semibold text-[#141D23]">
          {isReject ? 'Rejection Reason (Required) *' : 'Review Justification'}
          <textarea
            rows={3}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value)
              if (validationError) setValidationError('')
            }}
            placeholder={
              isReject
                ? 'Explain why this host verification request is rejected…'
                : 'Optional review notes for audit log…'
            }
            className="mt-1.5 box-border w-full rounded-[10px] border border-[#DBE4ED] bg-[#F6FAFF] p-3 text-[13px] text-[#141D23] outline-none focus:border-[#006E2A]"
          />
        </label>

        {validationError && (
          <p role="alert" className="m-0 rounded-[10px] bg-[#FFDAD6]/60 px-3 py-2 text-[12px] font-semibold text-[#BA1A1A]">
            {validationError}
          </p>
        )}

        <label className="block text-[12px] font-semibold text-[#141D23]">
          Message to Host (Optional)
          <input
            type="text"
            value={messageToHost}
            onChange={(e) => setMessageToHost(e.target.value)}
            placeholder="Shown to the host on their verification record…"
            className="mt-1.5 box-border h-10 w-full rounded-[10px] border border-[#DBE4ED] bg-[#F6FAFF] px-3 text-[13px] text-[#141D23] outline-none focus:border-[#006E2A]"
          />
        </label>
      </div>
    </ModalShell>
  )
}

export function HostVerificationModal({
  open,
  mode = 'details', // 'details' | 'documents'
  record,
  detail,
  loadingDetail = false,
  isRevealed = false,
  revealedId = '',
  revealing = false,
  onRevealId,
  onClose,
  onOpenFullPage,
  onOpencharger,
  onAction,
}) {
  if (!open || (!record && !detail)) return null
  const data = detail || record
  const chargers = Array.isArray(data?.chargers) ? data.chargers : []
  const audits = Array.isArray(data?.audits) ? data.audits : []
  const status = String(data?.status || 'PENDING').toUpperCase()
  const isDocumentsOnly = mode === 'documents'

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      size={isDocumentsOnly ? 'lg' : 'xl'}
      title={isDocumentsOnly ? `Uploaded Documents — ${data.hostName}` : `Host Application — ${data.hostName}`}
      subtitle={`Verification ID: ${data.id} • Submitted ${formatDateTime(data.submittedAt)}`}
      footer={
        <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {onOpenFullPage && (
              <button
                type="button"
                onClick={() => onOpenFullPage(data.id)}
                className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-[#DBE4ED] bg-white px-3.5 text-[12px] font-semibold text-[#141D23] hover:bg-[#ECF5FE]"
              >
                <ExternalLink size={14} /> Full Dossier Page
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-[10px] border border-[#DBE4ED] bg-white px-4 text-[13px] font-semibold text-[#141D23] hover:bg-[#ECF5FE]"
            >
              Close
            </button>
            {status !== 'INFO_REQUESTED' && (
              <button
                type="button"
                onClick={() => onAction('REQUEST_INFO', data)}
                className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-[#DBE4ED] bg-white px-3.5 text-[13px] font-semibold text-[#141D23] hover:bg-[#ECF5FE]"
              >
                <HelpCircle size={14} /> Request Info
              </button>
            )}
            <button
              type="button"
              disabled={status === 'REJECTED'}
              onClick={() => onAction('REJECT', data)}
              className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-[#BA1A1A]/20 bg-[#FFDAD6]/60 px-4 text-[13px] font-semibold text-[#BA1A1A] hover:bg-[#FFDAD6] disabled:opacity-45"
            >
              <XCircle size={14} /> Reject
            </button>
            <button
              type="button"
              disabled={status === 'APPROVED'}
              onClick={() => onAction('APPROVE', data)}
              className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border-0 bg-[#00C853] px-4 text-[13px] font-bold text-[#141D23] hover:bg-[#00b248] disabled:opacity-45"
            >
              <CheckCircle2 size={14} /> Approve
            </button>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-5">
        {/* Status summary bar */}
        <AdminSkyPanel className="p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex size-11 items-center justify-center rounded-2xl bg-white text-[#006E2A] ring-1 ring-[#DBE4ED]">
                {status === 'APPROVED' ? (
                  <UserCheck size={20} />
                ) : status === 'REJECTED' ? (
                  <ShieldAlert size={20} className="text-[#BA1A1A]" />
                ) : (
                  <ShieldCheck size={20} />
                )}
              </div>
              <div>
                <p className="m-0 text-[15px] font-bold text-[#141D23]">{data.hostName}</p>
                <p className="mt-0.5 mb-0 text-[12px] text-[#47464A]">
                  {data.chargerType || 'No charger listed'} • {data.waitingHours ?? 0}h in queue
                  {data.isOverdue ? ' (Overdue SLA)' : ''}
                </p>
              </div>
            </div>
            <StatusPill status={status} label={formatVerificationStatusLabel(status)} />
          </div>
        </AdminSkyPanel>

        {!isDocumentsOnly && (
          <>
            {/* Personal, Contact & Location Info */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-[12px] border border-[#E6EFF8] bg-[#F6FAFF] p-3.5">
                <p className="m-0 flex items-center gap-1.5 text-[11px] font-bold text-[#64748B] uppercase">
                  <Mail size={13} className="text-[#006E2A]" /> Email Address
                </p>
                <p className="mt-1 mb-0 text-[13px] font-semibold break-all text-[#141D23]">{data.hostEmail}</p>
              </div>

              <div className="rounded-[12px] border border-[#E6EFF8] bg-[#F6FAFF] p-3.5">
                <p className="m-0 flex items-center gap-1.5 text-[11px] font-bold text-[#64748B] uppercase">
                  <Phone size={13} className="text-[#006E2A]" /> Contact Number
                </p>
                <p className="mt-1 mb-0 text-[13px] font-semibold text-[#141D23]">{data.hostPhone || 'Not provided'}</p>
              </div>

              <div className="rounded-[12px] border border-[#E6EFF8] bg-[#F6FAFF] p-3.5">
                <p className="m-0 flex items-center gap-1.5 text-[11px] font-bold text-[#64748B] uppercase">
                  <Calendar size={13} className="text-[#006E2A]" /> Submission Date
                </p>
                <p className="mt-1 mb-0 text-[13px] font-semibold text-[#141D23]">
                  {formatDateTime(data.submittedAt)}
                </p>
              </div>

              <div className="rounded-[12px] border border-[#E6EFF8] bg-[#F6FAFF] p-3.5">
                <p className="m-0 flex items-center gap-1.5 text-[11px] font-bold text-[#64748B] uppercase">
                  <Clock size={13} className="text-[#006E2A]" /> Review Audit Status
                </p>
                <p className="mt-1 mb-0 text-[13px] font-semibold text-[#141D23]">
                  {data.reviewedAt ? `Reviewed ${formatShortDate(data.reviewedAt)}` : 'Awaiting admin decision'}
                </p>
              </div>
            </div>

            <div className="rounded-[12px] border border-[#E6EFF8] bg-[#F6FAFF] p-4">
              <p className="m-0 flex items-center gap-1.5 text-[11px] font-bold text-[#64748B] uppercase">
                <MapPin size={13} className="text-[#006E2A]" /> Charger & Premises Location
              </p>
              <p className="mt-1 mb-0 text-[14px] font-medium text-[#141D23]">
                {data.chargerLocation || data.address || 'Not provided'}
                {data.pincode && !String(data.chargerLocation || data.address || '').includes(data.pincode)
                  ? ` • PIN ${data.pincode}`
                  : ''}
              </p>
            </div>

            {data.reviewNote && (
              <div
                className={`rounded-[12px] border p-3.5 ${
                  status === 'REJECTED'
                    ? 'border-[#BA1A1A]/20 bg-[#FFDAD6]/45'
                    : 'border-[#006E2A]/20 bg-[#E8F8EE]'
                }`}
              >
                <p
                  className={`m-0 text-[11px] font-bold uppercase ${
                    status === 'REJECTED' ? 'text-[#BA1A1A]' : 'text-[#006E2A]'
                  }`}
                >
                  Latest Review Note
                </p>
                <p className="mt-1 mb-0 text-[13px] text-[#141D23]">{data.reviewNote}</p>
              </div>
            )}

            {/* Charger Details Section */}
            <div>
              <h4 className="m-0 mb-2.5 text-[14px] font-bold text-[#141D23]">
                Charger Details ({chargers.length})
              </h4>
              {loadingDetail && chargers.length === 0 ? (
                <div className="h-14 animate-pulse rounded-[12px] bg-[#ECF5FE]" />
              ) : chargers.length === 0 ? (
                <div className="rounded-[12px] border border-[#E6EFF8] bg-[#F6FAFF] p-3.5 text-[13px] text-[#47464A]">
                  This host has not registered any charging stations yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {chargers.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onOpencharger && onOpencharger(c.id)}
                      className="flex w-full items-center justify-between gap-3 rounded-[12px] border border-[#E6EFF8] bg-[#F6FAFF] p-3.5 text-left transition-colors hover:border-[#00C853]/40 hover:bg-[#ECF5FE]"
                    >
                      <div className="min-w-0">
                        <p className="m-0 flex items-center gap-1.5 truncate text-[13px] font-bold text-[#141D23]">
                          <Zap size={14} className="shrink-0 text-[#006E2A]" />
                          <span className="truncate">{c.title}</span>
                        </p>
                        <p className="mt-0.5 mb-0 truncate text-[12px] text-[#47464A]">
                          {CONNECTOR_LABELS[c.connectorType] || c.connectorType} • {c.powerOutputKw} kW
                        </p>
                        {c.address && (
                          <p className="mt-0.5 mb-0 truncate text-[11px] text-[#64748B]">{c.address}</p>
                        )}
                      </div>
                      <StatusPill status={c.status} />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {/* Uploaded Documents Section */}
        <div>
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <h4 className="m-0 text-[14px] font-bold text-[#141D23]">
              Uploaded Verification Documents
            </h4>
            <span className="text-[11px] font-semibold text-[#64748B]">
              {buildFallbackDocuments(data).length} records
            </span>
          </div>
          <VerificationDocumentsSection
            verification={data}
            isRevealed={isRevealed}
            revealedId={revealedId}
            revealing={revealing}
            onRevealId={onRevealId}
          />
        </div>

        {/* Audit History inside details modal */}
        {!isDocumentsOnly && audits.length > 0 && (
          <div>
            <h4 className="m-0 mb-2.5 text-[14px] font-bold text-[#141D23]">KYC Review Audit Trail</h4>
            <div className="flex flex-col gap-2">
              {audits.slice(0, 5).map((a) => (
                <div key={a.id} className="rounded-[10px] border border-[#E6EFF8] bg-[#F6FAFF] px-3.5 py-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold text-[#006E2A]">{a.action}</span>
                    <span className="text-[11px] text-[#64748B]">{formatDateTime(a.timestamp)}</span>
                  </div>
                  {a.reason && <p className="mt-1 mb-0 text-[12px] text-[#141D23]">{a.reason}</p>}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </ModalShell>
  )
}
