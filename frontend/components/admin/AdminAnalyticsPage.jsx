'use client'

import { useState, useEffect, useCallback } from 'react'
import { Activity, BarChart3, CreditCard, MapPin, TrendingUp, Zap } from 'lucide-react'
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
  const totalConnectorStations = Math.max(
    1,
    Object.values(connectorCounts).reduce((sum, count) => sum + Number(count || 0), 0)
  )
  const utilPct = Math.min(100, Math.max(0, Number(meta?.networkUtilizationPct ?? 0)))
  const peakSlot = hourlyLoad.reduce(
    (best, cur) => ((cur.count || 0) > (best?.count || 0) ? cur : best),
    null
  )

  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader
        eyebrow="NETWORK INTELLIGENCE"
        title="Grid Analytics & Station Load"
        subtitle="Real-time utilization, hourly demand distribution, and connector supply balance."
        actions={
          <div className="inline-flex rounded-full bg-[#E6EFF8] p-1">
            {['7d', '30d', '90d', 'all'].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => handleRangeChange(r)}
                className={`h-8 rounded-full border-0 px-3.5 text-[12px] font-semibold uppercase transition-all ${
                  range === r
                    ? 'bg-white text-[#141D23] shadow-[0_1px_3px_rgba(0,0,0,0.08)]'
                    : 'bg-transparent text-[#47464A] hover:text-[#141D23]'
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
            <AdminCard className="p-5" glow>
              <div className="flex items-center justify-between gap-2">
                <p className="m-0 text-[12px] font-semibold text-[#47464A]">Gross Merchandise Value</p>
                <span className="flex size-8 items-center justify-center rounded-[10px] bg-[#E8F8EE] text-[#006E2A]">
                  <CreditCard size={16} />
                </span>
              </div>
              <p className="mt-2.5 mb-0 text-[26px] font-bold tracking-tight text-[#141D23] tabular-nums">
                {formatRupees(meta?.gmv)}
              </p>
              <p className="mt-1.5 mb-0 text-[12px] font-medium text-[#006E2A]">
                Net fee ({meta?.commissionPct ?? 12}%): {formatRupees(meta?.netCommission)}
              </p>
            </AdminCard>

            <AdminCard className="p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="m-0 text-[12px] font-semibold text-[#47464A]">Energy Delivered</p>
                <span className="flex size-8 items-center justify-center rounded-[10px] bg-[#ECF5FE] text-[#006E2A]">
                  <Activity size={16} />
                </span>
              </div>
              <p className="mt-2.5 mb-0 text-[26px] font-bold tracking-tight text-[#141D23] tabular-nums">
                {Number(meta?.energyDeliveredKwh || 0).toLocaleString('en-IN')}{' '}
                <span className="text-[14px] font-medium text-[#47464A]">kWh</span>
              </p>
              <p className="mt-1.5 mb-0 text-[12px] text-[#47464A]">
                ~{Number(meta?.co2SavedKg || 0).toLocaleString('en-IN')} kg CO₂ abated
              </p>
            </AdminCard>

            <AdminCard className="p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="m-0 text-[12px] font-semibold text-[#47464A]">Network Utilization</p>
                <span className="flex size-8 items-center justify-center rounded-[10px] bg-[#E8F8EE] text-[#006E2A]">
                  <TrendingUp size={16} />
                </span>
              </div>
              <p className="mt-2.5 mb-0 text-[26px] font-bold tracking-tight text-[#006E2A] tabular-nums">
                {utilPct}%
              </p>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#ECF5FE]">
                <div className="h-full rounded-full bg-[#00C853]" style={{ width: `${utilPct}%` }} />
              </div>
              <p className="mt-1.5 mb-0 text-[11px] text-[#47464A]">Booking density across stations</p>
            </AdminCard>

            <AdminCard className="p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="m-0 text-[12px] font-semibold text-[#47464A]">Active Infrastructure</p>
                <span className="flex size-8 items-center justify-center rounded-[10px] bg-[#ECF5FE] text-[#141D23]">
                  <Zap size={16} />
                </span>
              </div>
              <p className="mt-2.5 mb-0 text-[26px] font-bold tracking-tight text-[#141D23] tabular-nums">
                {meta?.activeChargers ?? 0}{' '}
                <span className="text-[15px] font-medium text-[#47464A]">/ {meta?.totalChargers ?? 0}</span>
              </p>
              <p className="mt-1.5 mb-0 text-[12px] text-[#47464A]">Stations online in period</p>
            </AdminCard>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <AdminCard className="p-5 sm:p-6 lg:col-span-7">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="m-0 text-[17px] font-bold tracking-[-0.02em] text-[#141D23]">Hourly Grid Demand</h2>
                  <p className="mt-0.5 mb-0 text-[12px] text-[#47464A]">
                    Reservation start times bucketed across 2-hour windows
                  </p>
                </div>
                {peakSlot && peakSlot.count > 0 ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F8EE] px-3 py-1 text-[11px] font-bold text-[#006E2A]">
                    <BarChart3 size={13} />
                    Peak: {peakSlot.hour} ({peakSlot.count})
                  </span>
                ) : (
                  <BarChart3 size={18} className="text-[#006E2A]" />
                )}
              </div>

              <div className="relative pt-4">
                <div className="pointer-events-none absolute inset-x-0 top-4 bottom-6 flex flex-col justify-between">
                  {[0, 1, 2].map((idx) => (
                    <div key={idx} className="border-b border-dashed border-[#E6EFF8]" />
                  ))}
                </div>
                <div className="relative flex h-48 items-end gap-2">
                  {hourlyLoad.map((h) => (
                    <div key={h.hour} className="group flex flex-1 flex-col items-center gap-2">
                      <span className="rounded-full bg-[#0F0F11] px-1.5 py-0.5 text-[10px] font-bold text-white opacity-0 transition-opacity group-hover:opacity-100 tabular-nums">
                        {h.count}
                      </span>
                      <div className="flex h-34 w-full items-end justify-center">
                        <div
                          title={`${h.hour}: ${h.count} bookings`}
                          style={{ height: `${Math.max(h.count > 0 ? 14 : 6, h.pct)}%` }}
                          className="w-full max-w-[28px] rounded-t-[7px] bg-gradient-to-t from-[#006E2A] to-[#00C853] shadow-[0_2px_8px_rgba(0,200,83,0.2)] transition-all group-hover:brightness-105"
                        />
                      </div>
                      <span className="text-[10px] font-semibold text-[#47464A]">{h.hour}</span>
                    </div>
                  ))}
                </div>
              </div>
            </AdminCard>

            <AdminCard className="p-5 sm:p-6 lg:col-span-5">
              <h2 className="m-0 text-[17px] font-bold tracking-[-0.02em] text-[#141D23]">Connector Hardware Mix</h2>
              <p className="mt-0.5 mb-4 text-[12px] text-[#47464A]">
                Distribution of live charging plugs by hardware standard
              </p>
              <div className="flex flex-col gap-3">
                {Object.keys(connectorCounts).length === 0 ? (
                  <EmptyState icon={Zap} title="No connectors registered" />
                ) : (
                  Object.entries(connectorCounts).map(([type, count]) => {
                    const pct = Math.round((Number(count || 0) / totalConnectorStations) * 100)
                    return (
                      <AdminSkyPanel key={type} className="flex flex-col gap-2 px-4 py-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13px] font-semibold text-[#141D23]">
                            {CONNECTOR_LABELS[type] || type}
                          </span>
                          <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#006E2A] tabular-nums shadow-2xs">
                            {count} station{count === 1 ? '' : 's'} ({pct}%)
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/90">
                          <div
                            className="h-full rounded-full bg-[#00C853]"
                            style={{ width: `${Math.max(4, pct)}%` }}
                          />
                        </div>
                      </AdminSkyPanel>
                    )
                  })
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
