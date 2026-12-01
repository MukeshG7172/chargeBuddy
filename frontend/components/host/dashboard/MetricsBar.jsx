'use client'

import { Sprout, TrendingDown, TrendingUp, Zap } from 'lucide-react'
import { PERIODS, formatInr, initialsOf } from './dashboardData'

const card =
  'flex min-h-[196px] flex-col rounded-[12px] bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.05)]'
const chip = 'flex h-5 items-center gap-1 rounded-full px-2 text-[12px] font-medium whitespace-nowrap'
const AVATAR_TONES = ['bg-[#E0E9F2] text-black', 'bg-[#5CFD80] text-[#00732C]', 'bg-black text-white']

function Bars({ values }) {
  if (!values.length) {
    return <p className="mt-3 text-[12px] text-[#47464A]">No settled sessions in this period.</p>
  }
  const max = Math.max(...values, 1)
  // The latest four bars carry the accent colours, as in the design.
  const accents = ['bg-[#5CFD80]', 'bg-[#006E2A]', 'bg-black', 'bg-[#69FF87]']
  return (
    <div className="mt-3 flex h-10 items-end gap-1" aria-hidden="true">
      {values.map((value, index) => {
        const fromEnd = values.length - index
        return (
          <span
            key={index}
            title={formatInr(value, 2)}
            className={`max-w-8 flex-1 rounded-t-[2px] ${fromEnd <= 4 ? accents[4 - fromEnd] : 'bg-[#E6EFF8]'}`}
            style={{ height: `${Math.max(10, (value / max) * 100)}%` }}
          />
        )
      })}
    </div>
  )
}

export default function MetricsBar({ period, onPeriodChange, metrics, wallet, bookings, nextBooking, utilisation, now }) {
  const periodLabel = PERIODS.find((p) => p.key === period)?.label
  const [rupees, paise] = formatInr(metrics?.earnings, 2).split('.')
  const minutesToNext = nextBooking ? Math.round((new Date(nextBooking.startTime) - now) / 60000) : null
  const nextLabel =
    minutesToNext == null
      ? null
      : minutesToNext <= 0
        ? 'Due now'
        : minutesToNext < 60
          ? `Next in ${minutesToNext}m`
          : `Next in ${Math.floor(minutesToNext / 60)}h ${minutesToNext % 60}m`

  return (
    <section aria-label="Performance metrics">
      <div className="mb-3 flex justify-end">
        <div className="flex gap-0.5 rounded-[8px] bg-[#E6EFF8] p-1">
          {PERIODS.map((p) => (
            <button
              key={p.key}
              type="button"
              aria-pressed={period === p.key}
              onClick={() => onPeriodChange(p.key)}
              className={`rounded-[6px] px-3 py-1 text-[12px] ${
                period === p.key ? 'bg-white font-semibold text-[#141D23] shadow-[0_1px_2px_rgba(0,0,0,0.05)]' : 'text-[#47464A]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <article className={card}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[14px] font-normal text-[#47464A]">Total Earnings ({periodLabel})</h2>
            {metrics?.trendPct != null && (
              <span className={`${chip} bg-[#5CFD80] text-[#00732C]`}>
                {metrics.trendPct < 0 ? <TrendingDown size={12} /> : <TrendingUp size={12} />}
                {metrics.trendPct > 0 ? '+' : ''}
                {metrics.trendPct}%
              </span>
            )}
          </div>
          <p className="mt-3 text-[36px] leading-tight font-bold tabular-nums">
            {metrics ? rupees : '—'}
            {metrics && <span className="ml-1 text-[14px] font-normal text-[#47464A]">.{paise}</span>}
          </p>
          <div className="mt-auto flex flex-wrap justify-between gap-x-3 pt-3 text-[12px]">
            <span className="text-[#47464A]">
              Wallet: {wallet ? formatInr(wallet.walletBalance, 2) : '—'}
            </span>
            {wallet?.upiVpa && <span className="truncate text-[#006E2A]">Credited to {wallet.upiVpa}</span>}
          </div>
          {metrics && <Bars values={metrics.bars} />}
          <p className="mt-2 text-[11px] text-[#47464A]">
            All chargers{metrics?.earningsPartial ? ' · latest 20 sessions only' : ''}
          </p>
        </article>

        <article className={card}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[14px] font-normal text-[#47464A]">Energy Shared</h2>
            {metrics?.co2Kg != null && (
              <span className={`${chip} bg-[#E6EFF8] text-[#141D23]`} title="Estimate based on energy delivered">
                <Sprout size={12} className="text-[#006E2A]" />
                {Math.round(metrics.co2Kg).toLocaleString('en-IN')} kg CO₂ Saved
              </span>
            )}
          </div>
          <p className="mt-3 text-[36px] leading-tight font-bold tabular-nums">
            {metrics ? metrics.energyKwh.toLocaleString('en-IN', { maximumFractionDigits: 1 }) : '—'}
            <span className="ml-1 text-[18px] font-normal text-[#47464A]">kWh</span>
          </p>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 rounded-[8px] bg-[#ECF5FE] px-2.5 py-2 text-[12px] text-[#47464A]">
            <span className="flex items-center gap-1">
              <Zap size={14} className="text-[#006E2A]" />
              Avg Session:{' '}
              <b className="text-[#141D23]">{metrics?.avgKwh != null ? `${metrics.avgKwh.toFixed(1)} kWh` : '—'}</b>
            </span>
            <span>{metrics ? metrics.sessions : '—'} {metrics?.sessions === 1 ? 'session' : 'sessions'} hosted</span>
          </div>
          <p className="mt-2 text-[11px] text-[#47464A]">
            {periodLabel} · all chargers{metrics?.energyPartial ? ' · latest 20 sessions only' : ''}
          </p>
        </article>

        <article className={card}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[14px] font-normal text-[#47464A]">Active Bookings</h2>
            {nextLabel && (
              <span className={`${chip} bg-[#5CFD80] text-[#00732C]`}>
                <span className="size-1.5 rounded-full bg-[#006E2A]" />
                {nextLabel}
              </span>
            )}
          </div>
          <p className="mt-3 leading-tight">
            <span className="text-[36px] font-bold tabular-nums">{bookings.length}</span>
            <span className="ml-1 text-[20px] font-semibold">Upcoming Today</span>
          </p>
          <div className="mt-auto flex items-center justify-between gap-3 pt-4">
            <div className="flex">
              {bookings.slice(0, 3).map((b, index) => (
                <span
                  key={b.id}
                  title={b.driverName}
                  className={`flex size-7 items-center justify-center rounded-full text-[11px] font-semibold ${AVATAR_TONES[index]} ${index ? '-ml-2' : ''}`}
                >
                  {initialsOf(b.driverName)}
                </span>
              ))}
            </div>
            <span className="text-[12px] text-[#47464A]" title="Booked share of today's published hours">
              Slot utilization: {utilisation == null ? '—' : `${utilisation}%`}
            </span>
          </div>
        </article>
      </div>
    </section>
  )
}
