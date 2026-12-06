'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  ArrowLeft,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  KeyRound,
  Loader2,
  MapPin,
  PlugZap,
  RefreshCw,
  Search,
  SlidersHorizontal,
  X,
  Zap,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { getDriverBookings } from '@/lib/api'
import DriverHeader from '@/components/driver/DriverHeader'
import DriverFooter from '@/components/driver/DriverFooter'
import { formatRupees, StatusPill } from '@/components/ticket/PassPanels'
import { isBookingTimeOver, passStage } from '@/components/ticket/useTicketBooking'
import '@/app/driver-tailwind.css'

const OPEN_STATUSES = new Set(['PENDING', 'CONFIRMED', 'RESCHEDULED', 'IN_PROGRESS'])
const PAGE_SIZES = [5, 10, 20]

const TABS = [
  { id: 'active', label: 'Active' },
  { id: 'ended', label: 'Ended' },
  { id: 'cancelled', label: 'Cancelled' },
  { id: 'all', label: 'All' },
]

const DATE_FILTERS = [
  { value: 'all', label: 'All Dates' },
  { value: 'today', label: 'Today' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'week', label: 'Last 7 Days' },
  { value: 'month', label: 'Last 30 Days' },
]

const SORT_OPTIONS = [
  { value: 'default', label: 'Sort: Recommended' },
  { value: 'newest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'cost_desc', label: 'Cost: High to Low' },
  { value: 'cost_asc', label: 'Cost: Low to High' },
]

function formatSlot(booking) {
  const start = new Date(booking.startTime)
  const end = new Date(booking.endTime)
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return '—'
  const time = (d) => d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }).toUpperCase()
  const day = start.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
  return `${day}, ${time(start)} – ${time(end)}`
}

function formatRemaining(endTime, nowMs) {
  const diffMs = new Date(endTime).getTime() - nowMs
  if (Number.isNaN(diffMs) || diffMs <= 0) return ''
  const totalSec = Math.ceil(diffMs / 1000)
  if (totalSec < 60) return `${totalSec}s left`
  const mins = Math.ceil(diffMs / 60000)
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return h ? `${h}h ${m}m left` : `${m}m left`
}

function formatConnector(value) {
  return String(value || '').replaceAll('_', ' ')
}

function isEndedBooking(booking, nowMs) {
  if (booking.status === 'COMPLETED') return true
  if (OPEN_STATUSES.has(booking.status) && isBookingTimeOver(booking, nowMs)) return true
  return false
}

function matchesTab(booking, tab, nowMs) {
  if (tab === 'active') return OPEN_STATUSES.has(booking.status) && !isBookingTimeOver(booking, nowMs)
  if (tab === 'ended') return isEndedBooking(booking, nowMs)
  if (tab === 'cancelled') return booking.status === 'CANCELLED'
  return true
}

function matchesDateFilter(booking, dateFilter, nowMs) {
  if (dateFilter === 'all') return true
  const startMs = new Date(booking.startTime).getTime()
  if (Number.isNaN(startMs)) return false

  if (dateFilter === 'upcoming') {
    return startMs > nowMs
  }
  if (dateFilter === 'today') {
    const start = new Date(startMs)
    const today = new Date(nowMs)
    return (
      start.getFullYear() === today.getFullYear() &&
      start.getMonth() === today.getMonth() &&
      start.getDate() === today.getDate()
    )
  }
  const days = dateFilter === 'week' ? 7 : 30
  const cutoff = nowMs - days * 86400000
  return startMs >= cutoff && startMs <= nowMs + 86400000
}

