'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { AlertOctagon, Clock, Plus, Search } from 'lucide-react'
import { apiGet, apiPost } from '@/lib/api'
import {
  AdminCard,
  AdminPageHeader,
  DEFAULT_PAGE_SIZE,
  EmptyState,
  ErrorState,
  LoadingState,
  ModalShell,
  Pagination,
  StatusPill,
  formatRupees,
  useDebouncedValue,
} from '@/components/admin/adminShared'

const STATUS_TABS = [
  { key: 'ALL', label: 'All Disputes' },
  { key: 'OPEN', label: 'Open / Triage' },
  { key: 'UNDER_REVIEW', label: 'Under Review' },
  { key: 'RESOLVED', label: 'Resolved' },
]

export default function AdminDisputesPage({ onShowToast }) {
  const router = useRouter()
  const [disputes, setDisputes] = useState([])
  const [pagination, setPagination] = useState(null)
  const [counts, setCounts] = useState({ ALL: 0, OPEN: 0, UNDER_REVIEW: 0, RESOLVED: 0 })
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [filterStatus, setFilterStatus] = useState('ALL')
  const [filterCategory, setFilterCategory] = useState('ALL')
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search, 280)
  const [page, setPage] = useState(1)

  const [showCreateModal, setShowCreateModal] = useState(false)
  const [bookingId, setBookingId] = useState('')
  const [category, setCategory] = useState('Charger unavailable')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    setPage(1)
  }, [filterStatus, filterCategory, debouncedSearch])

  const loadDisputes = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const qs = new URLSearchParams({
        category: filterCategory,
        status: filterStatus,
        page: String(page),
        limit: String(DEFAULT_PAGE_SIZE),
      })
      if (debouncedSearch.trim()) qs.set('search', debouncedSearch.trim())

      const dRes = await apiGet(`/admin/disputes?${qs.toString()}`)
      setDisputes(Array.isArray(dRes?.data) ? dRes.data : [])
      setPagination(dRes?.pagination || null)
      if (dRes?.meta?.counts) setCounts(dRes.meta.counts)
    } catch (err) {
      setError(err.message || 'Unable to load disputes board')
    } finally {
      setLoading(false)
    }
  }, [filterCategory, filterStatus, debouncedSearch, page])

  useEffect(() => {
    loadDisputes()
  }, [loadDisputes])

  const openCreateModal = async () => {
    setShowCreateModal(true)
    if (bookings.length === 0) {
      try {
        const bRes = await apiGet('/admin/bookings?status=ALL&page=1&limit=20')
        const bList = Array.isArray(bRes?.data) ? bRes.data : []
        setBookings(bList)
        if (bList.length > 0) setBookingId(bList[0].id)
      } catch {
        // leave empty if booking fetch fails
      }
    }
  }

  const handleCreateDispute = async () => {
    if (!bookingId || title.trim().length < 4) return
    setSubmitting(true)
    try {
      const res = await apiPost('/admin/disputes', {
        bookingId,
        category,
        title: title.trim(),
        description: description.trim(),
      })
      setShowCreateModal(false)
      setTitle('')
      setDescription('')
      setPage(1)
      await loadDisputes()
      if (onShowToast) {
        onShowToast({
          type: 'success',
          message: 'Dispute case created and linked to booking',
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
        eyebrow="ARBITRATION QUEUE"
        title="Dispute Resolution Board"
        subtitle="Arbitrate payment holds, charger outages, and host-driver grievances with a 48h SLA."
        badge={<StatusPill status="OPEN" label="48h SLA" />}
        actions={
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border-0 bg-[#0F0F11] px-5 text-[13px] font-semibold text-white shadow-[0_4px_12px_rgba(15,15,17,0.14)] transition-colors hover:bg-[#1B1B1D]"
          >
            <Plus size={15} /> Log Dispute Case
          </button>
        }
      />

      {/* Status Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {STATUS_TABS.map((t) => {
          const isCurrent = filterStatus === t.key
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setFilterStatus(t.key)}
              className={`inline-flex h-10 items-center gap-2 rounded-full border px-4 text-[13px] font-semibold transition-all ${
                isCurrent
                  ? 'border-[#0F0F11] bg-[#0F0F11] text-white shadow-[0_4px_12px_rgba(15,15,17,0.12)]'
                  : 'border-[#DBE4ED] bg-white text-[#47464A] hover:bg-[#ECF5FE] hover:text-[#141D23]'
              }`}
            >
              <span>{t.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] tabular-nums ${
                  isCurrent ? 'bg-white/20 text-white' : 'bg-[#ECF5FE] text-[#141D23]'
                }`}
              >
                {counts[t.key] ?? 0}
              </span>
            </button>
          )
        })}
      </div>

      {/* Search & Category */}
      <AdminCard className="p-3.5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search size={16} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#47464A]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by dispute ID, booking ID, driver, host, or summary…"
              className="box-border h-10 w-full rounded-[10px] border border-[#DBE4ED] bg-[#F6FAFF] pr-4 pl-10 text-[13px] text-[#141D23] outline-none focus:border-[#006E2A]"
            />
          </div>

          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="h-10 rounded-[10px] border border-[#DBE4ED] bg-white px-3 text-[13px] font-medium text-[#141D23]"
          >
            <option value="ALL">All Categories</option>
            <option value="Charger unavailable">Charger unavailable</option>
            <option value="Power cut / trip">Power cut / trip</option>
            <option value="Host no-show">Host no-show</option>
            <option value="Meter discrepancy">Meter discrepancy</option>
          </select>
        </div>
      </AdminCard>

      {loading && disputes.length === 0 ? (
        <LoadingState label="Loading live disputes board…" />
      ) : error && disputes.length === 0 ? (
        <ErrorState message={error} onRetry={loadDisputes} />
      ) : disputes.length === 0 ? (
        <AdminCard>
          <EmptyState
            icon={AlertOctagon}
            title="No matching disputes"
            subtitle="All matching bookings are dispute-free. Use 'Log Dispute Case' if a booking requires arbitration."
          />
        </AdminCard>
      ) : (
        <div className={`flex flex-col gap-4 transition-opacity ${loading ? 'opacity-60' : 'opacity-100'}`}>
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
            {disputes.map((d) => (
              <AdminCard
                key={d.id}
                onClick={() => router.push(`/admin/disputes/${d.id}`)}
                className="p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold text-[#006E2A]">{d.id}</span>
                  <div className="flex items-center gap-1.5">
                    {d.isOverdue && <StatusPill status="OPEN" label="OVERDUE" />}
                    <StatusPill status={d.status} />
                  </div>
                </div>
                <p className="mt-2 mb-0 text-[14px] font-bold text-[#141D23]">{d.title}</p>
                <p className="mt-1 mb-0 text-[12px] text-[#47464A]">
                  {d.category} • {d.driverName} vs {d.hostName}
                </p>
                <div className="mt-3 flex items-center justify-between border-t border-[#E6EFF8] pt-3 text-[12px]">
                  <span className="inline-flex items-center gap-1 text-[#47464A]">
                    <Clock size={12} /> {d.waitingHours}h open
                  </span>
                  <span className="font-bold text-[#141D23] tabular-nums">
                    {formatRupees(d.amountInDispute)}
                  </span>
                </div>
              </AdminCard>
            ))}
          </div>

          <Pagination
            pagination={pagination}
            onPageChange={setPage}
            loading={loading}
            itemLabel="disputes"
          />
        </div>
      )}

      <ModalShell
        open={showCreateModal}
        title="Log New Dispute Case"
        subtitle="Links directly to a booking in PostgreSQL."
        onClose={() => setShowCreateModal(false)}
        footer={
          <>
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              className="h-10 rounded-[10px] border border-[#DBE4ED] bg-white px-4 text-[13px] font-semibold text-[#141D23]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={submitting || !bookingId || title.trim().length < 4}
              onClick={handleCreateDispute}
              className="h-10 rounded-[10px] border-0 bg-[#1B1B1D] px-5 text-[13px] font-semibold text-white disabled:opacity-50"
            >
              {submitting ? 'Creating…' : 'Create Dispute'}
            </button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <label className="text-[12px] font-semibold text-[#141D23]">
            Select Booking
            <select
              value={bookingId}
              onChange={(e) => setBookingId(e.target.value)}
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
            Category
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1.5 box-border h-10 w-full rounded-[10px] border border-[#DBE4ED] bg-white px-3 text-[13px] text-[#141D23]"
            >
              <option value="Charger unavailable">Charger unavailable</option>
              <option value="Power cut / trip">Power cut / trip</option>
              <option value="Host no-show">Host no-show</option>
              <option value="Meter discrepancy">Meter discrepancy</option>
            </select>
          </label>
          <label className="text-[12px] font-semibold text-[#141D23]">
            Summary Title
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Charger offline upon driver arrival"
              className="mt-1.5 box-border h-10 w-full rounded-[10px] border border-[#DBE4ED] bg-[#F6FAFF] px-3 text-[13px] text-[#141D23]"
            />
          </label>
          <label className="text-[12px] font-semibold text-[#141D23]">
            Details
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1.5 box-border w-full rounded-[10px] border border-[#DBE4ED] bg-[#F6FAFF] p-3 text-[13px] text-[#141D23]"
            />
          </label>
        </div>
      </ModalShell>
    </div>
  )
}
