'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronRight, MapPin, Search, Zap } from 'lucide-react'
import { apiGet } from '@/lib/api'
import {
  AdminCard,
  AdminPageHeader,
  CONNECTOR_LABELS,
  DEFAULT_PAGE_SIZE,
  EmptyState,
  ErrorState,
  LoadingState,
  Pagination,
  StatusPill,
  formatRupees,
  useDebouncedValue,
} from '@/components/admin/adminShared'

export default function AdminChargersPage() {
  const router = useRouter()
  const [chargers, setChargers] = useState([])
  const [pagination, setPagination] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search, 280)
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [connectorFilter, setConnectorFilter] = useState('ALL')
  const [powerFilter, setPowerFilter] = useState('ALL')
  const [page, setPage] = useState(1)

  useEffect(() => {
    setPage(1)
  }, [statusFilter, connectorFilter, powerFilter, debouncedSearch])

  const loadChargers = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const qs = new URLSearchParams({
        status: statusFilter,
        connector: connectorFilter,
        power: powerFilter,
        page: String(page),
        limit: String(DEFAULT_PAGE_SIZE),
      })
      if (debouncedSearch.trim()) qs.set('search', debouncedSearch.trim())
      const res = await apiGet(`/admin/chargers?${qs.toString()}`)
      setChargers(Array.isArray(res?.data) ? res.data : [])
      setPagination(res?.pagination || null)
    } catch (err) {
      setError(err.message || 'Unable to load chargers registry')
    } finally {
      setLoading(false)
    }
  }, [statusFilter, connectorFilter, powerFilter, debouncedSearch, page])

  useEffect(() => {
    loadChargers()
  }, [loadChargers])

  const formatRate = (c) => {
    if (c.pricingModel === 'PER_HOUR' && c.pricePerHour != null) return `${formatRupees(c.pricePerHour)}/hr`
    if (c.pricePerKwh != null) return `${formatRupees(c.pricePerKwh)}/kWh`
    return '—'
  }

  const totalCount = pagination?.totalRecords ?? chargers.length

  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader
        eyebrow="STATION NETWORK"
        title="Charger Registry"
        subtitle={`Monitor and moderate ${totalCount} community charging stations across the network.`}
      />

      <AdminCard className="p-3.5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search size={16} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#47464A]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by station name, host, address, or ID…"
              className="box-border h-10 w-full rounded-[10px] border border-[#DBE4ED] bg-[#F6FAFF] pr-4 pl-10 text-[13px] text-[#141D23] outline-none focus:border-[#006E2A]"
            />
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:flex">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-10 rounded-[10px] border border-[#DBE4ED] bg-white px-3 text-[13px] font-medium text-[#141D23]"
            >
              <option value="ALL">All Statuses</option>
              <option value="AVAILABLE">Available</option>
              <option value="BUSY">Busy</option>
              <option value="OFFLINE">Offline</option>
              <option value="MAINTENANCE">Maintenance</option>
            </select>

            <select
              value={connectorFilter}
              onChange={(e) => setConnectorFilter(e.target.value)}
              className="h-10 rounded-[10px] border border-[#DBE4ED] bg-white px-3 text-[13px] font-medium text-[#141D23]"
            >
              <option value="ALL">All Connectors</option>
              <option value="TYPE_2">Type 2 AC</option>
              <option value="CCS_2">CCS2 DC</option>
              <option value="BHARAT_AC001">Bharat AC001</option>
              <option value="CHADEMO">CHAdeMO</option>
            </select>

            <select
              value={powerFilter}
              onChange={(e) => setPowerFilter(e.target.value)}
              className="h-10 rounded-[10px] border border-[#DBE4ED] bg-white px-3 text-[13px] font-medium text-[#141D23]"
            >
              <option value="ALL">All Power Tiers</option>
              <option value="SLOW">Standard (≤ 7.4 kW)</option>
              <option value="FAST">Fast AC (7.5 – 22 kW)</option>
              <option value="DC">DC Fast (&gt; 22 kW)</option>
            </select>
          </div>
        </div>
      </AdminCard>

      {loading && chargers.length === 0 ? (
        <LoadingState label="Loading live charger network…" />
      ) : error && chargers.length === 0 ? (
        <ErrorState message={error} onRetry={loadChargers} />
      ) : chargers.length === 0 ? (
        <AdminCard>
          <EmptyState icon={Zap} title="No matching chargers" subtitle="Try adjusting your status, connector, or power filters." />
        </AdminCard>
      ) : (
        <div className={`flex flex-col gap-4 transition-opacity ${loading ? 'opacity-60' : 'opacity-100'}`}>
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {chargers.map((c) => (
              <AdminCard
                key={c.id}
                onClick={() => router.push(`/admin/chargers/${c.id}`)}
                className="p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="m-0 truncate text-[15px] font-bold text-[#141D23]">{c.name}</p>
                    <p className="mt-0.5 mb-0 truncate text-[12px] text-[#47464A]">
                      Host: {c.hostName}
                    </p>
                  </div>
                  <StatusPill status={c.status} />
                </div>
                <p className="mt-2 mb-0 flex items-center gap-1 text-[12px] text-[#47464A]">
                  <MapPin size={13} className="shrink-0 text-[#006E2A]" />
                  <span className="truncate">{c.address}</span>
                </p>
                <div className="mt-3 flex items-center justify-between text-[12px] font-semibold text-[#141D23]">
                  <span>{c.powerKw} kW {CONNECTOR_LABELS[c.connector] || c.connector}</span>
                  <span>{formatRate(c)}</span>
                </div>
              </AdminCard>
            ))}
          </div>

          <AdminCard className="hidden overflow-hidden md:block">
            <div className="admin-scroll overflow-x-auto">
              <table className="w-full border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[#E6EFF8] bg-[#ECF5FE]/70 text-[11px] font-semibold tracking-[0.04em] text-[#47464A] uppercase">
                    <th className="px-4 py-3.5">Station</th>
                    <th className="px-4 py-3.5">Host</th>
                    <th className="px-4 py-3.5">Hardware</th>
                    <th className="px-4 py-3.5">Tariff</th>
                    <th className="px-4 py-3.5">Bookings</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Manage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6EFF8]">
                  {chargers.map((c) => (
                    <tr
                      key={c.id}
                      onClick={() => router.push(`/admin/chargers/${c.id}`)}
                      className="cursor-pointer transition-colors hover:bg-[#F6FAFF]"
                    >
                      <td className="px-4 py-3.5">
                        <p className="m-0 font-semibold text-[#141D23]">{c.name}</p>
                        <p className="mt-0.5 mb-0 max-w-xs truncate text-[12px] text-[#47464A]">{c.address}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="m-0 font-medium text-[#141D23]">{c.hostName}</p>
                        <p className="mt-0.5 mb-0 text-[11px] text-[#006E2A]">
                          {c.hostVerified ? 'Verified Host' : 'Unverified Host'}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="m-0 font-semibold text-[#141D23]">{c.powerKw} kW</p>
                        <p className="mt-0.5 mb-0 text-[12px] text-[#47464A]">
                          {CONNECTOR_LABELS[c.connector] || c.connector}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-[#141D23] tabular-nums">
                        {formatRate(c)}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-[#141D23] tabular-nums">
                        {c.bookingsCount ?? 0}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusPill status={c.status} />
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
            itemLabel="chargers"
          />
        </div>
      )}
    </div>
  )
}
