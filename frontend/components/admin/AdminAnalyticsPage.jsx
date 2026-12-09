'use client'

import { useState, useEffect, useCallback } from 'react'
import { ArrowDownRight, ArrowUpRight, BarChart3, MapPin, Zap } from 'lucide-react'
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
} from '@/components/admin/adminShared'

const DONUT_COLORS = ['#006E2A', '#00C853', '#0EA5E9', '#0F0F11', '#F59E0B']

function MiniLineSparkline({ values }) {
  const pts = values.length >= 2 ? values : [18, 32, 24, 44, 58]
  const max = Math.max(1, ...pts)
  const min = Math.min(...pts)
  const span = Math.max(1, max - min)
  const w = 88
  const h = 44
  const coords = pts.map((v, i) => {
    const x = 6 + (i / (pts.length - 1)) * (w - 12)
    const y = h - 8 - ((v - min) / span) * (h - 16)
    return [x, y]
  })
  const linePath = coords.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  const areaPath = `${linePath} L${coords[coords.length - 1][0].toFixed(1)},${h - 4} L${coords[0][0].toFixed(1)},${h - 4} Z`

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-12 w-24 shrink-0" aria-hidden="true">
      <path d={areaPath} fill="#00C853" fillOpacity="0.14" />
      <path d={linePath} fill="none" stroke="#006E2A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      {coords.map(([x, y], idx) => (
        <circle key={idx} cx={x} cy={y} r="2.6" fill="#00C853" stroke="#FFFFFF" strokeWidth="1" />
      ))}
    </svg>
  )
}

function MiniBarSparkline({ values }) {
  const bars = values.length >= 4 ? values.slice(0, 5) : [28, 48, 66, 88]
  const max = Math.max(1, ...bars)
  const shades = ['#DCFCE7', '#86EFAC', '#00C853', '#006E2A', '#141D23']
  return (
    <div className="flex h-12 w-22 shrink-0 items-end justify-end gap-1.5" aria-hidden="true">
      {bars.map((v, i) => (
        <span
          key={i}
          style={{
            height: `${Math.max(22, Math.round((v / max) * 100))}%`,
            backgroundColor: shades[i % shades.length],
          }}
          className="w-3 rounded-t-[4px]"
        />
      ))}
    </div>
  )
}