function matchesSearch(booking, query) {
  if (!query) return true
  const haystack = [
    booking.id,
    booking.chargerTitle,
    booking.chargerAddress,
    booking.hostName,
    booking.vehicleMakeModel,
    booking.vehicleRegNumber,
    booking.connectorType,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
  return haystack.includes(query)
}

function sortBookings(list, tab, sortBy) {
  const items = [...list]
  const startMs = (b) => new Date(b.startTime).getTime() || 0
  const costOf = (b) => Number(b.finalCost ?? b.estimatedCost ?? 0)

  if (sortBy === 'newest') {
    return items.sort((a, b) => startMs(b) - startMs(a))
  }
  if (sortBy === 'oldest') {
    return items.sort((a, b) => startMs(a) - startMs(b))
  }
  if (sortBy === 'cost_desc') {
    return items.sort((a, b) => costOf(b) - costOf(a))
  }
  if (sortBy === 'cost_asc') {
    return items.sort((a, b) => costOf(a) - costOf(b))
  }

  if (tab === 'active') {
    return items.sort((a, b) => {
      if (a.status === 'IN_PROGRESS' && b.status !== 'IN_PROGRESS') return -1
      if (b.status === 'IN_PROGRESS' && a.status !== 'IN_PROGRESS') return 1
      return startMs(a) - startMs(b)
    })
  }
  return items.sort((a, b) => startMs(b) - startMs(a))
}

function buildPageNumbers(current, total) {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1)
  }
  const pages = [1]
  const start = Math.max(2, current - 1)
  const end = Math.min(total - 1, current + 1)
  if (start > 2) pages.push('ellipsis-left')
  for (let p = start; p <= end; p += 1) pages.push(p)
  if (end < total - 1) pages.push('ellipsis-right')
  pages.push(total)
  return pages
}

