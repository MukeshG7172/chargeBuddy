'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import {
  Users,
  Zap,
  CalendarCheck,
  CreditCard,
  Leaf,
  FileCheck,
  AlertOctagon,
  ArrowRight,
  RefreshCw,
  ShieldCheck,
  Activity,
} from 'lucide-react'
import { apiGet } from '@/lib/api'
import {
  AdminCard,
  AdminPageHeader,
  AdminSkyPanel,
  EmptyState,
  ErrorState,
  LoadingState,
  StatusPill,
  formatDateTime,
  formatRupees,
} from '@/components/admin/adminShared'

export default function AdminOverviewPage() {
  const router = useRouter()
  const [period, setPeriod] = useState('7_DAYS')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadOverview = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await apiGet(`/admin/overview?period=${period}`)
      setData(res?.data || res)
    } catch (err) {
      setError(err.message || 'Unable to load overview metrics')
    } finally {
      setLoading(false)
    }
  }, [period])

  useEffect(() => {
    loadOverview()
  }, [loadOverview])

  const queues = data?.queues || {}
  const dailySeries = data?.dailySeries || []
  const maxDayVolume = Math.max(
    1,
    ...dailySeries.map((d) => (d.completed || 0) + (d.cancelled || 0))
  )
  const chargers = data?.mapChargers || []
  const recentAudits = data?.recentAudits || []

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        eyebrow="OPERATIONS COMMAND"
        title="Platform Overview"
        subtitle="Live network telemetry, host KYC queues, and charging fulfillment across all stations."
        badge={<StatusPill status="AVAILABLE" label="Live Synced" />}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-[10px] border border-[#DBE4ED] bg-white p-1">
              {[
                { key: 'TODAY', label: 'Today' },
                { key: '7_DAYS', label: '7 Days' },
                { key: '30_DAYS', label: '30 Days' },
                { key: 'ALL', label: 'All Time' },
              ].map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => setPeriod(p.key)}
                  className={`h-8 rounded-[7px] border-0 px-3 text-[12px] font-semibold transition-colors ${
                    period === p.key
                      ? 'bg-[#1B1B1D] text-white'
                      : 'bg-transparent text-[#47464A] hover:text-[#141D23]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={loadOverview}
              aria-label="Refresh metrics"
              className="flex h-10 items-center gap-1.5 rounded-[10px] border border-[#DBE4ED] bg-white px-3 text-[12px] font-semibold text-[#141D23] hover:bg-[#ECF5FE]"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        }
      />

      {loading && !data ? (
        <LoadingState label="Fetching live platform metrics from database…" />
      ) : error && !data ? (
        <ErrorState message={error} onRetry={loadOverview} />
      ) : (
        <>
          {/* KPI Grid */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <AdminCard className="p-5" glow>
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold tracking-[0.06em] text-[#47464A] uppercase">
                  Active Drivers & Hosts
                </span>
                <div className="flex size-9 items-center justify-center rounded-[10px] bg-[#ECF5FE] text-[#141D23]">
                  <Users size={18} />
                </div>
              </div>
              <p className="mt-3 mb-0 text-[28px] font-bold tracking-tight text-[#141D23] tabular-nums">
                {data?.activeDriversAndHosts ?? 0}
              </p>
              <p className="mt-1 mb-0 text-[12px] font-medium text-[#006E2A]">
                {data?.verifiedHosts ?? 0} verified hosts • {data?.totalUsers ?? 0} total accounts
              </p>
            </AdminCard>

            <AdminCard className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold tracking-[0.06em] text-[#47464A] uppercase">
                  Online Charging Stations
                </span>
                <div className="flex size-9 items-center justify-center rounded-[10px] bg-[#E8F8EE] text-[#006E2A]">
                  <Zap size={18} />
                </div>
              </div>
              <p className="mt-3 mb-0 text-[28px] font-bold tracking-tight text-[#141D23] tabular-nums">
                {data?.onlineChargers ?? 0}{' '}
                <span className="text-[15px] font-medium text-[#47464A]">
                  / {data?.totalChargers ?? 0}
                </span>
              </p>
              <p className="mt-1 mb-0 text-[12px] text-[#47464A]">
                Available & actively serving EV drivers
              </p>
            </AdminCard>

            <AdminCard className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold tracking-[0.06em] text-[#47464A] uppercase">
                  Bookings & Fulfillment
                </span>
                <div className="flex size-9 items-center justify-center rounded-[10px] bg-[#ECF5FE] text-[#141D23]">
                  <CalendarCheck size={18} />
                </div>
              </div>
              <p className="mt-3 mb-0 text-[28px] font-bold tracking-tight text-[#141D23] tabular-nums">
                {data?.totalBookings ?? 0}
              </p>
              <p className="mt-1 mb-0 text-[12px] font-medium text-[#006E2A]">
                {data?.completedBookings ?? 0} completed • {data?.fulfillmentRate ?? 100}% fulfillment
              </p>
            </AdminCard>

            <AdminCard className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold tracking-[0.06em] text-[#47464A] uppercase">
                  Energy Dispensed
                </span>
                <div className="flex size-9 items-center justify-center rounded-[10px] bg-[#ECF5FE] text-[#006E2A]">
                  <Activity size={18} />
                </div>
              </div>
              <p className="mt-3 mb-0 text-[28px] font-bold tracking-tight text-[#141D23] tabular-nums">
                {Number(data?.energyDispensedKwh || 0).toLocaleString('en-IN')}{' '}
                <span className="text-[15px] font-medium text-[#47464A]">kWh</span>
              </p>
              <p className="mt-1 mb-0 text-[12px] text-[#47464A]">
                Measured from live charging sessions
              </p>
            </AdminCard>

            <AdminCard className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold tracking-[0.06em] text-[#47464A] uppercase">
                  Gross Platform Value
                </span>
                <div className="flex size-9 items-center justify-center rounded-[10px] bg-[#E8F8EE] text-[#006E2A]">
                  <CreditCard size={18} />
                </div>
              </div>
              <p className="mt-3 mb-0 text-[28px] font-bold tracking-tight text-[#141D23] tabular-nums">
                {formatRupees(data?.grossPlatformValue)}
              </p>
              <p className="mt-1 mb-0 text-[12px] font-medium text-[#006E2A]">
                {data?.commissionPct ?? 12}% platform fee: {formatRupees(data?.platformFee)}
              </p>
            </AdminCard>

            <AdminCard className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold tracking-[0.06em] text-[#47464A] uppercase">
                  CO₂ Emissions Abated
                </span>
                <div className="flex size-9 items-center justify-center rounded-[10px] bg-[#E8F8EE] text-[#006E2A]">
                  <Leaf size={18} />
                </div>
              </div>
              <p className="mt-3 mb-0 text-[28px] font-bold tracking-tight text-[#006E2A] tabular-nums">
                {Number(data?.co2SavedKg || 0).toLocaleString('en-IN')}{' '}
                <span className="text-[15px] font-medium text-[#47464A]">kg</span>
              </p>
              <p className="mt-1 mb-0 text-[12px] text-[#47464A]">
                Verified clean grid offset
              </p>
            </AdminCard>
          </div>

          {/* Operational Action Queues */}
          <AdminSkyPanel className="p-5">
            <div className="mb-3.5 flex items-center justify-between gap-2">
              <div>
                <p className="m-0 text-[11px] font-semibold tracking-[0.06em] text-[#47464A] uppercase">
                  Operational Work Queues
                </p>
                <h2 className="mt-0.5 mb-0 text-[16px] font-bold text-[#141D23]">
                  Items Requiring Governance Attention
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
              <AdminCard
                onClick={() => router.push('/admin/verifications')}
                className="p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-semibold text-[#47464A]">
                    Pending Host KYC
                  </span>
                  <FileCheck size={17} className="text-[#006E2A]" />
                </div>
                <p className="mt-2 mb-1 text-[26px] font-bold text-[#141D23] tabular-nums">
                  {queues.pendingVerifications ?? 0}
                </p>
                <div className="flex items-center justify-between text-[12px] font-semibold text-[#006E2A]">
                  <span>
                    {queues.overdueVerifications > 0
                      ? `${queues.overdueVerifications} waiting > 48h`
                      : 'Review verification queue'}
                  </span>
                  <ArrowRight size={14} />
                </div>
              </AdminCard>

              <AdminCard
                onClick={() => router.push('/admin/disputes')}
                className="p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-semibold text-[#47464A]">
                    Open Disputes
                  </span>
                  {queues.overdueDisputes > 0 ? (
                    <StatusPill status="OPEN" label={`${queues.overdueDisputes} OVERDUE`} />
                  ) : (
                    <AlertOctagon size={17} className="text-[#BA1A1A]" />
                  )}
                </div>
                <p className="mt-2 mb-1 text-[26px] font-bold text-[#141D23] tabular-nums">
                  {queues.openDisputes ?? 0}
                </p>
                <div className="flex items-center justify-between text-[12px] font-semibold text-[#BA1A1A]">
                  <span>48h SLA arbitration queue</span>
                  <ArrowRight size={14} />
                </div>
              </AdminCard>

              <AdminCard
                onClick={() => router.push('/admin/payments')}
                className="p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-semibold text-[#47464A]">
                    Failed Transactions
                  </span>
                  <CreditCard size={17} className="text-[#141D23]" />
                </div>
                <p className="mt-2 mb-1 text-[26px] font-bold text-[#141D23] tabular-nums">
                  {queues.failedPayments ?? 0}
                </p>
                <div className="flex items-center justify-between text-[12px] font-semibold text-[#141D23]">
                  <span>Inspect payments & settlements</span>
                  <ArrowRight size={14} />
                </div>
              </AdminCard>
            </div>
          </AdminSkyPanel>

          {/* Daily Booking Volume Chart + Active Stations */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <AdminCard className="p-5 lg:col-span-7">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="m-0 text-[16px] font-bold text-[#141D23]">
                    7-Day Booking Activity
                  </h2>
                  <p className="mt-0.5 mb-0 text-[12px] text-[#47464A]">
                    Daily confirmed/completed reservations vs cancellations
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[12px] font-medium">
                  <span className="flex items-center gap-1.5 text-[#141D23]">
                    <span className="size-2.5 rounded-[3px] bg-[#006E2A]" />
                    Active / Done
                  </span>
                  <span className="flex items-center gap-1.5 text-[#BA1A1A]">
                    <span className="size-2.5 rounded-[3px] bg-[#BA1A1A]" />
                    Cancelled
                  </span>
                </div>
              </div>

              <div className="flex h-48 items-end gap-2 sm:gap-4 pt-4">
                {dailySeries.map((pt) => {
                  const compPct = Math.round(((pt.completed || 0) / maxDayVolume) * 100)
                  const cancPct = Math.round(((pt.cancelled || 0) / maxDayVolume) * 100)
                  return (
                    <div key={pt.day} className="flex flex-1 flex-col items-center gap-2">
                      <div className="flex h-36 w-full items-end justify-center gap-1">
                        <div
                          title={`${pt.completed} completed/active`}
                          style={{ height: `${Math.max(pt.completed ? 12 : 4, compPct)}%` }}
                          className="w-full max-w-[20px] rounded-t-[6px] bg-[#006E2A] transition-all"
                        />
                        {pt.cancelled > 0 && (
                          <div
                            title={`${pt.cancelled} cancelled`}
                            style={{ height: `${Math.max(10, cancPct)}%` }}
                            className="w-full max-w-[14px] rounded-t-[6px] bg-[#BA1A1A]"
                          />
                        )}
                      </div>
                      <span className="text-[11px] font-medium text-[#47464A]">{pt.day}</span>
                    </div>
                  )
                })}
              </div>
            </AdminCard>

            <AdminCard className="p-5 lg:col-span-5">
              <div className="mb-3.5 flex items-center justify-between">
                <div>
                  <h2 className="m-0 text-[16px] font-bold text-[#141D23]">
                    Station Status Snapshot
                  </h2>
                  <p className="mt-0.5 mb-0 text-[12px] text-[#47464A]">
                    Live chargers registered on network
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => router.push('/admin/chargers')}
                  className="border-0 bg-transparent text-[12px] font-semibold text-[#006E2A] hover:underline"
                >
                  View all
                </button>
              </div>

              {chargers.length === 0 ? (
                <EmptyState title="No chargers registered" subtitle="Registered host stations will appear here." />
              ) : (
                <div className="flex flex-col gap-2.5">
                  {chargers.slice(0, 4).map((c) => (
                    <div
                      key={c.id}
                      onClick={() => router.push(`/admin/chargers/${c.id}`)}
                      className="flex cursor-pointer items-center justify-between gap-3 rounded-[12px] border border-[#E6EFF8] bg-[#F6FAFF] p-3 transition-colors hover:border-[#006E2A]/30 hover:bg-[#ECF5FE]"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="m-0 truncate text-[13px] font-semibold text-[#141D23]">
                          {c.title}
                        </p>
                        <p className="mt-0.5 mb-0 truncate text-[11px] text-[#47464A]">
                          {c.powerOutputKw} kW • {c.address}
                        </p>
                      </div>
                      <StatusPill status={c.status} />
                    </div>
                  ))}
                </div>
              )}
            </AdminCard>
          </div>

          {/* Recent Audit Activity */}
          <AdminCard className="p-5">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck size={18} className="text-[#006E2A]" />
                <h2 className="m-0 text-[16px] font-bold text-[#141D23]">
                  Recent Governance Audit Trail
                </h2>
              </div>
              <button
                type="button"
                onClick={() => router.push('/admin/audit')}
                className="border-0 bg-transparent text-[12px] font-semibold text-[#006E2A] hover:underline"
              >
                Open full ledger →
              </button>
            </div>

            {recentAudits.length === 0 ? (
              <EmptyState
                title="No audit events logged yet"
                subtitle="Every approval, moderation, refund, or settings change will appear here automatically."
              />
            ) : (
              <div className="flex flex-col divide-y divide-[#E6EFF8]">
                {recentAudits.map((a) => (
                  <div
                    key={a.id}
                    className="flex flex-col gap-1.5 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] font-bold text-[#006E2A]">
                          {a.id}
                        </span>
                        <StatusPill status="INFO" tone="sky" label={a.action} />
                        <span className="text-[13px] font-semibold text-[#141D23]">
                          {a.targetEntity}
                        </span>
                      </div>
                      {a.reason && (
                        <p className="mt-1 mb-0 text-[12px] text-[#47464A]">{a.reason}</p>
                      )}
                    </div>
                    <span className="shrink-0 text-[11px] text-[#47464A]">
                      {formatDateTime(a.timestamp)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </AdminCard>
        </>
      )}
    </div>
  )
}
