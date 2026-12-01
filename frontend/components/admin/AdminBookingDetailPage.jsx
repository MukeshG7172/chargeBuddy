'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { AlertOctagon, ArrowLeft, Ban } from 'lucide-react'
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
  formatRupees,
} from '@/components/admin/adminShared'

export default function AdminBookingDetailPage({ bookingId, onShowToast }) {
  const router = useRouter()
  const [booking, setBooking] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showCancelModal, setShowCancelModal] = useState(false)
  const [cancelReason, setCancelReason] = useState('Host access issue or hardware outage')
  const [refundChoice, setRefundChoice] = useState('FULL')
  const [submitting, setSubmitting] = useState(false)

  const loadDetail = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await apiGet(`/admin/bookings/${bookingId}`)
      setBooking(res?.data || res)
    } catch (err) {
      setError(err.message || 'Unable to load booking detail')
    } finally {
      setLoading(false)
    }
  }, [bookingId])

  useEffect(() => {
    loadDetail()
  }, [loadDetail])

  const handleForceCancel = async () => {
    setSubmitting(true)
    try {
      const res = await apiPost(`/admin/bookings/${bookingId}/cancel`, {
        reason: cancelReason,
        refundChoice,
      })
      const updated = res?.data || res
      setBooking(updated)
      setShowCancelModal(false)
      if (onShowToast) {
        onShowToast({
          type: 'success',
          message: `Booking cancelled${refundChoice === 'FULL' ? ' with full wallet refund' : ''}`,
          auditId: updated?.auditId,
        })
      }
    } catch (err) {
      if (onShowToast) onShowToast({ type: 'error', message: err.message })
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <LoadingState label="Loading reservation dossier…" />
  if (error || !booking) return <ErrorState message={error} onRetry={loadDetail} />

  const canCancel = booking.status !== 'CANCELLED' && booking.status !== 'COMPLETED'

  return (
    <div className="flex flex-col gap-5">
      <button
        type="button"
        onClick={() => router.push('/admin/bookings')}
        className="inline-flex w-fit items-center gap-1.5 border-0 bg-transparent p-0 text-[13px] font-semibold text-[#47464A] hover:text-[#141D23]"
      >
        <ArrowLeft size={16} /> Back to Bookings Ledger
      </button>

      {booking.isDisputed && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[#BA1A1A]/30 bg-[#FFDAD6]/50 p-4">
          <div className="flex items-center gap-2.5 text-[#BA1A1A]">
            <AlertOctagon size={20} />
            <span className="text-[13px] font-bold">
              Active dispute open for this reservation — review arbitration queue before settling.
            </span>
          </div>
          <button
            type="button"
            onClick={() => router.push('/admin/disputes')}
            className="h-9 rounded-[8px] border-0 bg-[#BA1A1A] px-3.5 text-[12px] font-semibold text-white"
          >
            Go to Disputes
          </button>
        </div>
      )}

      <AdminPageHeader
        eyebrow={`BOOKING • ${booking.id}`}
        title={booking.chargerName}
        subtitle={`${booking.driverName} (${booking.driverEmail}) → Host: ${booking.hostName}`}
        badge={<StatusPill status={booking.status} />}
        actions={
          canCancel && (
            <button
              type="button"
              onClick={() => setShowCancelModal(true)}
              className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-[#BA1A1A]/20 bg-[#FFDAD6]/50 px-4 text-[13px] font-semibold text-[#BA1A1A]"
            >
              <Ban size={15} /> Force Cancel & Refund
            </button>
          )
        }
      />

      <AdminCard className="p-5" glow>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <AdminSkyPanel className="p-3.5">
            <p className="m-0 text-[11px] font-semibold text-[#47464A] uppercase">Start Time</p>
            <p className="mt-1 mb-0 text-[14px] font-bold text-[#141D23]">
              {formatDateTime(booking.startTime)}
            </p>
          </AdminSkyPanel>
          <AdminSkyPanel className="p-3.5">
            <p className="m-0 text-[11px] font-semibold text-[#47464A] uppercase">End Time</p>
            <p className="mt-1 mb-0 text-[14px] font-bold text-[#141D23]">
              {formatDateTime(booking.endTime)}
            </p>
          </AdminSkyPanel>
          <AdminSkyPanel className="p-3.5">
            <p className="m-0 text-[11px] font-semibold text-[#47464A] uppercase">Energy Delivered</p>
            <p className="mt-1 mb-0 text-[16px] font-bold text-[#006E2A] tabular-nums">
              {Number(booking.energyDeliveredKwh || 0).toFixed(2)} kWh
            </p>
          </AdminSkyPanel>
          <AdminSkyPanel className="p-3.5">
            <p className="m-0 text-[11px] font-semibold text-[#47464A] uppercase">Total Amount</p>
            <p className="mt-1 mb-0 text-[16px] font-bold text-[#141D23] tabular-nums">
              {formatRupees(booking.amount)}
            </p>
          </AdminSkyPanel>
        </div>

        {booking.payment && (
          <div className="mt-4 rounded-[12px] border border-[#E6EFF8] bg-[#F6FAFF] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="m-0 text-[11px] font-semibold text-[#47464A] uppercase">Payment Record</p>
                <p className="mt-1 mb-0 text-[13px] font-semibold text-[#141D23]">
                  {booking.payment.method} • {formatRupees(booking.payment.amount)}
                  {booking.payment.razorpayPaymentId ? ` • Ref ${booking.payment.razorpayPaymentId}` : ''}
                </p>
              </div>
              <StatusPill status={booking.payment.status} />
            </div>
          </div>
        )}
      </AdminCard>

      <AdminCard className="p-5">
        <h2 className="m-0 text-[16px] font-bold text-[#141D23]">Reservation Audit Log</h2>
        <div className="mt-3 flex flex-col gap-2.5">
          {(booking.audits || []).length === 0 ? (
            <p className="m-0 text-[13px] text-[#47464A]">No administrative interventions recorded.</p>
          ) : (
            booking.audits.map((a) => (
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

      <ModalShell
        open={showCancelModal}
        title="Force Cancel Booking"
        subtitle="Cancels the active slot and optionally credits the driver's wallet."
        onClose={() => setShowCancelModal(false)}
        footer={
          <>
            <button
              type="button"
              onClick={() => setShowCancelModal(false)}
              className="h-10 rounded-[10px] border border-[#DBE4ED] bg-white px-4 text-[13px] font-semibold text-[#141D23]"
            >
              Keep Booking
            </button>
            <button
              type="button"
              disabled={submitting || cancelReason.trim().length < 5}
              onClick={handleForceCancel}
              className="h-10 rounded-[10px] border-0 bg-[#BA1A1A] px-5 text-[13px] font-bold text-white"
            >
              {submitting ? 'Cancelling…' : 'Confirm Force Cancel'}
            </button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <label className="text-[12px] font-semibold text-[#141D23]">
            Refund Policy
            <select
              value={refundChoice}
              onChange={(e) => setRefundChoice(e.target.value)}
              className="mt-1.5 box-border h-10 w-full rounded-[10px] border border-[#DBE4ED] bg-white px-3 text-[13px] text-[#141D23]"
            >
              <option value="FULL">Full Wallet Refund ({formatRupees(booking.amount)})</option>
              <option value="NONE">No Refund</option>
            </select>
          </label>
          <label className="text-[12px] font-semibold text-[#141D23]">
            Cancellation Justification
            <textarea
              rows={3}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              className="mt-1.5 box-border w-full rounded-[10px] border border-[#DBE4ED] bg-[#F6FAFF] p-3 text-[13px] text-[#141D23] outline-none"
            />
          </label>
        </div>
      </ModalShell>
    </div>
  )
}
