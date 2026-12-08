'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { FileCheck, Search, ChevronRight, Clock, Zap } from 'lucide-react'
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
  formatShortDate,
  useDebouncedValue,
} from '@/components/admin/adminShared'

const TABS = [
  { key: 'PENDING', label: 'Pending' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'REJECTED', label: 'Rejected' },
  { key: 'ALL', label: 'All Hosts' },
]

export default function AdminVerificationsPage() {
  const router = useRouter()
  const [tab, setTab] = useState('PENDING')
  const [searchQuery, setSearchQuery] = useState('')
  const debouncedSearch = useDebouncedValue(searchQuery, 280)
  const [page, setPage] = useState(1)

  const [records, setRecords] = useState([])
  const [pagination, setPagination] = useState(null)
  const [counts, setCounts] = useState({ PENDING: 0, APPROVED: 0, REJECTED: 0, ALL: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const handleTabChange = (nextTab) => {
    setTab(nextTab)
    setPage(1)
  }

  useEffect(() => {
    setPage(1)
  }, [debouncedSearch])

  const loadVerifications = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const qs = new URLSearchParams({
        status: tab,
        page: String(page),
        limit: String(DEFAULT_PAGE_SIZE),
      })
      if (debouncedSearch.trim()) qs.set('search', debouncedSearch.trim())
      const res = await apiGet(`/admin/verifications?${qs.toString()}`)
      setRecords(Array.isArray(res?.data) ? res.data : [])
      setPagination(res?.pagination || null)
      if (res?.meta?.counts) setCounts(res.meta.counts)
    } catch (err) {
      setError(err.message || 'Unable to load host verifications')
    } finally {
      setLoading(false)
    }
  }, [tab, debouncedSearch, page])

  useEffect(() => {
    loadVerifications()
  }, [loadVerifications])

  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader
        eyebrow="HOST KYC COMPLIANCE"
        title="Host Verification Queue"
        subtitle="Inspect residential host identities, EB consumer numbers, and station listing readiness."
      />

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {TABS.map((t) => {
          const isCurrent = tab === t.key
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => handleTabChange(t.key)}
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

      {/* Search Box */}
      <AdminCard className="p-3.5">
        <div className="relative">
          <Search size={16} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#47464A]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search host by name, email, phone, or verification ID…"
            className="box-border h-10 w-full rounded-[10px] border border-[#DBE4ED] bg-[#F6FAFF] pr-4 pl-10 text-[13px] text-[#141D23] outline-none focus:border-[#006E2A]"
          />
        </div>
      </AdminCard>

      {/* Content */}
      {loading && records.length === 0 ? (
        <LoadingState label="Loading host KYC verification records…" />
      ) : error && records.length === 0 ? (
        <ErrorState message={error} onRetry={loadVerifications} />
      ) : records.length === 0 ? (
        <AdminCard>
          <EmptyState
            icon={FileCheck}
            title="Verification queue clear"
            subtitle={`No ${tab === 'ALL' ? '' : tab.toLowerCase() + ' '}host verification applications match your search.`}
          />
        </AdminCard>
      ) : (
        <div className={`flex flex-col gap-4 transition-opacity ${loading ? 'opacity-60' : 'opacity-100'}`}>
          {/* Mobile & Tablet Cards */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {records.map((v) => (
              <AdminCard
                key={v.id}
                onClick={() => router.push(`/admin/verifications/${v.id}`)}
                className="p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="m-0 truncate text-[15px] font-bold text-[#141D23]">{v.hostName}</p>
                    <p className="mt-0.5 mb-0 truncate text-[12px] text-[#47464A]">{v.hostEmail}</p>
                  </div>
                  <StatusPill status={v.status} />
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-3 text-[12px] text-[#47464A]">
                  <span className="inline-flex items-center gap-1">
                    <Clock size={13} /> {v.waitingHours}h wait
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Zap size={13} className="text-[#006E2A]" /> {v.chargersListedCount} charger(s)
                  </span>
                  <span>{v.idType}</span>
                </div>
              </AdminCard>
            ))}
          </div>

          {/* Desktop Table */}
          <AdminCard className="hidden overflow-hidden md:block">
            <div className="admin-scroll overflow-x-auto">
              <table className="w-full border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[#E6EFF8] bg-[#ECF5FE]/70 text-[11px] font-semibold tracking-[0.04em] text-[#47464A] uppercase">
                    <th className="px-4 py-3.5">Host & Contact</th>
                    <th className="px-4 py-3.5">Document & ID</th>
                    <th className="px-4 py-3.5">Submitted</th>
                    <th className="px-4 py-3.5">Wait Time</th>
                    <th className="px-4 py-3.5">Chargers</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Review</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6EFF8]">
                  {records.map((v) => (
                    <tr
                      key={v.id}
                      onClick={() => router.push(`/admin/verifications/${v.id}`)}
                      className="cursor-pointer transition-colors hover:bg-[#F6FAFF]"
                    >
                      <td className="px-4 py-3.5">
                        <p className="m-0 font-semibold text-[#141D23]">{v.hostName}</p>
                        <p className="mt-0.5 mb-0 text-[12px] text-[#47464A]">
                          {v.hostEmail} • {v.hostPhone}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="m-0 font-medium text-[#141D23]">{v.idType}</p>
                        <p className="mt-0.5 mb-0 font-mono text-[11px] text-[#47464A]">
                          {v.maskedIdNumber}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-[#47464A]">
                        {formatShortDate(v.submittedAt)}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`font-semibold tabular-nums ${
                            v.isOverdue ? 'text-[#BA1A1A]' : 'text-[#47464A]'
                          }`}
                        >
                          {v.waitingHours}h {v.isOverdue ? '(Overdue)' : ''}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-[#141D23] tabular-nums">
                        {v.chargersListedCount}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusPill status={v.status} />
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <span className="inline-flex items-center gap-1 font-semibold text-[#006E2A]">
                          Inspect <ChevronRight size={15} />
                        </span>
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
            itemLabel="verifications"
          />
        </div>
      )}
    </div>
  )
}
