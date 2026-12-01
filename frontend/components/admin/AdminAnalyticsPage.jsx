'use client'

import { useState, useEffect, useCallback } from 'react'
import { BarChart3, MapPin, Zap } from 'lucide-react'
import { apiGet } from '@/lib/api'
import {
  AdminCard,
  AdminPageHeader,
  AdminSkyPanel,
  CONNECTOR_LABELS,
  DEFAULT_PAGE_SIZE,
  EmptyState,
  ErrorState,
  LoadingState,
  Pagination,
  StatusPill,
  formatRupees,
} from '@/components/admin/adminShared'

export default function AdminAnalyticsPage() {
  const [range, setRange] = useState('30d')
  const [page, setPage] = useState(1)

  const [stationList, setStationList] = useState([])
  const [pagination, setPagination] = useState(null)
  const [meta, setMeta] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const handleRangeChange = (nextRange) => {
    setRange(nextRange)
    setPage(1)
  }

  const loadAnalytics = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await apiGet(`/admin/analytics?range=${range}&page=${page}&limit=${DEFAULT_PAGE_SIZE}`)
      setStationList(Array.isArray(res?.data) ? res.data : [])
      setPagination(res?.pagination || null)
      if (res?.meta) setMeta(res.meta)
    } catch (err) {
      setError(err.message || 'Unable to load analytics telemetry')
    } finally {
      setLoading(false)
    }
  }, [range, page])

  useEffect(() => {
    loadAnalytics()
  }, [loadAnalytics])

  const hourlyLoad = meta?.hourlyLoad || []
  const connectorCounts = meta?.connectorCounts || {}

  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader
        eyebrow="NETWORK INTELLIGENCE"
        title="Grid Analytics & Station Load"
        subtitle="Real-time utilization, hourly demand distribution, and connector supply balance."
        actions={
          <div className="inline-flex rounded-[10px] border border-[#DBE4ED] bg-white p-1">
            {['7d', '30d', '90d', 'all'].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => handleRangeChange(r)}
                className={`h-8 rounded-[7px] border-0 px-3 text-[12px] font-semibold uppercase ${
                  range === r ? 'bg-[#1B1B1D] text-white' : 'bg-transparent text-[#47464A]'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        }
      />

      {loading && !meta ? (
        <LoadingState label="Computing live grid analytics…" />
      ) : error && !meta ? (
        <ErrorState message={error} onRetry={loadAnalytics} />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <AdminCard className="p-4" glow>
              <p className="m-0 text-[11px] font-semibold text-[#47464A] uppercase">Gross Merchandise Value</p>
              <p className="mt-2 mb-0 text-[24px] font-bold text-[#141D23] tabular-nums">
                {formatRupees(meta?.gmv)}
              </p>
              <p className="mt-1 mb-0 text-[12px] text-[#006E2A]">
                Net fee ({meta?.commissionPct ?? 12}%): {formatRupees(meta?.netCommission)}
              </p>
            </AdminCard>

            <AdminCard className="p-4">
              <p className="m-0 text-[11px] font-semibold text-[#47464A] uppercase">Energy Delivered</p>
              <p className="mt-2 mb-0 text-[24px] font-bold text-[#141D23] tabular-nums">
                {Number(meta?.energyDeliveredKwh || 0).toLocaleString('en-IN')} kWh
              </p>
              <p className="mt-1 mb-0 text-[12px] text-[#47464A]">
                ~{Number(meta?.co2SavedKg || 0).toLocaleString('en-IN')} kg CO₂ abated
              </p>
            </AdminCard>

            <AdminCard className="p-4">
              <p className="m-0 text-[11px] font-semibold text-[#47464A] uppercase">Network Utilization</p>
              <p className="mt-2 mb-0 text-[24px] font-bold text-[#006E2A] tabular-nums">
                {meta?.networkUtilizationPct ?? 0}%
              </p>
              <p className="mt-1 mb-0 text-[12px] text-[#47464A]">Booking density across stations</p>
            </AdminCard>

            <AdminCard className="p-4">
              <p className="m-0 text-[11px] font-semibold text-[#47464A] uppercase">Active Infrastructure</p>
              <p className="mt-2 mb-0 text-[24px] font-bold text-[#141D23] tabular-nums">
                {meta?.activeChargers ?? 0} / {meta?.totalChargers ?? 0}
              </p>
              <p className="mt-1 mb-0 text-[12px] text-[#47464A]">Stations online in period</p>
            </AdminCard>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <AdminCard className="p-5 lg:col-span-7">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="m-0 text-[16px] font-bold text-[#141D23]">Hourly Grid Demand</h2>
                  <p className="mt-0.5 mb-0 text-[12px] text-[#47464A]">
                    Reservation start times bucketed across 2-hour windows
                  </p>
                </div>
                <BarChart3 size={18} className="text-[#006E2A]" />
              </div>

              <div className="flex h-48 items-end gap-2 pt-4">
                {hourlyLoad.map((h) => (
                  <div key={h.hour} className="flex flex-1 flex-col items-center gap-2">
                    <div className="flex h-36 w-full items-end justify-center">
                      <div
                        title={`${h.hour}: ${h.count} bookings`}
                        style={{ height: `${Math.max(h.count > 0 ? 14 : 6, h.pct)}%` }}
                        className="w-full max-w-[28px] rounded-t-[6px] bg-[#006E2A]"
                      />
                    </div>
                    <span className="text-[10px] font-semibold text-[#47464A]">{h.hour}</span>
                  </div>
                ))}
              </div>
            </AdminCard>

            <AdminCard className="p-5 lg:col-span-5">
              <h2 className="m-0 text-[16px] font-bold text-[#141D23]">Connector Hardware Mix</h2>
              <p className="mt-0.5 mb-4 text-[12px] text-[#47464A]">
                Distribution of live charging plugs by hardware standard
              </p>
              <div className="flex flex-col gap-3">
                {Object.keys(connectorCounts).length === 0 ? (
                  <EmptyState icon={Zap} title="No connectors registered" />
                ) : (
                  Object.entries(connectorCounts).map(([type, count]) => (
                    <AdminSkyPanel key={type} className="flex items-center justify-between px-4 py-3">
                      <span className="text-[13px] font-semibold text-[#141D23]">
                        {CONNECTOR_LABELS[type] || type}
                      </span>
                      <span className="rounded-full bg-white px-3 py-1 text-[12px] font-bold text-[#006E2A] tabular-nums">
                        {count} station{count === 1 ? '' : 's'}
                      </span>
                    </AdminSkyPanel>
                  ))
                )}
              </div>
            </AdminCard>
          </div>

          <div className={`flex flex-col gap-4 transition-opacity ${loading ? 'opacity-60' : 'opacity-100'}`}>
            <AdminCard className="overflow-hidden">
              <div className="border-b border-[#E6EFF8] px-5 py-4">
                <h2 className="m-0 text-[16px] font-bold text-[#141D23]">
                  Station Demand & Utilization Ranking
                </h2>
              </div>
              {stationList.length === 0 ? (
                <EmptyState icon={MapPin} title="No station metrics available" />
              ) : (
                <div className="admin-scroll overflow-x-auto">
                  <table className="w-full border-collapse text-left text-[13px]">
                    <thead>
                      <tr className="border-b border-[#E6EFF8] bg-[#ECF5FE]/70 text-[11px] font-semibold text-[#47464A] uppercase">
                        <th className="px-4 py-3.5">Station</th>
                        <th className="px-4 py-3.5">Power</th>
                        <th className="px-4 py-3.5">Bookings</th>
                        <th className="px-4 py-3.5">Demand Tier</th>
                        <th className="px-4 py-3.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6EFF8]">
                      {stationList.map((s) => (
                        <tr key={s.chargerId} className="hover:bg-[#F6FAFF]">
                          <td className="px-4 py-3.5">
                            <p className="m-0 font-semibold text-[#141D23]">{s.title}</p>
                            <p className="mt-0.5 mb-0 text-[11px] text-[#47464A]">{s.address}</p>
                          </td>
                          <td className="px-4 py-3.5 font-medium">{s.powerOutputKw} kW</td>
                          <td className="px-4 py-3.5 font-bold text-[#141D23] tabular-nums">{s.bookingsCount}</td>
                          <td className="px-4 py-3.5">
                            <StatusPill status={s.loadTier} />
                          </td>
                          <td className="px-4 py-3.5">
                            <StatusPill status={s.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </AdminCard>

            <Pagination
              pagination={pagination}
              onPageChange={setPage}
              loading={loading}
              itemLabel="stations"
            />
          </div>
        </>
      )}
    </div>
  )
}