function BookingListCard({ booking, nowMs, onOpen }) {
  const stage = passStage(booking, nowMs)
  const isInProgress = stage === 'IN_PROGRESS'
  const isAwaiting = stage === 'AWAITING_CHECKIN'
  const isEnded = stage === 'COMPLETED' || stage === 'ENDED'
  const remaining = isInProgress ? formatRemaining(booking.endTime, nowMs) : ''
  const connector = [
    booking.connectorType && formatConnector(booking.connectorType),
    booking.powerOutputKw != null ? `${booking.powerOutputKw} kW` : null,
  ]
    .filter(Boolean)
    .join(' · ')
  const vehicle = [booking.vehicleMakeModel, booking.vehicleRegNumber && `(${booking.vehicleRegNumber})`]
    .filter(Boolean)
    .join(' ')
  const amount = booking.finalCost ?? booking.estimatedCost
  const amountLabel = booking.finalCost != null ? 'Final Cost' : 'Est. Cost'

  return (
    <article
      onClick={() => onOpen(booking.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onOpen(booking.id)
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={`Open handover pass for ${booking.chargerTitle || 'charger'}`}
      className="group flex cursor-pointer flex-col gap-4 rounded-[16px] bg-white p-5 text-left shadow-[0_8px_10px_-6px_rgba(0,0,0,0.08),0_20px_25px_-5px_rgba(0,0,0,0.08)] transition-transform hover:-translate-y-0.5 focus:outline-2 focus:outline-[#006E2A]"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <div
            className={`flex size-11 shrink-0 items-center justify-center rounded-[12px] ${
              isInProgress ? 'bg-[#E8F5E9] text-[#006E2A]' : 'bg-[#ECF5FE] text-[#141D23]'
            }`}
          >
            {isInProgress ? <Zap size={20} aria-hidden="true" /> : <PlugZap size={20} aria-hidden="true" />}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-[17px] font-semibold text-[#141D23]">
              {booking.chargerTitle || 'EV Charger'}
            </h2>
            {booking.chargerAddress && (
              <p className="mt-0.5 flex items-center gap-1.5 truncate text-[13px] text-[#47464A]">
                <MapPin size={13} className="shrink-0" aria-hidden="true" />
                <span className="truncate">{booking.chargerAddress}</span>
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {remaining && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F5E9] px-3 py-1 text-[12px] font-semibold text-[#006E2A]">
              <Clock size={12} aria-hidden="true" />
              {remaining}
            </span>
          )}
          <StatusPill stage={stage} />
        </div>
      </div>

      <div className="grid gap-3 rounded-[12px] bg-[#F6FAFF] p-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold tracking-[0.03em] text-[#47464A] uppercase">Slot Window</p>
          <p className="mt-0.5 flex items-center gap-1.5 text-[13px] font-semibold text-[#141D23]">
            <Calendar size={13} className="shrink-0 text-[#47464A]" aria-hidden="true" />
            <span className="truncate">{formatSlot(booking)}</span>
          </p>
        </div>

        <div className="min-w-0">
          <p className="text-[11px] font-semibold tracking-[0.03em] text-[#47464A] uppercase">Charger</p>
          <p className="mt-0.5 truncate text-[13px] font-semibold text-[#141D23]">{connector || 'Standard EV'}</p>
        </div>

        <div className="min-w-0">
          <p className="text-[11px] font-semibold tracking-[0.03em] text-[#47464A] uppercase">Vehicle</p>
          <p className="mt-0.5 truncate text-[13px] font-semibold text-[#141D23]">{vehicle || 'Default EV'}</p>
        </div>

        <div className="min-w-0">
          <p className="text-[11px] font-semibold tracking-[0.03em] text-[#47464A] uppercase">{amountLabel}</p>
          <p className="mt-0.5 text-[14px] font-bold text-[#141D23]">{formatRupees(amount)}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-[13px] text-[#47464A]">
          {isAwaiting && booking.checkinOtp && (
            <span className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#E6EFF8] px-2.5 py-1 font-mono text-[12px] font-bold text-[#141D23]">
              <KeyRound size={12} aria-hidden="true" />
              PIN: {booking.checkinOtp}
            </span>
          )}
          {booking.hostName && <span>Host: {booking.hostName}</span>}
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#0F0F11] px-3.5 py-2 text-[13px] font-semibold text-white group-hover:bg-[#1B1B1D]">
          {isInProgress ? 'Open Active Pass' : isEnded ? 'View Ended Pass' : 'View Handover Pass'}
          <ChevronRight size={15} aria-hidden="true" />
        </span>
      </div>
    </article>
  )
}

export default function DriverBookingsView() {
  const router = useRouter()
  const params = useSearchParams()
  const { user, logout } = useAuth()

  const requestedId = params.get('id') || params.get('bookingId') || ''
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tab, setTab] = useState('active')
  const [searchQuery, setSearchQuery] = useState('')
  const [connectorFilter, setConnectorFilter] = useState('all')
  const [dateFilter, setDateFilter] = useState('all')
  const [sortBy, setSortBy] = useState('default')
  const [pageSize, setPageSize] = useState(5)
  const [page, setPage] = useState(1)
  const [nowMs, setNowMs] = useState(() => Date.now())

  const loadBookings = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true)
    setError('')
    try {
      const list = await getDriverBookings()
      setBookings(Array.isArray(list) ? list : [])
      setNowMs(Date.now())
    } catch (err) {
      setError(err.message || 'Could not load your bookings.')
    } finally {
      if (!silent) setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (requestedId) {
      router.replace(`/booking?id=${encodeURIComponent(requestedId)}`)
      return undefined
    }
    loadBookings()
    const poll = setInterval(() => {
      if (!document.hidden) loadBookings({ silent: true })
    }, 10000)
    return () => clearInterval(poll)
  }, [requestedId, router, loadBookings])

  const hasOpenBookings = useMemo(
    () => bookings.some((b) => OPEN_STATUSES.has(b.status) && !isBookingTimeOver(b, nowMs)),
    [bookings, nowMs],
  )

  useEffect(() => {
    if (requestedId || !hasOpenBookings) return undefined
    const timer = setInterval(() => {
      const now = Date.now()
      setNowMs(now)
      const justExpired = bookings.some(
        (b) => b.status === 'IN_PROGRESS' && isBookingTimeOver(b, now),
      )
      if (justExpired) {
        loadBookings({ silent: true })
      }
    }, 1000)
    return () => clearInterval(timer)
  }, [requestedId, hasOpenBookings, bookings, loadBookings])

  // Reset to page 1 whenever filters, search, tab, or page size changes.
  useEffect(() => {
    setPage(1)
  }, [tab, searchQuery, connectorFilter, dateFilter, sortBy, pageSize])

  const connectorOptions = useMemo(() => {
    const types = new Set()
    bookings.forEach((b) => {
      if (b.connectorType) types.add(b.connectorType)
    })
    return Array.from(types).sort()
  }, [bookings])

  const counts = useMemo(
    () => ({
      active: bookings.filter((b) => matchesTab(b, 'active', nowMs)).length,
      ended: bookings.filter((b) => matchesTab(b, 'ended', nowMs)).length,
      cancelled: bookings.filter((b) => matchesTab(b, 'cancelled', nowMs)).length,
      all: bookings.length,
    }),
    [bookings, nowMs],
  )

  const filteredBookings = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase()
    const filtered = bookings.filter((b) => {
      if (!matchesTab(b, tab, nowMs)) return false
      if (connectorFilter !== 'all' && b.connectorType !== connectorFilter) return false
      if (!matchesDateFilter(b, dateFilter, nowMs)) return false
      if (!matchesSearch(b, normalizedQuery)) return false
      return true
    })
    return sortBookings(filtered, tab, sortBy)
  }, [bookings, tab, nowMs, connectorFilter, dateFilter, searchQuery, sortBy])

  const totalPages = Math.max(1, Math.ceil(filteredBookings.length / pageSize))
  const currentPage = Math.min(page, totalPages)
  const startIndex = filteredBookings.length === 0 ? 0 : (currentPage - 1) * pageSize
  const paginatedBookings = useMemo(
    () => filteredBookings.slice(startIndex, startIndex + pageSize),
    [filteredBookings, startIndex, pageSize],
  )
  const pageNumbers = useMemo(() => buildPageNumbers(currentPage, totalPages), [currentPage, totalPages])

  const hasActiveFilters =
    searchQuery.trim() !== '' || connectorFilter !== 'all' || dateFilter !== 'all' || sortBy !== 'default'

  const resetFilters = () => {
    setSearchQuery('')
    setConnectorFilter('all')
    setDateFilter('all')
    setSortBy('default')
    setPage(1)
  }

  if (requestedId) {
    return null
  }

  const openPass = (bookingId) => {
    router.push(`/booking?id=${encodeURIComponent(bookingId)}`)
  }

  const selectClass =
    'h-10 rounded-[10px] border border-solid border-[#DBE4ED] bg-white px-3 text-[13px] font-medium text-[#141D23] focus:border-[#006E2A] focus:outline-none'

  return (
    <div className="driver-ui flex min-h-screen w-full flex-col bg-[#F6FAFF] text-[#141D23]">
      <DriverHeader user={user} onLogout={logout} active="/driver/bookings" />

      <main className="mx-auto box-border w-full max-w-[1008px] flex-1 px-4 py-6 md:pt-[38px] md:pb-[64px]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              aria-label="Back to Live Map"
              onClick={() => router.push('/driver')}
              className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#E6EFF8]"
            >
              <ArrowLeft size={18} aria-hidden="true" />
            </button>
            <div>
              <p className="text-[12px] font-semibold tracking-[0.04em] text-[#47464A] uppercase">Driver Bookings</p>
              <h1 className="text-[24px] leading-tight font-semibold md:text-[28px]">My Bookings</h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => loadBookings()}
              className="flex items-center gap-2 rounded-[8px] bg-[#E6EFF8] px-3 py-2 text-[13px] font-semibold text-[#141D23]"
            >
              <RefreshCw size={14} aria-hidden="true" />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => router.push('/driver')}
              className="rounded-[8px] bg-[#0F0F11] px-4 py-2 text-[13px] font-semibold text-white"
            >
              Find Chargers
            </button>
          </div>
        </div>

        {/* Status Tabs */}
        <div role="tablist" aria-label="Booking status" className="mt-6 flex flex-wrap gap-2">
          {TABS.map((item) => {
            const selected = tab === item.id
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setTab(item.id)}
                className={`rounded-full px-4 py-2 text-[13px] font-semibold transition-colors ${
                  selected
                    ? 'bg-[#1B1B1D] text-white'
                    : 'bg-[#ECF5FE] text-[#47464A] hover:text-[#141D23]'
                }`}
              >
                {item.label} ({counts[item.id]})
              </button>
            )
          })}
        </div>

        {/* Search & Filter Toolbar */}
        <section
          aria-label="Filter and sort bookings"
          className="mt-4 flex flex-col gap-3 rounded-[16px] bg-white p-4 shadow-[0_4px_12px_rgba(0,0,0,0.04)]"
        >
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-[220px] flex-1">
              <Search
                size={15}
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#47464A]"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search charger, address, vehicle, host, or booking ID…"
                aria-label="Search bookings"
                className="box-border h-10 w-full rounded-[10px] border border-solid border-[#DBE4ED] bg-[#F6FAFF] pr-9 pl-9 text-[13px] text-[#141D23] placeholder:text-[#6B7280] focus:border-[#006E2A] focus:bg-white focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery('')}
                  className="absolute top-1/2 right-2.5 flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-[#47464A] hover:bg-[#E6EFF8]"
                >
                  <X size={13} aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="hidden items-center gap-1 text-[12px] font-semibold text-[#47464A] sm:inline-flex">
                <SlidersHorizontal size={13} aria-hidden="true" />
                Filters:
              </span>

              <select
                aria-label="Filter by connector type"
                value={connectorFilter}
                onChange={(e) => setConnectorFilter(e.target.value)}
                className={selectClass}
              >
                <option value="all">All Connectors</option>
                {connectorOptions.map((type) => (
                  <option key={type} value={type}>
                    {formatConnector(type)}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by date range"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className={selectClass}
              >
                {DATE_FILTERS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Sort bookings"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className={selectClass}
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="h-10 rounded-[10px] bg-[#E6EFF8] px-3 text-[13px] font-semibold text-[#141D23] hover:bg-[#DBE4ED]"
                >
                  Clear Filters
                </button>
              )}
            </div>
          </div>
        </section>

        {loading ? (
          <div
            role="status"
            className="mt-8 flex flex-col items-center gap-3 rounded-[16px] bg-[#ECF5FE] px-5 py-12 text-center"
          >
            <Loader2 size={28} className="cb-spin text-[#006E2A]" aria-hidden="true" />
            <p className="text-[14px] font-semibold text-[#141D23]">Loading your booked chargers…</p>
          </div>
        ) : error ? (
          <div
            role="alert"
            className="mt-8 flex flex-col items-center gap-3 rounded-[16px] bg-[#ECF5FE] px-5 py-12 text-center"
          >
            <h2 className="text-[18px] font-semibold">Could not load bookings</h2>
            <p className="text-[13px] text-[#47464A]">{error}</p>
            <button
              type="button"
              onClick={() => loadBookings()}
              className="rounded-[8px] bg-[#0F0F11] px-4 py-2.5 text-[13px] font-semibold text-white"
            >
              Try again
            </button>
          </div>
        ) : filteredBookings.length === 0 ? (
          <div className="mt-8 flex flex-col items-center gap-3 rounded-[16px] bg-[#ECF5FE] px-5 py-12 text-center">
            <h2 className="text-[18px] font-semibold">
              {hasActiveFilters
                ? 'No bookings match your filters'
                : tab === 'active'
                  ? 'No active bookings right now'
                  : `No ${tab} bookings`}
            </h2>
            <p className="text-[13px] text-[#47464A]">
              {hasActiveFilters
                ? 'Try clearing or adjusting your search query, connector, or date filters.'
                : tab === 'active'
                  ? 'Reserve a charger on the map to get a handover pass, or switch tabs to view ended sessions.'
                  : 'Bookings matching this tab will appear here.'}
            </p>
            <div className="mt-1 flex flex-wrap justify-center gap-2">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="rounded-[8px] bg-white px-4 py-2.5 text-[13px] font-semibold text-[#141D23]"
                >
                  Clear Filters
                </button>
              )}
              {!hasActiveFilters && tab === 'active' && bookings.length > 0 && (
                <button
                  type="button"
                  onClick={() => setTab('all')}
                  className="rounded-[8px] bg-white px-4 py-2.5 text-[13px] font-semibold text-[#141D23]"
                >
                  View All Bookings ({bookings.length})
                </button>
              )}
              <button
                type="button"
                onClick={() => router.push('/driver')}
                className="rounded-[8px] bg-[#0F0F11] px-4 py-2.5 text-[13px] font-semibold text-white"
              >
                Explore Chargers
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#47464A]">
              <p>
                Showing <strong>{startIndex + 1}</strong>–
                <strong>{Math.min(startIndex + pageSize, filteredBookings.length)}</strong> of{' '}
                <strong>{filteredBookings.length}</strong>{' '}
                {filteredBookings.length === 1 ? 'booking' : 'bookings'}. Click a charger to open its handover pass.
              </p>

              <label className="flex items-center gap-2 text-[13px]">
                <span>Per page:</span>
                <select
                  aria-label="Bookings per page"
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  className="h-8 rounded-[8px] border border-solid border-[#DBE4ED] bg-white px-2 text-[13px] font-semibold text-[#141D23]"
                >
                  {PAGE_SIZES.map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {paginatedBookings.map((booking) => (
              <BookingListCard key={booking.id} booking={booking} nowMs={nowMs} onOpen={openPass} />
            ))}

            {/* Pagination Bar */}
            {totalPages > 1 && (
              <nav
                aria-label="Bookings pagination"
                className="mt-2 flex flex-wrap items-center justify-between gap-3 rounded-[14px] bg-white px-4 py-3 shadow-[0_4px_12px_rgba(0,0,0,0.04)]"
              >
                <p className="text-[13px] text-[#47464A]">
                  Page <strong>{currentPage}</strong> of <strong>{totalPages}</strong>
                </p>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="flex h-9 items-center gap-1 rounded-[8px] bg-[#ECF5FE] px-3 text-[13px] font-semibold text-[#141D23] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <ChevronLeft size={14} aria-hidden="true" />
                    Previous
                  </button>

                  {pageNumbers.map((item) =>
                    typeof item === 'string' ? (
                      <span key={item} className="px-2 text-[13px] text-[#47464A]" aria-hidden="true">
                        …
                      </span>
                    ) : (
                      <button
                        key={item}
                        type="button"
                        aria-current={item === currentPage ? 'page' : undefined}
                        onClick={() => setPage(item)}
                        className={`flex size-9 items-center justify-center rounded-[8px] text-[13px] font-semibold ${
                          item === currentPage
                            ? 'bg-[#0F0F11] text-white'
                            : 'bg-[#F6FAFF] text-[#141D23] hover:bg-[#E6EFF8]'
                        }`}
                      >
                        {item}
                      </button>
                    ),
                  )}

                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="flex h-9 items-center gap-1 rounded-[8px] bg-[#ECF5FE] px-3 text-[13px] font-semibold text-[#141D23] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    Next
                    <ChevronRight size={14} aria-hidden="true" />
                  </button>
                </div>
              </nav>
            )}
          </div>
        )}
      </main>

      <DriverFooter />
    </div>
  )
}
