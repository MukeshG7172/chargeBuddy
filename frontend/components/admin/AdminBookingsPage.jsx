'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { CalendarCheck, ChevronRight, Search } from 'lucide-react'
import { apiGet } from '@/lib/api'
import {
  AdminCard,
  AdminPageHeader,
  DEFAULT_PAGE_SIZE,
  EmptyState,
  ErrorState,
  LoadingState,
  Pagination,
  StatusPill,
  formatDateTime,
  formatRupees,
  useDebouncedValue,
} from '@/components/admin/adminShared'

export default function AdminBookingsPage() {
  const router = useRouter()
  const [bookings, setBookings] = useState([])
  const [pagination, setPagination] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search, 280)
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [page, setPage] = useState(1)

  useEffect(() => {
    setPage(1)
  }, [statusFilter, debouncedSearch])

  const loadBookings = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const qs = new URLSearchParams({
        status: statusFilter,
        page: String(page),
        limit: String(DEFAULT_PAGE_SIZE),
      })
      if (debouncedSearch.trim()) qs.set('search', debouncedSearch.trim())
      const res = await apiGet(`/admin/bookings?${qs.toString()}`)
      setBookings(Array.isArray(res?.data) ? res.data : [])
      setPagination(res?.pagination || null)
    } catch (err) {
      setError(err.message || 'Unable to load bookings ledger')
    } finally {
      setLoading(false)
    }
  }, [statusFilter, debouncedSearch, page])

  useEffect(() => {
    loadBookings()
  }, [loadBookings])

  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader
        eyebrow="RESERVATION LEDGER"
        title="Bookings & Sessions"
        subtitle="Inspect driver reservations, check-in verification, energy delivery, and dispute flags."
      />

      <AdminCard className="p-3.5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search size={16} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#47464A]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by booking ID, driver, host, or station…"
              className="box-border h-10 w-full rounded-[10px] border border-[#DBE4ED] bg-[#F6FAFF] pr-4 pl-10 text-[13px] text-[#141D23] outline-none focus:border-[#006E2A]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 rounded-[10px] border border-[#DBE4ED] bg-white px-3 text-[13px] font-medium text-[#141D23]"
          >
            <option value="ALL">All Statuses</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
            <option value="DISPUTED">Disputed</option>
          </select>
        </div>
      </AdminCard>

      {loading && bookings.length === 0 ? (
        <LoadingState label="Loading bookings ledger…" />
      ) : error && bookings.length === 0 ? (
        <ErrorState message={error} onRetry={loadBookings} />
      ) : bookings.length === 0 ? (
        <AdminCard>
          <EmptyState icon={CalendarCheck} title="No bookings found" subtitle="No reservations match your active filters." />
        </AdminCard>
      ) : (
        <div className={`flex flex-col gap-4 transition-opacity ${loading ? 'opacity-60' : 'opacity-100'}`}>
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {bookings.map((b) => (
              <AdminCard
                key={b.id}
                onClick={() => router.push(`/admin/bookings/${b.id}`)}
                className="p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="m-0 truncate text-[15px] font-bold text-[#141D23]">{b.chargerName}</p>
                    <p className="mt-0.5 mb-0 truncate text-[12px] text-[#47464A]">
                      {b.driverName} → {b.hostName}
                    </p>
                  </div>
                  <StatusPill status={b.isDisputed ? 'OPEN' : b.status} label={b.isDisputed ? 'DISPUTED' : b.status} />
                </div>
                <div className="mt-3 flex items-center justify-between text-[12px]">
                  <span className="text-[#47464A]">{formatDateTime(b.startTime)}</span>
                  <span className="font-bold text-[#141D23] tabular-nums">{formatRupees(b.amount)}</span>
                </div>
              </AdminCard>
            ))}
          </div>

          <AdminCard className="hidden overflow-hidden md:block">
            <div className="admin-scroll overflow-x-auto">
              <table className="w-full border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[#E6EFF8] bg-[#ECF5FE]/70 text-[11px] font-semibold tracking-[0.04em] text-[#47464A] uppercase">
                    <th className="px-4 py-3.5">Booking Ref</th>
                    <th className="px-4 py-3.5">Driver</th>
                    <th className="px-4 py-3.5">Station & Host</th>
                    <th className="px-4 py-3.5">Scheduled Slot</th>
                    <th className="px-4 py-3.5">Energy</th>
                    <th className="px-4 py-3.5 text-right">Amount</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Inspect</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6EFF8]">
                  {bookings.map((b) => (
                    <tr
                      key={b.id}
                      onClick={() => router.push(`/admin/bookings/${b.id}`)}
                      className="cursor-pointer transition-colors hover:bg-[#F6FAFF]"
                    >
                      <td className="px-4 py-3.5 font-mono text-[12px] font-bold text-[#141D23]">
                        {b.id.slice(0, 8)}…
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="m-0 font-semibold text-[#141D23]">{b.driverName}</p>
                        <p className="mt-0.5 mb-0 text-[11px] text-[#47464A]">{b.driverEmail}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="m-0 font-semibold text-[#141D23]">{b.chargerName}</p>
                        <p className="mt-0.5 mb-0 text-[11px] text-[#47464A]">Host: {b.hostName}</p>
                      </td>
                      <td className="px-4 py-3.5 text-[#47464A]">{formatDateTime(b.startTime)}</td>
                      <td className="px-4 py-3.5 font-semibold text-[#006E2A] tabular-nums">
                        {Number(b.energyDeliveredKwh || 0).toFixed(1)} kWh
                      </td>
                      <td className="px-4 py-3.5 text-right font-bold text-[#141D23] tabular-nums">
                        {formatRupees(b.amount)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusPill status={b.isDisputed ? 'OPEN' : b.status} label={b.isDisputed ? 'DISPUTED' : b.status} />
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <ChevronRight size={16} className="inline text-[#47464A]" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </AdminCard>

          <Pagination
            pagination={pagination}
            onPageChange={setPage}
            loading={loading}
            itemLabel="bookings"
          />
        </div>
      )}
    </div>
  )
}