function MiniPeakSparkline() {
  return (
    <div className="relative flex h-12 w-24 shrink-0 items-end justify-end" aria-hidden="true">
      <svg viewBox="0 0 88 44" className="h-12 w-24">
        <path
          d="M4,40 Q24,38 36,18 T60,12 Q74,34 84,40 Z"
          fill="#00C853"
          fillOpacity="0.16"
        />
        <path
          d="M4,40 Q24,38 36,18 T60,12 Q74,34 84,40"
          fill="none"
          stroke="#006E2A"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute right-0.5 bottom-0.5 flex size-6 items-center justify-center rounded-full bg-[#006E2A] text-white shadow-sm">
        <Zap size={12} />
      </span>
    </div>
  )
}

function HourlyTrendChart({ hourlyLoad }) {
  const data =
    hourlyLoad.length > 0
      ? hourlyLoad
      : [
          { hour: '06:00', count: 0, pct: 12 },
          { hour: '09:00', count: 0, pct: 28 },
          { hour: '12:00', count: 0, pct: 42 },
          { hour: '15:00', count: 0, pct: 35 },
          { hour: '18:00', count: 0, pct: 64 },
          { hour: '21:00', count: 0, pct: 48 },
        ]
  const w = 540
  const h = 190
  const padX = 28
  const padTop = 18
  const padBottom = 28
  const plotW = w - padX * 2
  const plotH = h - padTop - padBottom

  const maxCount = Math.max(1, ...data.map((d) => Number(d.count || 0)))
  const toPoint = (val, maxVal, idx) => {
    const x = data.length === 1 ? padX + plotW / 2 : padX + (idx / (data.length - 1)) * plotW
    const y = padTop + plotH - (Math.min(maxVal, Math.max(0, val)) / maxVal) * plotH
    return [x, y]
  }

  const demandCoords = data.map((d, i) => toPoint(Number(d.count || 0), maxCount, i))
  const loadCoords = data.map((d, i) => toPoint(Number(d.pct || 0), 100, i))
  const baselineCoords = data.map((d, i) => toPoint(Math.round(Number(d.pct || 0) * 0.55), 100, i))

  const toPath = (pts) => pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${w} ${h}`} className="h-[200px] w-full min-w-[420px]">
        {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
          const y = padTop + plotH * frac
          return (
            <line
              key={frac}
              x1={padX}
              x2={w - padX}
              y1={y}
              y2={y}
              stroke="#E6EFF8"
              strokeDasharray="4 4"
              strokeWidth="1"
            />
          )
        })}

        <path d={toPath(baselineCoords)} fill="none" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d={toPath(loadCoords)} fill="none" stroke="#00C853" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        <path d={toPath(demandCoords)} fill="none" stroke="#006E2A" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

        {baselineCoords.map(([x, y], i) => (
          <circle key={`b-${i}`} cx={x} cy={y} r="2.8" fill="#94A3B8" stroke="#FFFFFF" strokeWidth="1" />
        ))}
        {loadCoords.map(([x, y], i) => (
          <circle key={`l-${i}`} cx={x} cy={y} r="3.2" fill="#00C853" stroke="#FFFFFF" strokeWidth="1.2" />
        ))}
        {demandCoords.map(([x, y], i) => (
          <circle key={`d-${i}`} cx={x} cy={y} r="3.6" fill="#006E2A" stroke="#FFFFFF" strokeWidth="1.5">
            <title>{`${data[i].hour}: ${data[i].count} bookings (${data[i].pct}% load)`}</title>
          </circle>
        ))}

        {data.map((d, i) => {
          const x = data.length === 1 ? padX + plotW / 2 : padX + (i / (data.length - 1)) * plotW
          return (
            <text
              key={d.hour}
              x={x}
              y={h - 6}
              textAnchor="middle"
              className="fill-[#64748B] text-[10px] font-semibold"
            >
              {d.hour}
            </text>
          )
        })}
      </svg>
    </div>
  )
}

function ConnectorDonutChart({ entries, total }) {
  const radius = 52
  const circumference = 2 * Math.PI * radius
  let offset = 0

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="relative flex size-36 shrink-0 items-center justify-center">
        <svg viewBox="0 0 140 140" className="size-36 -rotate-90">
          <circle cx="70" cy="70" r={radius} fill="none" stroke="#ECF5FE" strokeWidth="22" />
          {entries.map(([type, count], idx) => {
            const pct = Number(count || 0) / total
            const segLen = pct * circumference
            const dashArray = `${segLen} ${circumference - segLen}`
            const dashOffset = -offset
            offset += segLen
            return (
              <circle
                key={type}
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke={DONUT_COLORS[idx % DONUT_COLORS.length]}
                strokeWidth="22"
                strokeDasharray={dashArray}
                strokeDashoffset={dashOffset}
              />
            )
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[20px] leading-none font-bold text-[#141D23] tabular-nums">{total}</span>
          <span className="mt-1 text-[10px] font-semibold tracking-wide text-[#64748B] uppercase">Stations</span>
        </div>
      </div>

      <ul className="m-0 flex w-full min-w-0 flex-1 list-none flex-col gap-2.5 p-0">
        {entries.map(([type, count], idx) => {
          const pct = Math.round((Number(count || 0) / total) * 100)
          return (
            <li key={type} className="flex items-center justify-between gap-2 text-[12.5px]">
              <span className="flex min-w-0 items-center gap-2 font-medium text-[#141D23]">
                <span
                  className="size-2.5 shrink-0 rounded-[3px]"
                  style={{ backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length] }}
                />
                <span className="truncate">{CONNECTOR_LABELS[type] || type}</span>
              </span>
              <span className="shrink-0 font-semibold text-[#47464A] tabular-nums">
                {pct}% ({count})
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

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
  const connectorEntries = Object.entries(connectorCounts)
  const totalConnectorStations = Math.max(
    1,
    connectorEntries.reduce((sum, [, count]) => sum + Number(count || 0), 0)
  )
  const utilPct = Math.min(100, Math.max(0, Number(meta?.networkUtilizationPct ?? 0)))
  const activeChargers = Number(meta?.activeChargers ?? 0)
  const totalChargers = Number(meta?.totalChargers ?? 0)
  const onlinePct = totalChargers > 0 ? Math.round((activeChargers / totalChargers) * 100) : 0
  const peakSlot = hourlyLoad.reduce(
    (best, cur) => ((cur.count || 0) > (best?.count || 0) ? cur : best),
    null
  )

  const sparklineCounts = hourlyLoad.slice(0, 6).map((h) => Number(h.count || 0) + 1)

  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader
        eyebrow="NETWORK INTELLIGENCE"
        title="Grid Analytics"
        subtitle="Real-time revenue, energy demand trends, and station utilization."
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
          {/* Top Row: 3 KPI Cards with Mini Visualizations (Template Row 1) */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <AdminCard className="flex items-center justify-between gap-3 p-5">
              <div className="min-w-0">
                <p className="m-0 text-[12.5px] font-semibold text-[#47464A]">Gross Merchandise Value</p>
                <p className="mt-1.5 mb-0 text-[28px] leading-tight font-bold tracking-tight text-[#141D23] tabular-nums">
                  {formatRupees(meta?.gmv)}
                </p>
                <p className="mt-2 mb-0 flex items-center gap-1 text-[12px] font-bold text-[#006E2A]">
                  <ArrowUpRight size={14} />
                  <span>{meta?.commissionPct ?? 12}% Net Fee</span>
                </p>
                <p className="mt-0.5 mb-0 text-[12px] font-semibold text-[#47464A] tabular-nums">
                  {formatRupees(meta?.netCommission)} earned
                </p>
              </div>
              <MiniLineSparkline values={sparklineCounts} />
            </AdminCard>

            <AdminCard className="flex items-center justify-between gap-3 p-5">
              <div className="min-w-0">
                <p className="m-0 text-[12.5px] font-semibold text-[#47464A]">Energy Delivered</p>
                <p className="mt-1.5 mb-0 text-[28px] leading-tight font-bold tracking-tight text-[#141D23] tabular-nums">
                  {Number(meta?.energyDeliveredKwh || 0).toLocaleString('en-IN')}{' '}
                  <span className="text-[14px] font-semibold text-[#47464A]">kWh</span>
                </p>
                <p className="mt-2 mb-0 flex items-center gap-1 text-[12px] font-bold text-[#006E2A]">
                  <ArrowUpRight size={14} />
                  <span>{utilPct}% Utilization</span>
                </p>
                <p className="mt-0.5 mb-0 text-[12px] font-semibold text-[#47464A] tabular-nums">
                  ~{Number(meta?.co2SavedKg || 0).toLocaleString('en-IN')} kg CO₂ saved
                </p>
              </div>
              <MiniBarSparkline values={hourlyLoad.slice(-5).map((h) => Number(h.pct || 0) + 15)} />
            </AdminCard>

            <AdminCard className="flex items-center justify-between gap-3 p-5">
              <div className="min-w-0">
                <p className="m-0 text-[12.5px] font-semibold text-[#47464A]">Active Infrastructure</p>
                <p className="mt-1.5 mb-0 text-[28px] leading-tight font-bold tracking-tight text-[#141D23] tabular-nums">
                  {activeChargers}{' '}
                  <span className="text-[16px] font-semibold text-[#47464A]">/ {totalChargers}</span>
                </p>
                <p
                  className={`mt-2 mb-0 flex items-center gap-1 text-[12px] font-bold ${
                    onlinePct >= 50 ? 'text-[#006E2A]' : 'text-[#BA1A1A]'
                  }`}
                >
                  {onlinePct >= 50 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                  <span>{onlinePct}% Online</span>
                </p>
                <p className="mt-0.5 mb-0 text-[12px] font-semibold text-[#47464A]">
                  {peakSlot && peakSlot.count > 0 ? `Peak ${peakSlot.hour} (${peakSlot.count})` : 'Live Telemetry'}
                </p>
              </div>
              <MiniPeakSparkline />
            </AdminCard>
          </div>

          {/* Middle Row: Multi-Series Trend Line Chart + Donut Breakdown (Template Row 2) */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <AdminCard className="p-5 sm:p-6 lg:col-span-7">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="m-0 text-[17px] font-bold tracking-[-0.02em] text-[#141D23]">
                  Grid Demand Trends
                </h2>
                <div className="flex flex-wrap items-center gap-3 text-[11.5px] font-semibold text-[#47464A]">
                  <span className="flex items-center gap-1.5">
                    <span className="size-2.5 rounded-[3px] bg-[#006E2A]" /> Bookings
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="size-2.5 rounded-[3px] bg-[#00C853]" /> Load %
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="size-2.5 rounded-[3px] bg-[#94A3B8]" /> Baseline
                  </span>
                </div>
              </div>
              <HourlyTrendChart hourlyLoad={hourlyLoad} />
            </AdminCard>

            <AdminCard className="p-5 sm:p-6 lg:col-span-5">
              <div className="mb-4 flex items-center justify-between gap-2">
                <h2 className="m-0 text-[17px] font-bold tracking-[-0.02em] text-[#141D23]">
                  Connector Mix
                </h2>
                <BarChart3 size={17} className="text-[#006E2A]" />
              </div>
              {connectorEntries.length === 0 ? (
                <EmptyState icon={Zap} title="No connectors registered" />
              ) : (
                <ConnectorDonutChart entries={connectorEntries} total={totalConnectorStations} />
              )}
            </AdminCard>
          </div>

          {/* Bottom Row: Station Activity Table + Pagination (Template Row 3) */}
          <div className={`flex flex-col gap-4 transition-opacity ${loading ? 'opacity-60' : 'opacity-100'}`}>
            <AdminCard className="overflow-hidden">
              <div className="border-b border-[#E6EFF8] px-5 py-4">
                <h2 className="m-0 text-[16px] font-bold text-[#141D23]">
                  Recent Station Activity
                </h2>
              </div>
              {stationList.length === 0 ? (
                <EmptyState icon={MapPin} title="No station metrics available" />
              ) : (
                <div className="admin-scroll overflow-x-auto">
                  <table className="w-full border-collapse text-left text-[13px]">
                    <thead>
                      <tr className="border-b border-[#E6EFF8] bg-[#ECF5FE]/70 text-[11px] font-semibold text-[#47464A] uppercase">
                        <th className="px-5 py-3.5">Station</th>
                        <th className="px-4 py-3.5">Power</th>
                        <th className="px-4 py-3.5">Bookings</th>
                        <th className="px-4 py-3.5">Demand Tier</th>
                        <th className="px-5 py-3.5 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6EFF8]">
                      {stationList.map((s) => (
                        <tr key={s.chargerId} className="transition-colors hover:bg-[#F6FAFF]">
                          <td className="px-5 py-3.5">
                            <p className="m-0 font-semibold text-[#141D23]">{s.title}</p>
                            <p className="mt-0.5 mb-0 text-[11px] text-[#47464A]">{s.address}</p>
                          </td>
                          <td className="px-4 py-3.5 font-medium whitespace-nowrap text-[#141D23]">
                            {s.powerOutputKw} kW
                          </td>
                          <td className="px-4 py-3.5 font-bold text-[#141D23] tabular-nums">
                            {s.bookingsCount}
                          </td>
                          <td className="px-4 py-3.5">
                            <StatusPill status={s.loadTier} />
                          </td>
                          <td className="px-5 py-3.5 text-right">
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
