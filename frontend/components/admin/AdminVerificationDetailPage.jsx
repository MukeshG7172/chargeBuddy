'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  HelpCircle,
  MapPin,
  ShieldCheck,
  XCircle,
  Zap,
} from 'lucide-react'
import { apiGet, apiPost } from '@/lib/api'
import {
  AdminCard,
  AdminPageHeader,
  AdminSkyPanel,
  ErrorState,
  LoadingState,
  ModalShell,
  StatusPill,
  formatDateTime,
} from '@/components/admin/adminShared'

export default function AdminVerificationDetailPage({ verificationId, onShowToast }) {
  const router = useRouter()
  const [verification, setVerification] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [isRevealed, setIsRevealed] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const [modalMode, setModalMode] = useState(null) // 'APPROVE' | 'REJECT' | 'REQUEST_INFO'
  const [reason, setReason] = useState('')
  const [messageToHost, setMessageToHost] = useState('')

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
    try {
      const res = await apiPost(`/admin/verifications/${verificationId}/reveal`, {})
      setIsRevealed(true)
      if (onShowToast) {
        onShowToast({
          type: 'success',
          message: 'Sensitive KYC identifier access logged',
          auditId: res?.data?.auditId,
        })
      }
    } catch (err) {
      if (onShowToast) onShowToast({ type: 'error', message: err.message })
    }
  }

  const submitDecision = async () => {
    if (!modalMode) return
    setSubmitting(true)
    try {
      const res = await apiPost(`/admin/verifications/${verificationId}/decision`, {
        decision: modalMode,
        reason: reason.trim() || `Administrator ${modalMode.toLowerCase()} action`,
        messageToHost: messageToHost.trim() || reason.trim(),
      })
      const updated = res?.data || res
      setVerification(updated)
      setModalMode(null)
      setReason('')
      setMessageToHost('')
      if (onShowToast) {
        onShowToast({
          type: 'success',
          message: `Host verification ${modalMode === 'APPROVE' ? 'approved' : modalMode === 'REJECT' ? 'rejected' : 'flagged for additional info'}`,
          auditId: updated?.auditId,
        })
      }
    } catch (err) {
      if (onShowToast) onShowToast({ type: 'error', message: err.message })
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <LoadingState label="Loading host KYC dossier…" />
  if (error || !verification) return <ErrorState message={error} onRetry={loadDetail} />

  const chargers = verification.chargers || []
  const audits = verification.audits || []

  return (
    <div className="flex flex-col gap-5">
      <button
        type="button"
        onClick={() => router.push('/admin/verifications')}
        className="inline-flex w-fit items-center gap-1.5 border-0 bg-transparent p-0 text-[13px] font-semibold text-[#47464A] hover:text-[#141D23]"
      >
        <ArrowLeft size={16} /> Back to Verification Queue
      </button>

      <AdminPageHeader
        eyebrow={`KYC RECORD • ${verification.id}`}
        title={verification.hostName}
        subtitle={`${verification.hostEmail} • ${verification.hostPhone}`}
        badge={<StatusPill status={verification.status} />}
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setReason('Requested latest electricity utility bill matching station address')
                setModalMode('REQUEST_INFO')
              }}
              className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-[#DBE4ED] bg-white px-4 text-[13px] font-semibold text-[#141D23] hover:bg-[#ECF5FE]"
            >
              <HelpCircle size={15} /> Request Info
            </button>
            <button
              type="button"
              onClick={() => {
                setReason('Document mismatch or insufficient proof')
                setModalMode('REJECT')
              }}
              className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-[#BA1A1A]/20 bg-[#FFDAD6]/50 px-4 text-[13px] font-semibold text-[#BA1A1A] hover:bg-[#FFDAD6]"
            >
              <XCircle size={15} /> Reject
            </button>
            <button
              type="button"
              onClick={() => {
                setReason('Identity and EB connection verified against host address')
                setModalMode('APPROVE')
              }}
              className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border-0 bg-[#00C853] px-5 text-[13px] font-bold text-[#141D23] hover:bg-[#00b248]"
            >
              <CheckCircle2 size={15} /> Approve Host
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Identity & EB Details */}
        <AdminCard className="p-5 lg:col-span-7" glow>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="m-0 text-[16px] font-bold text-[#141D23]">
              Identity & Premises Verification
            </h2>
            <ShieldCheck size={20} className="text-[#006E2A]" />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <AdminSkyPanel className="p-3.5">
              <p className="m-0 text-[11px] font-semibold text-[#47464A] uppercase">ID Document Type</p>
              <p className="mt-1 mb-0 text-[14px] font-bold text-[#141D23]">{verification.idType}</p>
            </AdminSkyPanel>

            <AdminSkyPanel className="p-3.5">
              <div className="flex items-center justify-between gap-2">
                <p className="m-0 text-[11px] font-semibold text-[#47464A] uppercase">ID Number</p>
                {!isRevealed && (
                  <button
                    type="button"
                    onClick={handleRevealId}
                    className="inline-flex items-center gap-1 border-0 bg-transparent p-0 text-[11px] font-bold text-[#006E2A]"
                  >
                    <Eye size={13} /> Log Access
                  </button>
                )}
              </div>
              <p className="mt-1 mb-0 font-mono text-[14px] font-bold text-[#141D23]">
                {verification.maskedIdNumber}
              </p>
            </AdminSkyPanel>

            <AdminSkyPanel className="p-3.5">
              <p className="m-0 text-[11px] font-semibold text-[#47464A] uppercase">EB Consumer Number</p>
              <p className="mt-1 mb-0 font-mono text-[14px] font-bold text-[#141D23]">
                {verification.ebConsumerNo}
              </p>
            </AdminSkyPanel>

            <AdminSkyPanel className="p-3.5">
              <p className="m-0 text-[11px] font-semibold text-[#47464A] uppercase">Submitted</p>
              <p className="mt-1 mb-0 text-[14px] font-semibold text-[#141D23]">
                {formatDateTime(verification.submittedAt)}
              </p>
            </AdminSkyPanel>
          </div>

          <div className="mt-4 rounded-[12px] border border-[#E6EFF8] bg-[#F6FAFF] p-4">
            <p className="m-0 flex items-center gap-1.5 text-[11px] font-semibold text-[#47464A] uppercase">
              <MapPin size={13} className="text-[#006E2A]" /> Premises Address
            </p>
            <p className="mt-1.5 mb-0 text-[14px] font-medium text-[#141D23]">
              {verification.address}
            </p>
          </div>

          {verification.reviewNote && (
            <div className="mt-4 rounded-[12px] border border-[#006E2A]/25 bg-[#E8F8EE] p-4">
              <p className="m-0 text-[11px] font-bold text-[#006E2A] uppercase">Latest Review Note</p>
              <p className="mt-1 mb-0 text-[13px] text-[#141D23]">{verification.reviewNote}</p>
            </div>
          )}
        </AdminCard>

        {/* Listed Chargers & Audits */}
        <div className="flex flex-col gap-5 lg:col-span-5">
          <AdminCard className="p-5">
            <h2 className="m-0 text-[16px] font-bold text-[#141D23]">
              Registered Chargers ({chargers.length})
            </h2>
            <div className="mt-3 flex flex-col gap-2.5">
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
                        {c.powerOutputKw} kW • {c.connectorType}
                      </p>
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

      <ModalShell
        open={Boolean(modalMode)}
        title={
          modalMode === 'APPROVE'
            ? 'Approve Host Verification'
            : modalMode === 'REJECT'
            ? 'Reject Verification'
            : 'Request Additional Documentation'
        }
        subtitle="This action updates the host's verified flag in PostgreSQL and records an immutable audit trail entry."
        onClose={() => setModalMode(null)}
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalMode(null)}
              className="h-10 rounded-[10px] border border-[#DBE4ED] bg-white px-4 text-[13px] font-semibold text-[#141D23]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={submitDecision}
              className={`h-10 rounded-[10px] border-0 px-5 text-[13px] font-bold ${
                modalMode === 'REJECT'
                  ? 'bg-[#BA1A1A] text-white'
                  : 'bg-[#1B1B1D] text-white'
              }`}
            >
              {submitting ? 'Saving…' : 'Confirm Decision'}
            </button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <label className="text-[12px] font-semibold text-[#141D23]">
            Audit Justification
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="mt-1.5 box-border w-full rounded-[10px] border border-[#DBE4ED] bg-[#F6FAFF] p-3 text-[13px] text-[#141D23] outline-none focus:border-[#006E2A]"
            />
          </label>
          <label className="text-[12px] font-semibold text-[#141D23]">
            Note for Host (optional)
            <input
              type="text"
              value={messageToHost}
              onChange={(e) => setMessageToHost(e.target.value)}
              placeholder="Shown on host compliance record…"
              className="mt-1.5 box-border h-10 w-full rounded-[10px] border border-[#DBE4ED] bg-[#F6FAFF] px-3 text-[13px] text-[#141D23] outline-none focus:border-[#006E2A]"
            />
          </label>
        </div>
      </ModalShell>
    </div>
  )
}
