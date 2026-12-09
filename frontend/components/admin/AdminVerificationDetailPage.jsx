'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  FileCheck2,
  HelpCircle,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  XCircle,
  Zap,
} from 'lucide-react'
import { apiGet, apiPost } from '@/lib/api'
import {
  AdminCard,
  AdminPageHeader,
  AdminSkyPanel,
  CONNECTOR_LABELS,
  ErrorState,
  LoadingState,
  StatusPill,
  formatDateTime,
} from '@/components/admin/adminShared'
import {
  VerificationDecisionModal,
  VerificationDocumentsSection,
  formatVerificationStatusLabel,
} from '@/components/admin/HostVerificationModals'

export default function AdminVerificationDetailPage({ verificationId, onShowToast }) {
  const router = useRouter()
  const [verification, setVerification] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [isRevealed, setIsRevealed] = useState(false)
  const [revealedId, setRevealedId] = useState('')
  const [revealing, setRevealing] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [modalMode, setModalMode] = useState(null) // 'APPROVE' | 'REJECT' | 'REQUEST_INFO'

  const loadDetail = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await apiGet(`/admin/verifications/${verificationId}`)
      setVerification(res?.data || res)
    } catch (err) {
      setError(err.message || 'Unable to load host verification detail')
    } finally {
      setLoading(false)
    }
  }, [verificationId])

  useEffect(() => {
    loadDetail()
  }, [loadDetail])

  const handleRevealId = async () => {
    setRevealing(true)
    try {
      const res = await apiPost(`/admin/verifications/${verificationId}/reveal`, {})
      setIsRevealed(true)
      setRevealedId(res?.data?.revealedId || '')
      onShowToast?.({
        type: 'success',
        message: 'Sensitive KYC identifier access logged',
        auditId: res?.data?.auditId,
      })
    } catch (err) {
      onShowToast?.({ type: 'error', message: err.message })
    } finally {
      setRevealing(false)
    }
  }

  const handleConfirmDecision = async ({ decision, reason, messageToHost }) => {
    setSubmitting(true)
    try {
      const res = await apiPost(`/admin/verifications/${verificationId}/decision`, {
        decision,
        reason,
        messageToHost,
      })
      const updated = res?.data || res
      setVerification(updated)
      setModalMode(null)
      onShowToast?.({
        type: 'success',
        message: `Host verification ${
          decision === 'APPROVE'
            ? 'approved'
            : decision === 'REJECT'
            ? 'rejected'
            : 'flagged for additional info'
        }`,
        auditId: updated?.auditId,
      })
    } catch (err) {
      onShowToast?.({ type: 'error', message: err.message })
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <LoadingState label="Loading host KYC dossier…" />
  if (error || !verification) return <ErrorState message={error} onRetry={loadDetail} />

  const chargers = verification.chargers || []
  const audits = verification.audits || []
  const effStatus = String(verification.status || 'PENDING').toUpperCase()

  return (
    <div className="flex flex-col gap-6">
      <button
        type="button"
        onClick={() => router.push('/admin/verifications')}
        className="inline-flex w-fit items-center gap-1.5 border-0 bg-transparent p-0 text-[13px] font-semibold text-[#47464A] hover:text-[#141D23]"
      >
        <ArrowLeft size={16} /> Back to Host Verification
      </button>

      <AdminPageHeader
        eyebrow={`KYC RECORD • ${verification.id}`}
        title={verification.hostName}
        subtitle={`${verification.hostEmail} • ${verification.hostPhone || 'No contact number'}`}
        badge={<StatusPill status={effStatus} label={formatVerificationStatusLabel(effStatus)} />}
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setModalMode('REQUEST_INFO')}
              className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-[#DBE4ED] bg-white px-4 text-[13px] font-semibold text-[#141D23] hover:bg-[#ECF5FE]"
            >
              <HelpCircle size={15} /> Request Info
            </button>
            <button
              type="button"
              disabled={effStatus === 'REJECTED'}
              onClick={() => setModalMode('REJECT')}
              className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-[#BA1A1A]/20 bg-[#FFDAD6]/60 px-4 text-[13px] font-semibold text-[#BA1A1A] hover:bg-[#FFDAD6] disabled:opacity-45"
            >
              <XCircle size={15} /> Reject
            </button>
            <button
              type="button"
              disabled={effStatus === 'APPROVED'}
              onClick={() => setModalMode('APPROVE')}
              className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border-0 bg-[#00C853] px-5 text-[13px] font-bold text-[#141D23] hover:bg-[#00b248] disabled:opacity-45"
            >
              <CheckCircle2 size={15} /> Approve Host
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="flex flex-col gap-5 lg:col-span-7">
          {/* Host Personal, Contact & Location Details */}
          <AdminCard className="p-5" glow>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="m-0 text-[16px] font-bold text-[#141D23]">
                Host Application & Premises Details
              </h2>
              <ShieldCheck size={20} className="text-[#006E2A]" />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <AdminSkyPanel className="p-3.5">
                <p className="m-0 flex items-center gap-1.5 text-[11px] font-semibold text-[#47464A] uppercase">
                  <Mail size={12} className="text-[#006E2A]" /> Email Address
                </p>
                <p className="mt-1 mb-0 text-[13px] font-bold break-all text-[#141D23]">
                  {verification.hostEmail}
                </p>
              </AdminSkyPanel>

              <AdminSkyPanel className="p-3.5">
                <p className="m-0 flex items-center gap-1.5 text-[11px] font-semibold text-[#47464A] uppercase">
                  <Phone size={12} className="text-[#006E2A]" /> Contact Number
                </p>
                <p className="mt-1 mb-0 text-[14px] font-bold text-[#141D23]">
                  {verification.hostPhone || 'Not provided'}
                </p>
              </AdminSkyPanel>

              <AdminSkyPanel className="p-3.5">
                <p className="m-0 text-[11px] font-semibold text-[#47464A] uppercase">EB Consumer Number</p>
                <p className="mt-1 mb-0 font-mono text-[14px] font-bold text-[#141D23]">
                  {verification.ebConsumerNo}
                </p>
              </AdminSkyPanel>

              <AdminSkyPanel className="p-3.5">
                <p className="m-0 flex items-center gap-1.5 text-[11px] font-semibold text-[#47464A] uppercase">
                  <Calendar size={12} className="text-[#006E2A]" /> Application Submitted
                </p>
                <p className="mt-1 mb-0 text-[14px] font-semibold text-[#141D23]">
                  {formatDateTime(verification.submittedAt)}
                </p>
              </AdminSkyPanel>
            </div>

            <div className="mt-4 rounded-[12px] border border-[#E6EFF8] bg-[#F6FAFF] p-4">
              <p className="m-0 flex items-center gap-1.5 text-[11px] font-semibold text-[#47464A] uppercase">
                <MapPin size={13} className="text-[#006E2A]" /> Charger & Premises Location
              </p>
              <p className="mt-1.5 mb-0 text-[14px] font-medium text-[#141D23]">
                {verification.chargerLocation || verification.address}
                {verification.pincode &&
                !String(verification.chargerLocation || verification.address || '').includes(verification.pincode)
                  ? ` • PIN ${verification.pincode}`
                  : ''}
              </p>
            </div>

            {verification.reviewNote && (
              <div
                className={`mt-4 rounded-[12px] border p-4 ${
                  effStatus === 'REJECTED'
                    ? 'border-[#BA1A1A]/20 bg-[#FFDAD6]/45'
                    : 'border-[#006E2A]/25 bg-[#E8F8EE]'
                }`}
              >
                <p
                  className={`m-0 text-[11px] font-bold uppercase ${
                    effStatus === 'REJECTED' ? 'text-[#BA1A1A]' : 'text-[#006E2A]'
                  }`}
                >
                  Latest Review Note
                </p>
                <p className="mt-1 mb-0 text-[13px] text-[#141D23]">{verification.reviewNote}</p>
              </div>
            )}
          </AdminCard>

          {/* Document Verification Section */}
          <AdminCard className="p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="m-0 text-[16px] font-bold text-[#141D23]">
                  Uploaded Verification Documents
                </h2>
                <p className="mt-0.5 mb-0 text-[12px] text-[#47464A]">
                  Inspect submitted KYC documents and log sensitive ID checks.
                </p>
              </div>
              <FileCheck2 size={20} className="text-[#006E2A]" />
            </div>

            <VerificationDocumentsSection
              verification={verification}
              isRevealed={isRevealed}
              revealedId={revealedId}
              revealing={revealing}
              onRevealId={handleRevealId}
            />
          </AdminCard>
        </div>

        {/* Listed Chargers & Audits */}
        <div className="flex flex-col gap-5 lg:col-span-5">
          <AdminCard className="p-5">
            <h2 className="m-0 text-[16px] font-bold text-[#141D23]">
              Registered Chargers ({chargers.length})
            </h2>
            <p className="mt-0.5 mb-3 text-[12px] text-[#47464A]">
              {verification.chargerType || 'No charger listed yet'}
            </p>
            <div className="flex flex-col gap-2.5">
              {chargers.length === 0 ? (
                <p className="m-0 text-[13px] text-[#47464A]">
                  Host has not registered a charger yet.
                </p>
              ) : (
                chargers.map((c) => (
                  <div
                    key={c.id}
                    onClick={() => router.push(`/admin/chargers/${c.id}`)}
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-[12px] border border-[#E6EFF8] bg-[#F6FAFF] p-3 hover:bg-[#ECF5FE]"
                  >
                    <div className="min-w-0">
                      <p className="m-0 flex items-center gap-1.5 truncate text-[13px] font-semibold text-[#141D23]">
                        <Zap size={14} className="text-[#006E2A]" /> {c.title}
                      </p>
                      <p className="mt-0.5 mb-0 truncate text-[11px] text-[#47464A]">
                        {CONNECTOR_LABELS[c.connectorType] || c.connectorType} • {c.powerOutputKw} kW
                      </p>
                      {c.address && (
                        <p className="mt-0.5 mb-0 truncate text-[11px] text-[#64748B]">{c.address}</p>
                      )}
                    </div>
                    <StatusPill status={c.status} />
                  </div>
                ))
              )}
            </div>
          </AdminCard>

          <AdminCard className="p-5">
            <h2 className="m-0 text-[16px] font-bold text-[#141D23]">KYC Audit History</h2>
            <div className="mt-3 flex flex-col gap-2.5">
              {audits.length === 0 ? (
                <p className="m-0 text-[13px] text-[#47464A]">No review events recorded yet.</p>
              ) : (
                audits.map((a) => (
                  <div key={a.id} className="rounded-[10px] border border-[#E6EFF8] bg-[#F6FAFF] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-bold text-[#006E2A]">{a.action}</span>
                      <span className="text-[11px] text-[#47464A]">{formatDateTime(a.timestamp)}</span>
                    </div>
                    <p className="mt-1 mb-0 text-[12px] text-[#141D23]">{a.reason}</p>
                  </div>
                ))
              )}
            </div>
          </AdminCard>
        </div>
      </div>

      <VerificationDecisionModal
        open={Boolean(modalMode)}
        mode={modalMode}
        application={verification}
        submitting={submitting}
        onClose={() => setModalMode(null)}
        onConfirm={handleConfirmDecision}
      />
    </div>
  )
}
