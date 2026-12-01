'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { CreditCard, Plus, RotateCcw } from 'lucide-react'
import { apiGet, apiPost } from '@/lib/api'
import {
  AdminCard,
  AdminPageHeader,
  AdminSkyPanel,
  DEFAULT_PAGE_SIZE,
  EmptyState,
  ErrorState,
  LoadingState,
  ModalShell,
  Pagination,
  StatusPill,
  formatDateTime,
  formatRupees,
} from '@/components/admin/adminShared'

export default function AdminPaymentsPage({ onShowToast }) {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState('transactions') // 'transactions' | 'payouts' | 'refunds'
  const [page, setPage] = useState(1)

  const [rows, setRows] = useState([])
  const [pagination, setPagination] = useState(null)
  const [summary, setSummary] = useState({})
  const [tabCounts, setTabCounts] = useState({ transactions: 0, payouts: 0, refunds: 0 })
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [showRefundModal, setShowRefundModal] = useState(false)
  const [refundBookingId, setRefundBookingId] = useState('')
  const [refundAmount, setRefundAmount] = useState('100')
  const [refundReason, setRefundReason] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleTabChange = (nextTab) => {
    setActiveTab(nextTab)
    setPage(1)
  }

  const loadPayments = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await apiGet(`/admin/payments?tab=${activeTab}&page=${page}&limit=${DEFAULT_PAGE_SIZE}`)
      setRows(Array.isArray(res?.data) ? res.data : [])
      setPagination(res?.pagination || null)
      if (res?.meta?.summary) setSummary(res.meta.summary)
      if (res?.meta?.tabCounts) setTabCounts(res.meta.tabCounts)
    } catch (err) {
      setError(err.message || 'Unable to load payments and settlements')
    } finally {
      setLoading(false)
    }
  }, [activeTab, page])

  useEffect(() => {
    loadPayments()
  }, [loadPayments])

  const openRefundModal = async () => {
    setShowRefundModal(true)
    if (bookings.length === 0) {
      try {
        const bRes = await apiGet('/admin/bookings?status=ALL&page=1&limit=20')
        const bList = Array.isArray(bRes?.data) ? bRes.data : []
        setBookings(bList)
        if (bList.length > 0) setRefundBookingId(bList[0].id)
      } catch {
        // ignore
      }
    }
  }

  const handleIssueRefund = async () => {
    if (!refundBookingId || Number(refundAmount) <= 0 || refundReason.trim().length < 5) return
    setSubmitting(true)
    try {
      const res = await apiPost('/admin/payments/refund', {
        bookingId: refundBookingId,
        amount: Number(refundAmount),
        reason: refundReason.trim(),
      })
      setShowRefundModal(false)
      setRefundReason('')
      setPage(1)
      await loadPayments()
      if (onShowToast) {
        onShowToast({
          type: 'success',
          message: `Refund of ${formatRupees(refundAmount)} credited to driver wallet`,
          auditId: res?.data?.auditId,
        })
      }
    } catch (err) {
      if (onShowToast) onShowToast({ type: 'error', message: err.message })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader
        eyebrow="FINANCIAL SETTLEMENT"
        title="Payments & Settlements"
        subtitle="Reconcile gateway transactions, review host earnings, and issue wallet refunds."
        actions={
          <button
            type="button"
            onClick={openRefundModal}
            className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border-0 bg-[#1B1B1D] px-4 text-[13px] font-semibold text-white"
          >
            <Plus size={15} /> Issue Wallet Refund
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <AdminSkyPanel className="p-4">
          <p className="m-0 text-[11px] font-semibold text-[#47464A] uppercase">Captured Volume</p>
          <p className="mt-1.5 mb-0 text-[24px] font-bold text-[#006E2A] tabular-nums">
            {formatRupees(summary.totalCaptured)}
          </p>
        </AdminSkyPanel>
        <AdminSkyPanel className="p-4">
          <p className="m-0 text-[11px] font-semibold text-[#47464A] uppercase">Total Records</p>
          <p className="mt-1.5 mb-0 text-[24px] font-bold text-[#141D23] tabular-nums">
            {summary.totalTransactions ?? 0}
          </p>
        </AdminSkyPanel>
        <AdminSkyPanel className="p-4">
          <p className="m-0 text-[11px] font-semibold text-[#47464A] uppercase">Failed Gateway Attempts</p>
          <p className="mt-1.5 mb-0 text-[24px] font-bold text-[#BA1A1A] tabular-nums">
            {summary.failedCount ?? 0}
          </p>
        </AdminSkyPanel>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'transactions', label: `Gateway Transactions (${tabCounts.transactions ?? 0})` },
          { key: 'payouts', label: `Host Settlements (${tabCounts.payouts ?? 0})` },
          { key: 'refunds', label: `Refund Audit (${tabCounts.refunds ?? 0})` },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => handleTabChange(t.key)}
            className={`h-10 rounded-full border px-4 text-[13px] font-semibold ${
              activeTab === t.key
                ? 'border-[#1B1B1D] bg-[#1B1B1D] text-white'
                : 'border-[#DBE4ED] bg-white text-[#47464A] hover:bg-[#ECF5FE]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading && rows.length === 0 ? (
        <LoadingState label="Loading payment transactions and settlements…" />
      ) : error && rows.length === 0 ? (
        <ErrorState message={error} onRetry={loadPayments} />
      ) : (
        <div className={`flex flex-col gap-4 transition-opacity ${loading ? 'opacity-60' : 'opacity-100'}`}>
          {activeTab === 'transactions' && (
            <AdminCard className="overflow-hidden">
              {rows.length === 0 ? (
                <EmptyState icon={CreditCard} title="No payment records yet" subtitle="Completed charging sessions will create live Razorpay/UPI records here." />
              ) : (
                <div className="admin-scroll overflow-x-auto">
                  <table className="w-full border-collapse text-left text-[13px]">
                    <thead>
                      <tr className="border-b border-[#E6EFF8] bg-[#ECF5FE]/70 text-[11px] font-semibold text-[#47464A] uppercase">
                        <th className="px-4 py-3.5">Payment Ref</th>
                        <th className="px-4 py-3.5">Driver</th>
                        <th className="px-4 py-3.5">Station</th>
                        <th className="px-4 py-3.5">Method</th>
                        <th className="px-4 py-3.5 text-right">Amount</th>
                        <th className="px-4 py-3.5">Status</th>
                        <th className="px-4 py-3.5">Timestamp</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6EFF8]">
                      {rows.map((p) => (
                        <tr
                          key={p.id}
                          onClick={() => p.bookingId && router.push(`/admin/bookings/${p.bookingId}`)}
                          className="cursor-pointer hover:bg-[#F6FAFF]"
                        >
                          <td className="px-4 py-3.5 font-mono text-[12px] font-semibold text-[#141D23]">
                            {p.razorpayPaymentId || String(p.id).slice(0, 8)}
                          </td>
                          <td className="px-4 py-3.5 font-medium text-[#141D23]">{p.driverName}</td>
                          <td className="px-4 py-3.5 text-[#47464A]">{p.chargerTitle}</td>
                          <td className="px-4 py-3.5 text-[#47464A]">{p.method}</td>
                          <td className="px-4 py-3.5 text-right font-bold text-[#141D23] tabular-nums">
                            {formatRupees(p.amount)}
                          </td>
                          <td className="px-4 py-3.5">
                            <StatusPill status={p.status} />
                          </td>
                          <td className="px-4 py-3.5 text-[#47464A]">{formatDateTime(p.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </AdminCard>
          )}

          {activeTab === 'payouts' && (
            <AdminCard className="overflow-hidden">
              {rows.length === 0 ? (
                <EmptyState icon={CreditCard} title="No host settlements yet" subtitle="Host net payouts appear once captured payments exist." />
              ) : (
                <div className="admin-scroll overflow-x-auto">
                  <table className="w-full border-collapse text-left text-[13px]">
                    <thead>
                      <tr className="border-b border-[#E6EFF8] bg-[#ECF5FE]/70 text-[11px] font-semibold text-[#47464A] uppercase">
                        <th className="px-4 py-3.5">Host</th>
                        <th className="px-4 py-3.5">Paid Sessions</th>
                        <th className="px-4 py-3.5 text-right">Gross Volume</th>
                        <th className="px-4 py-3.5 text-right">Net Payout</th>
                        <th className="px-4 py-3.5 text-right">Wallet Balance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6EFF8]">
                      {rows.map((h) => (
                        <tr
                          key={h.hostId}
                          onClick={() => router.push(`/admin/users/${h.hostId}`)}
                          className="cursor-pointer hover:bg-[#F6FAFF]"
                        >
                          <td className="px-4 py-3.5">
                            <p className="m-0 font-semibold text-[#141D23]">{h.hostName}</p>
                            <p className="mt-0.5 mb-0 text-[11px] text-[#47464A]">{h.hostEmail}</p>
                          </td>
                          <td className="px-4 py-3.5 tabular-nums">{h.sessionsCount}</td>
                          <td className="px-4 py-3.5 text-right tabular-nums">{formatRupees(h.grossAmount)}</td>
                          <td className="px-4 py-3.5 text-right font-bold text-[#006E2A] tabular-nums">
                            {formatRupees(h.netPayout)}
                          </td>
                          <td className="px-4 py-3.5 text-right font-semibold tabular-nums">
                            {formatRupees(h.walletBalance)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </AdminCard>
          )}

          {activeTab === 'refunds' && (
            <AdminCard className="p-5">
              {rows.length === 0 ? (
                <EmptyState icon={RotateCcw} title="No manual refunds issued" subtitle="Administrative wallet refunds will be tracked here." />
              ) : (
                <div className="flex flex-col divide-y divide-[#E6EFF8]">
                  {rows.map((r) => (
                    <div key={r.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="m-0 text-[13px] font-bold text-[#141D23]">{r.targetEntity}</p>
                        <p className="mt-0.5 mb-0 text-[12px] text-[#47464A]">{r.reason}</p>
                      </div>
                      <span className="text-[11px] text-[#47464A]">{formatDateTime(r.timestamp)}</span>
                    </div>
                  ))}
                </div>
              )}
            </AdminCard>
          )}

          <Pagination
            pagination={pagination}
            onPageChange={setPage}
            loading={loading}
            itemLabel={activeTab}
          />
        </div>
      )}

      <ModalShell
        open={showRefundModal}
        title="Issue Direct Wallet Refund"
        subtitle="Credits the driver's wallet balance in PostgreSQL and logs an immutable audit event."
        onClose={() => setShowRefundModal(false)}
        footer={
          <>
            <button
              type="button"
              onClick={() => setShowRefundModal(false)}
              className="h-10 rounded-[10px] border border-[#DBE4ED] bg-white px-4 text-[13px] font-semibold text-[#141D23]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={submitting || !refundBookingId || refundReason.trim().length < 5}
              onClick={handleIssueRefund}
              className="h-10 rounded-[10px] border-0 bg-[#00C853] px-5 text-[13px] font-bold text-[#141D23] disabled:opacity-50"
            >
              {submitting ? 'Processing…' : 'Confirm Refund'}
            </button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <label className="text-[12px] font-semibold text-[#141D23]">
            Target Booking
            <select
              value={refundBookingId}
              onChange={(e) => setRefundBookingId(e.target.value)}
              className="mt-1.5 box-border h-10 w-full rounded-[10px] border border-[#DBE4ED] bg-white px-3 text-[13px] text-[#141D23]"
            >
              {bookings.length === 0 ? (
                <option value="">No bookings available</option>
              ) : (
                bookings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.chargerName} — {b.driverName} ({formatRupees(b.amount)})
                  </option>
                ))
              )}
            </select>
          </label>
          <label className="text-[12px] font-semibold text-[#141D23]">
            Refund Amount (₹)
            <input
              type="number"
              min={1}
              value={refundAmount}
              onChange={(e) => setRefundAmount(e.target.value)}
              className="mt-1.5 box-border h-10 w-full rounded-[10px] border border-[#DBE4ED] bg-[#F6FAFF] px-3 text-[13px]"
            />
          </label>
          <label className="text-[12px] font-semibold text-[#141D23]">
            Refund Justification
            <textarea
              rows={3}
              value={refundReason}
              onChange={(e) => setRefundReason(e.target.value)}
              placeholder="Explain why this refund is being credited (min 5 chars)…"
              className="mt-1.5 box-border w-full rounded-[10px] border border-[#DBE4ED] bg-[#F6FAFF] p-3 text-[13px]"
            />
          </label>
        </div>
      </ModalShell>
    </div>
  )
}
