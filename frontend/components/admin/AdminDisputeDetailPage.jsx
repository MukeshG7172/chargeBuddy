'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, CheckCircle2, Clock } from 'lucide-react'
import { apiGet, apiPost } from '@/lib/api'
import {
  AdminCard,
  AdminPageHeader,
  AdminSkyPanel,
  ErrorState,
  LoadingState,
  StatusPill,
  formatDateTime,
  formatRupees,
} from '@/components/admin/adminShared'

export default function AdminDisputeDetailPage({ disputeId, onShowToast }) {
  const router = useRouter()
  const [dispute, setDispute] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [outcome, setOutcome] = useState('FULL_DRIVER')
  const [driverRefundAmount, setDriverRefundAmount] = useState(0)
  const [hostPayoutAmount, setHostPayoutAmount] = useState(0)
  const [resolutionNotes, setResolutionNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const loadDetail = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await apiGet(`/admin/disputes/${disputeId}`)
      const d = res?.data || res
      setDispute(d)
      const amt = Number(d?.amountInDispute || 0)
      setDriverRefundAmount(amt)
      setHostPayoutAmount(0)
    } catch (err) {
      setError(err.message || 'Unable to load dispute details')
    } finally {
      setLoading(false)
    }
  }, [disputeId])

  useEffect(() => {
    loadDetail()
  }, [loadDetail])

  const handleOutcomeChange = (next) => {
    setOutcome(next)
    const total = Number(dispute?.amountInDispute || 0)
    if (next === 'FULL_DRIVER') {
      setDriverRefundAmount(total)
      setHostPayoutAmount(0)
    } else if (next === 'UPHOLD_HOST') {
      setDriverRefundAmount(0)
      setHostPayoutAmount(total)
    } else {
      const half = Math.round(total / 2)
      setDriverRefundAmount(half)
      setHostPayoutAmount(Math.max(0, total - half))
    }
  }

  const handleMoveUnderReview = async () => {
    setSubmitting(true)
    try {
      const res = await apiPost(`/admin/disputes/${disputeId}/resolve`, {
        status: 'UNDER_REVIEW',
      })
      setDispute(res?.data || res)
      if (onShowToast) {
        onShowToast({
          type: 'success',
          message: 'Dispute moved to Under Review',
          auditId: res?.data?.auditId,
        })
      }
    } catch (err) {
      if (onShowToast) onShowToast({ type: 'error', message: err.message })
    } finally {
      setSubmitting(false)
    }
  }

  const handleResolve = async (e) => {
    e.preventDefault()
    if (resolutionNotes.trim().length < 5) return
    setSubmitting(true)
    try {
      const res = await apiPost(`/admin/disputes/${disputeId}/resolve`, {
        status: 'RESOLVED',
        outcome,
        driverRefundAmount,
        hostPayoutAmount,
        resolutionNotes: resolutionNotes.trim(),
      })
      const updated = res?.data || res
      setDispute(updated)
      if (onShowToast) {
        onShowToast({
          type: 'success',
          message: 'Dispute resolved and wallet adjustments settled',
          auditId: updated?.auditId,
        })
      }
    } catch (err) {
      if (onShowToast) onShowToast({ type: 'error', message: err.message })
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <LoadingState label="Loading dispute arbitration dossier…" />
  if (error || !dispute) return <ErrorState message={error} onRetry={loadDetail} />

  const isResolved = dispute.status === 'RESOLVED'

  return (
    <div className="flex flex-col gap-5">
      <button
        type="button"
        onClick={() => router.push('/admin/disputes')}
        className="inline-flex w-fit items-center gap-1.5 border-0 bg-transparent p-0 text-[13px] font-semibold text-[#47464A] hover:text-[#141D23]"
      >
        <ArrowLeft size={16} /> Back to Disputes Board
      </button>

      <AdminPageHeader
        eyebrow={`DISPUTE • ${dispute.id}`}
        title={dispute.title}
        subtitle={`${dispute.category} • Booking ${dispute.bookingId}`}
        badge={<StatusPill status={dispute.status} />}
        actions={
          dispute.status === 'OPEN' && (
            <button
              type="button"
              disabled={submitting}
              onClick={handleMoveUnderReview}
              className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-[#DBE4ED] bg-white px-4 text-[13px] font-semibold text-[#141D23] hover:bg-[#ECF5FE]"
            >
              <Clock size={15} /> Mark Under Review
            </button>
          )
        }
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <AdminCard className="p-5 lg:col-span-6" glow>
          <h2 className="m-0 text-[16px] font-bold text-[#141D23]">Case Context</h2>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <AdminSkyPanel className="p-3.5">
              <p className="m-0 text-[11px] font-semibold text-[#47464A] uppercase">Driver</p>
              <p className="mt-1 mb-0 text-[14px] font-bold text-[#141D23]">{dispute.driverName}</p>
            </AdminSkyPanel>
            <AdminSkyPanel className="p-3.5">
              <p className="m-0 text-[11px] font-semibold text-[#47464A] uppercase">Host</p>
              <p className="mt-1 mb-0 text-[14px] font-bold text-[#141D23]">{dispute.hostName}</p>
            </AdminSkyPanel>
            <AdminSkyPanel className="p-3.5">
              <p className="m-0 text-[11px] font-semibold text-[#47464A] uppercase">Amount in Dispute</p>
              <p className="mt-1 mb-0 text-[16px] font-bold text-[#141D23] tabular-nums">
                {formatRupees(dispute.amountInDispute)}
              </p>
            </AdminSkyPanel>
            <AdminSkyPanel className="p-3.5">
              <p className="m-0 text-[11px] font-semibold text-[#47464A] uppercase">Opened</p>
              <p className="mt-1 mb-0 text-[13px] font-semibold text-[#141D23]">
                {formatDateTime(dispute.openedAt)}
              </p>
            </AdminSkyPanel>
          </div>

          <div className="mt-4 rounded-[12px] border border-[#E6EFF8] bg-[#F6FAFF] p-4">
            <p className="m-0 text-[11px] font-semibold text-[#47464A] uppercase">Description</p>
            <p className="mt-1 mb-0 text-[13px] leading-relaxed text-[#141D23]">
              {dispute.description || 'No additional narrative submitted.'}
            </p>
          </div>
        </AdminCard>

        <AdminCard className="p-5 lg:col-span-6">
          <h2 className="m-0 text-[16px] font-bold text-[#141D23]">Arbitration & Settlement</h2>

          {isResolved ? (
            <div className="mt-4 rounded-[14px] border border-[#006E2A]/25 bg-[#E8F8EE] p-4">
              <div className="flex items-center gap-2 text-[#006E2A]">
                <CheckCircle2 size={18} />
                <span className="text-[14px] font-bold">Case Resolved ({dispute.resolutionOutcome})</span>
              </div>
              <p className="mt-2 mb-0 text-[13px] text-[#141D23]">
                Driver Refund: <strong>{formatRupees(dispute.driverRefundAmount)}</strong> • Host Payout:{' '}
                <strong>{formatRupees(dispute.hostPayoutAmount)}</strong>
              </p>
              <p className="mt-2 mb-0 text-[12px] text-[#47464A]">{dispute.resolutionNotes}</p>
            </div>
          ) : (
            <form onSubmit={handleResolve} className="mt-4 flex flex-col gap-3.5">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {[
                  { key: 'FULL_DRIVER', label: 'Full Refund' },
                  { key: 'SPLIT_50_50', label: '50/50 Split' },
                  { key: 'UPHOLD_HOST', label: 'Uphold Host' },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => handleOutcomeChange(opt.key)}
                    className={`h-10 rounded-[10px] border text-[12px] font-semibold ${
                      outcome === opt.key
                        ? 'border-[#1B1B1D] bg-[#1B1B1D] text-white'
                        : 'border-[#DBE4ED] bg-white text-[#141D23]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="text-[12px] font-semibold text-[#141D23]">
                  Driver Wallet Credit (₹)
                  <input
                    type="number"
                    min={0}
                    value={driverRefundAmount}
                    onChange={(e) => setDriverRefundAmount(Number(e.target.value))}
                    className="mt-1 box-border h-10 w-full rounded-[10px] border border-[#DBE4ED] bg-[#F6FAFF] px-3 text-[13px]"
                  />
                </label>
                <label className="text-[12px] font-semibold text-[#141D23]">
                  Host Wallet Credit (₹)
                  <input
                    type="number"
                    min={0}
                    value={hostPayoutAmount}
                    onChange={(e) => setHostPayoutAmount(Number(e.target.value))}
                    className="mt-1 box-border h-10 w-full rounded-[10px] border border-[#DBE4ED] bg-[#F6FAFF] px-3 text-[13px]"
                  />
                </label>
              </div>

              <label className="text-[12px] font-semibold text-[#141D23]">
                Resolution Justification
                <textarea
                  rows={3}
                  required
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  placeholder="Provide clear arbitration reasoning (min 5 characters)…"
                  className="mt-1 box-border w-full rounded-[10px] border border-[#DBE4ED] bg-[#F6FAFF] p-3 text-[13px] outline-none"
                />
              </label>

              <button
                type="submit"
                disabled={submitting || resolutionNotes.trim().length < 5}
                className="h-11 rounded-[10px] border-0 bg-[#00C853] px-5 text-[13px] font-bold text-[#141D23] hover:bg-[#00b248] disabled:opacity-50"
              >
                {submitting ? 'Settling Dispute…' : 'Settle & Close Dispute'}
              </button>
            </form>
          )}
        </AdminCard>
      </div>
    </div>
  )
}
