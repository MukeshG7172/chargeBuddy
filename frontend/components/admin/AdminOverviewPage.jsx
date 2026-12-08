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
  PlugZap,
  TrendingUp,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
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

const greetingFor = (hour) => {
  if (hour >= 5 && hour < 12) return 'Good morning'
  if (hour >= 12 && hour < 17) return 'Good afternoon'
  if (hour >= 17 && hour < 21) return 'Good evening'
  return 'Good night'
}

export default function AdminOverviewPage() {
  const router = useRouter()
  const { user } = useAuth()
  const [period, setPeriod] = useState('7_DAYS')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const firstName = (user?.fullName || 'Admin').split(' ')[0]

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

  const totalChargers = Math.max(0, data?.totalChargers ?? 0)
  const onlineChargers = Math.max(0, data?.onlineChargers ?? 0)
  const onlinePct = totalChargers > 0 ? Math.min(100, Math.round((onlineChargers / totalChargers) * 100)) : 0
  const fulfillmentRate = Math.min(100, Math.max(0, data?.fulfillmentRate ?? 100))
  const totalUsers = Math.max(0, data?.totalUsers ?? 0)
  const activeAccounts = Math.max(0, data?.activeDriversAndHosts ?? 0)
  const activeUsersPct = totalUsers > 0 ? Math.min(100, Math.round((activeAccounts / totalUsers) * 100)) : 100
  const weekCompletedTotal = dailySeries.reduce((acc, d) => acc + (d.completed || 0), 0)
  const weekCancelledTotal = dailySeries.reduce((acc, d) => acc + (d.cancelled || 0), 0)

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        eyebrow="OPERATIONS COMMAND"
        title={<span suppressHydrationWarning>{greetingFor(new Date().getHours())}, {firstName}</span>}
        subtitle="Live network telemetry, host KYC queues, and charging fulfillment across all ChargeBuddy stations."
        badge={<StatusPill status="AVAILABLE" label="Live Synced" />}
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex rounded-full bg-[#E6EFF8] p-1">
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
                  className={`h-8 rounded-full border-0 px-3.5 text-[12px] font-semibold transition-all ${
                    period === p.key
                      ? 'bg-white text-[#141D23] shadow-[0_1px_3px_rgba(0,0,0,0.08)]'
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
              className="flex h-10 items-center gap-1.5 rounded-full border border-[#DBE4ED] bg-white px-4 text-[12px] font-semibold text-[#141D23] shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-colors hover:bg-[#ECF5FE]"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin text-[#006E2A]' : ''} />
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
          {/* KPI Grid (ChargeBuddy MetricsBar standard) */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <AdminCard className="p-5" glow>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-semibold text-[#47464A]">
                  Active Drivers & Hosts
                </span>
                <div className="flex size-9 items-center justify-center rounded-[11px] bg-[#ECF5FE] text-[#141D23]">
                  <Users size={17} />
                </div>
              </div>
              <div className="mt-3 flex items-baseline justify-between gap-2">
                <p className="m-0 text-[32px] leading-tight font-bold tracking-tight text-[#141D23] tabular-nums">
                  {activeAccounts}
                </p>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F8EE] px-2.5 py-0.5 text-[11px] font-bold text-[#006E2A]">
                  <TrendingUp size={11} />
                  {activeUsersPct}% active
                </span>
              </div>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#ECF5FE]">
                <div
                  className="h-full rounded-full bg-[#00C853] transition-all"
                  style={{ width: `${activeUsersPct}%` }}
                />
              </div>
              <p className="mt-2.5 mb-0 text-[12px] font-medium text-[#47464A]">
                <span className="font-semibold text-[#006E2A]">{data?.verifiedHosts ?? 0} verified hosts</span> · {totalUsers} total accounts
              </p>
            </AdminCard>

            <AdminCard className="p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-semibold text-[#47464A]">
                  Online Charging Stations
                </span>
                <div className="flex size-9 items-center justify-center rounded-[11px] bg-[#E8F8EE] text-[#006E2A]">
                  <Zap size={17} />
                </div>
              </div>
              <div className="mt-3 flex items-baseline justify-between gap-2">
                <p className="m-0 text-[32px] leading-tight font-bold tracking-tight text-[#141D23] tabular-nums">
                  {onlineChargers}{' '}
                  <span className="text-[16px] font-medium text-[#47464A]">
                    / {totalChargers}
                  </span>
                </p>
                <span className="rounded-full bg-[#5CFD80]/35 px-2.5 py-0.5 text-[11px] font-bold text-[#006E2A] tabular-nums">
                  {onlinePct}% online
                </span>
              </div>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#ECF5FE]">
                <div
                  className="h-full rounded-full bg-[#006E2A] transition-all"
                  style={{ width: `${onlinePct}%` }}
                />
              </div>
              <p className="mt-2.5 mb-0 text-[12px] text-[#47464A]">
                Available & actively serving EV drivers
              </p>
            </AdminCard>

            <AdminCard className="p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-semibold text-[#47464A]">
                  Bookings & Fulfillment
                </span>
                <div className="flex size-9 items-center justify-center rounded-[11px] bg-[#ECF5FE] text-[#141D23]">
                  <CalendarCheck size={17} />
                </div>
              </div>
              <div className="mt-3 flex items-baseline justify-between gap-2">
                <p className="m-0 text-[32px] leading-tight font-bold tracking-tight text-[#141D23] tabular-nums">
                  {data?.totalBookings ?? 0}
                </p>
                <span className="rounded-full bg-[#E8F8EE] px-2.5 py-0.5 text-[11px] font-bold text-[#006E2A] tabular-nums">
                  {fulfillmentRate}% fulfilled
                </span>
              </div>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#ECF5FE]">
                <div
                  className="h-full rounded-full bg-[#00C853] transition-all"
                  style={{ width: `${fulfillmentRate}%` }}
                />
              </div>
              <p className="mt-2.5 mb-0 text-[12px] font-medium text-[#47464A]">
                <span className="font-semibold text-[#006E2A]">{data?.completedBookings ?? 0} completed</span> sessions in period
              </p>
            </AdminCard>

            <AdminCard className="p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-semibold text-[#47464A]">
                  Energy Dispensed
                </span>
                <div className="flex size-9 items-center justify-center rounded-[11px] bg-[#ECF5FE] text-[#006E2A]">
                  <Activity size={17} />
                </div>
              </div>
              <p className="mt-3 mb-0 text-[32px] leading-tight font-bold tracking-tight text-[#141D23] tabular-nums">
                {Number(data?.energyDispensedKwh || 0).toLocaleString('en-IN')}{' '}
                <span className="text-[16px] font-medium text-[#47464A]">kWh</span>
              </p>
              <div className="mt-3.5 flex items-center justify-between rounded-[10px] bg-[#ECF5FE] px-3 py-2 text-[12px] text-[#47464A]">
                <span className="flex items-center gap-1.5 font-medium text-[#141D23]">
                  <PlugZap size={14} className="text-[#006E2A]" />
                  Live session telemetry
                </span>
                <span className="font-semibold text-[#006E2A]">Synced</span>
              </div>
            </AdminCard>

            <AdminCard className="p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-semibold text-[#47464A]">
                  Gross Platform Value
                </span>
                <div className="flex size-9 items-center justify-center rounded-[11px] bg-[#E8F8EE] text-[#006E2A]">
                  <CreditCard size={17} />
                </div>
              </div>
              <div className="mt-3 flex items-baseline justify-between gap-2">
                <p className="m-0 text-[32px] leading-tight font-bold tracking-tight text-[#141D23] tabular-nums">
                  {formatRupees(data?.grossPlatformValue)}
                </p>
                <span className="rounded-full bg-[#5CFD80] px-2.5 py-0.5 text-[11px] font-bold text-[#00732C]">
                  {data?.commissionPct ?? 12}% fee
                </span>
              </div>
              <div className="mt-3.5 flex items-center justify-between rounded-[10px] bg-[#E8F8EE]/80 px-3 py-2 text-[12px]">
                <span className="font-medium text-[#47464A]">Net Platform Revenue</span>
                <span className="font-bold text-[#006E2A] tabular-nums">{formatRupees(data?.platformFee)}</span>
              </div>
            </AdminCard>

            <AdminCard className="p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-semibold text-[#47464A]">
                  CO₂ Emissions Abated
                </span>
                <div className="flex size-9 items-center justify-center rounded-[11px] bg-[#E8F8EE] text-[#006E2A]">
                  <Leaf size={17} />
                </div>
              </div>
              <p className="mt-3 mb-0 text-[32px] leading-tight font-bold tracking-tight text-[#006E2A] tabular-nums">
                {Number(data?.co2SavedKg || 0).toLocaleString('en-IN')}{' '}
                <span className="text-[16px] font-medium text-[#47464A]">kg</span>
              </p>
              <div className="mt-3.5 flex items-center justify-between rounded-[10px] bg-[#E8F8EE]/80 px-3 py-2 text-[12px]">
                <span className="font-medium text-[#006E2A]">Verified clean grid offset</span>
                <Leaf size={13} className="text-[#006E2A]" />
              </div>
            </AdminCard>
          </div>

          {/* Operational Action Queues */}
          <AdminSkyPanel className="p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="m-0 text-[11px] font-bold tracking-[0.08em] text-[#006E2A] uppercase">
                  Operational Work Queues
                </p>
                <h2 className="mt-0.5 mb-0 text-[18px] font-bold tracking-[-0.02em] text-[#141D23]">
                  Items Requiring Governance Attention
                </h2>
              </div>
              <button
                type="button"
                onClick={() => router.push('/admin/audit')}
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#DBE4ED] bg-white px-3 text-[12px] font-semibold text-[#141D23] hover:bg-[#ECF5FE]"
              >
                <ShieldCheck size={14} className="text-[#006E2A]" />
                View Audit Log
              </button>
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
                  <span className="flex size-8 items-center justify-center rounded-[10px] bg-[#E8F8EE] text-[#006E2A]">
                    <FileCheck size={16} />
                  </span>
                </div>
                <p className="mt-2.5 mb-1.5 text-[28px] font-bold text-[#141D23] tabular-nums">
                  {queues.pendingVerifications ?? 0}
                </p>
                <div className="flex items-center justify-between text-[12px] font-semibold text-[#006E2A]">
                  <span>
                    {queues.overdueVerifications > 0
                      ? `${queues.overdueVerifications} waiting > 48h`
                      : 'Review verification queue'}
                  </span>
                  <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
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
                    <span className="flex size-8 items-center justify-center rounded-[10px] bg-[#FFDAD6]/70 text-[#BA1A1A]">
                      <AlertOctagon size={16} />
                    </span>
                  )}
                </div>
                <p className="mt-2.5 mb-1.5 text-[28px] font-bold text-[#141D23] tabular-nums">
                  {queues.openDisputes ?? 0}
                </p>
                <div className="flex items-center justify-between text-[12px] font-semibold text-[#BA1A1A]">
                  <span>48h SLA arbitration queue</span>
                  <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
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
                  <span className="flex size-8 items-center justify-center rounded-[10px] bg-[#ECF5FE] text-[#141D23]">
                    <CreditCard size={16} />
                  </span>
                </div>
                <p className="mt-2.5 mb-1.5 text-[28px] font-bold text-[#141D23] tabular-nums">
                  {queues.failedPayments ?? 0}
                </p>
                <div className="flex items-center justify-between text-[12px] font-semibold text-[#141D23]">
                  <span>Inspect payments & settlements</span>
                  <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
                </div>
              </AdminCard>
            </div>
          </AdminSkyPanel>

          {/* Daily Booking Volume Chart + Active Stations */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <AdminCard className="p-5 sm:p-6 lg:col-span-7">
              <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="m-0 text-[17px] font-bold tracking-[-0.02em] text-[#141D23]">
                    7-Day Booking Activity
                  </h2>
                  <p className="mt-0.5 mb-0 text-[12px] text-[#47464A]">
                    Daily confirmed & completed sessions vs cancellations
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F8EE] px-2.5 py-1 text-[#006E2A] tabular-nums">
                    <span className="size-2 rounded-full bg-[#00C853]" />
                    {weekCompletedTotal} Active / Done
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFDAD6]/70 px-2.5 py-1 text-[#BA1A1A] tabular-nums">
                    <span className="size-2 rounded-full bg-[#BA1A1A]" />
                    {weekCancelledTotal} Cancelled
                  </span>
                </div>
              </div>

              <div className="relative mt-2 pt-4">
                {/* Horizontal gridlines */}
                <div className="pointer-events-none absolute inset-x-0 top-4 bottom-7 flex flex-col justify-between">
                  {[0, 1, 2].map((idx) => (
                    <div key={idx} className="border-b border-dashed border-[#E6EFF8]" />
                  ))}
                </div>

                <div className="relative flex h-48 items-end gap-2 sm:gap-4">
                  {dailySeries.map((pt) => {
                    const comp = pt.completed || 0
                    const canc = pt.cancelled || 0
                    const compPct = Math.round((comp / maxDayVolume) * 100)
                    const cancPct = Math.round((canc / maxDayVolume) * 100)
                    return (
                      <div key={pt.day} className="group flex flex-1 flex-col items-center gap-2">
                        <span className="rounded-full bg-[#0F0F11] px-1.5 py-0.5 text-[10px] font-bold text-white opacity-0 transition-opacity group-hover:opacity-100 tabular-nums">
                          {comp + canc}
                        </span>
                        <div className="flex h-34 w-full items-end justify-center gap-1">
                          <div
                            title={`${pt.day}: ${comp} completed/active`}
                            style={{ height: `${Math.max(comp ? 12 : 4, compPct)}%` }}
                            className="w-full max-w-[22px] rounded-t-[7px] bg-gradient-to-t from-[#006E2A] to-[#00C853] shadow-[0_2px_8px_rgba(0,200,83,0.22)] transition-all group-hover:brightness-105"
                          />
                          {canc > 0 && (
                            <div
                              title={`${pt.day}: ${canc} cancelled`}
                              style={{ height: `${Math.max(10, cancPct)}%` }}
                              className="w-full max-w-[14px] rounded-t-[7px] bg-[#BA1A1A]"
                            />
                          )}
                        </div>
                        <span className="text-[11px] font-semibold text-[#47464A]">{pt.day}</span>
                      </div>
                    )
                  })}
                </div>
              </div>
            </AdminCard>

            <AdminCard className="p-5 sm:p-6 lg:col-span-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="m-0 text-[17px] font-bold tracking-[-0.02em] text-[#141D23]">
                    Station Status Snapshot
                  </h2>
                  <p className="mt-0.5 mb-0 text-[12px] text-[#47464A]">
                    Live chargers registered on network
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => router.push('/admin/chargers')}
                  className="inline-flex h-8 items-center gap-1 rounded-full bg-[#ECF5FE] px-3 text-[12px] font-semibold text-[#006E2A] hover:bg-[#E8F8EE]"
                >
                  View all <ArrowRight size={12} />
                </button>
              </div>

              {chargers.length === 0 ? (
                <EmptyState title="No chargers registered" subtitle="Registered host stations will appear here." />
              ) : (
                <div className="flex flex-col gap-2.5">
                  {chargers.slice(0, 4).map((c) => {
                    const isOnline = c.status === 'AVAILABLE' || c.status === 'BUSY'
                    return (
                      <div
                        key={c.id}
                        onClick={() => router.push(`/admin/chargers/${c.id}`)}
                        className="flex cursor-pointer items-center justify-between gap-3 rounded-[14px] border border-[#E6EFF8] bg-[#F6FAFF]/85 p-3 transition-all hover:border-[#00C853]/45 hover:bg-[#ECF5FE]/70"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <span
                            className={`flex size-9 shrink-0 items-center justify-center rounded-[10px] ${
                              isOnline ? 'bg-[#E8F8EE] text-[#006E2A]' : 'bg-[#F1F5F9] text-[#47464A]'
                            }`}
                          >
                            <PlugZap size={16} />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="m-0 truncate text-[13px] font-bold text-[#141D23]">
                              {c.title}
                            </p>
                            <p className="mt-0.5 mb-0 truncate text-[11px] text-[#47464A]">
                              <span className="font-semibold text-[#141D23]">{c.powerOutputKw} kW</span> · {c.address}
                            </p>
                          </div>
                        </div>
                        <StatusPill status={c.status} />
                      </div>
                    )
                  })}
                </div>
              )}
            </AdminCard>
          </div>

          {/* Recent Audit Activity */}
          <AdminCard className="p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex size-8 items-center justify-center rounded-[10px] bg-[#E8F8EE] text-[#006E2A]">
                  <ShieldCheck size={17} />
                </span>
                <div>
                  <h2 className="m-0 text-[17px] font-bold tracking-[-0.02em] text-[#141D23]">
                    Recent Governance Audit Trail
                  </h2>
                  <p className="m-0 text-[12px] text-[#47464A]">
                    Latest tamper-evident actions persisted to PostgreSQL
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => router.push('/admin/audit')}
                className="inline-flex h-8 items-center gap-1 rounded-full bg-[#ECF5FE] px-3 text-[12px] font-semibold text-[#006E2A] hover:bg-[#E8F8EE]"
              >
                Open full ledger <ArrowRight size={12} />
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
                    className="flex flex-col gap-1.5 rounded-[10px] px-2 py-3 transition-colors hover:bg-[#F6FAFF] sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="size-2 shrink-0 rounded-full bg-[#00C853]" aria-hidden="true" />
                        <span className="rounded-[6px] bg-[#ECF5FE] px-2 py-0.5 font-mono text-[11px] font-bold text-[#006E2A]">
                          {a.id}
                        </span>
                        <StatusPill status="INFO" tone="sky" label={a.action} />
                        <span className="text-[13px] font-semibold text-[#141D23]">
                          {a.targetEntity}
                        </span>
                      </div>
                      {a.reason && (
                        <p className="mt-1 mb-0 pl-4 text-[12px] text-[#47464A]">{a.reason}</p>
                      )}
                    </div>
                    <span className="shrink-0 pl-4 text-[11px] font-medium text-[#47464A] sm:pl-0">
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
