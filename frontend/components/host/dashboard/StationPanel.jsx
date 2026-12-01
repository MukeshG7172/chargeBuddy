'use client'

import Link from 'next/link'
import { Clock, IndianRupee, KeyRound, Loader2, PlugZap, Wrench } from 'lucide-react'
import { STATUS_META, formatInr } from './dashboardData'

const TOGGLE_OPTIONS = ['AVAILABLE', 'OFFLINE', 'MAINTENANCE']
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const action =
  'flex h-7 items-center gap-1.5 rounded-[8px] bg-[#E6EFF8] px-2.5 text-[12px] text-[#141D23] no-underline hover:bg-[#E0E9F2]'

function Tile({ label, value, note, noteClass = 'text-[#47464A]' }) {
  return (
    <div className="rounded-[8px] bg-white px-3.5 py-3 shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
      <p className="text-[12px] text-[#47464A]">{label}</p>
      <p className="mt-1 font-mono text-[22px] font-bold tabular-nums">{value}</p>
      <p className={`mt-1 text-[12px] ${noteClass}`}>{note}</p>
    </div>
  )
}

function hoursFor(list, day, startKey, endKey) {
  return (list || [])
    .filter((item) => item.dayOfWeek == null || item.dayOfWeek === day)
    .map((item) => `${String(item[startKey]).slice(0, 5)}–${String(item[endKey]).slice(0, 5)}`)
}

export default function StationPanel({ charger, telemetry, syncedAt, now, pendingStatus, onRequestStatus }) {
  const status = STATUS_META[charger.status] || STATUS_META.OFFLINE
  const session =
    telemetry?.chargerId === charger.id && ['STARTED', 'PAUSED'].includes(telemetry?.sessionStatus)
      ? telemetry
      : null
  const hourly = charger.pricingModel === 'PER_HOUR' || charger.pricePerKwh == null
  const tariff = hourly ? charger.pricePerHour : charger.pricePerKwh
  const installed = charger.createdAt
    ? new Date(charger.createdAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
    : null
  const secondsAgo = syncedAt ? Math.max(0, Math.round((now - syncedAt) / 1000)) : null

  return (
    <section aria-label="Station control" className="rounded-[12px] bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
      <div className="grid gap-6 lg:grid-cols-[160px_minmax(0,1fr)_minmax(0,588px)]">
        {/* Charger artwork */}
        <div
          className="hidden h-44 w-40 flex-col items-center rounded-[12px] bg-[#E0E9F2] px-5 pt-5 pb-4 shadow-[inset_0_2px_4px_rgba(0,0,0,0.05)] lg:flex"
          aria-hidden="true"
        >
          <div className="mb-3 flex w-full items-center justify-between">
            <span className="font-mono text-[11px] text-[#47464A]">CB-PRO</span>
            <span className={`size-2.5 rounded-full ${status.dot}`} />
          </div>
          <div className="flex size-24 flex-col items-center justify-center rounded-[8px] bg-[#1B1B1D] shadow-[0_4px_6px_rgba(0,0,0,0.1)]">
            <span className="flex size-14 items-center justify-center rounded-full bg-white/10 text-[#69FF87]">
              <PlugZap size={26} />
            </span>
            <span className="mt-2 flex gap-1">
              {[0, 1, 2].map((i) => (
                <span key={i} className="size-1 rounded-full bg-[#006E2A]" />
              ))}
            </span>
          </div>
          <span className="mt-auto flex h-3 w-32 items-center justify-center rounded-full bg-[#DBE4ED]">
            <span className="h-1 w-8 rounded-full bg-[#69FF87]" />
          </span>
        </div>

        {/* Details and controls */}
        <div className="flex min-w-0 flex-col items-start">
          <span className={`flex h-5 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-medium ${status.tone}`}>
            <span className={`size-2 rounded-full ${status.dot}`} />
            {status.headline}
          </span>
          <h2 className="mt-3 text-[24px] leading-[1.35] font-semibold break-words">{charger.title}</h2>
          <p className="text-[14px] text-[#47464A]">
            <b className="text-[#141D23]">{charger.powerOutputKw ?? '—'} kW</b>
            {charger.connectorType && ` • ${String(charger.connectorType).replace(/_/g, ' ')}`}
          </p>
          <p className="mt-1 text-[12px] text-[#47464A]/80">
            {installed && `Listed ${installed} • `}
            <span title={charger.id}>Station ID #{String(charger.id).slice(0, 8).toUpperCase()}</span>
          </p>

          <div
            role="radiogroup"
            aria-label="Charger status"
            className="mt-4 flex flex-wrap gap-0.5 rounded-[8px] bg-[#E6EFF8] p-1"
          >
            {TOGGLE_OPTIONS.map((option) => {
              const selected = charger.status === option
              return (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={Boolean(pendingStatus) || selected}
                  onClick={() => onRequestStatus(option)}
                  className={`flex h-7 items-center gap-1.5 rounded-[6px] px-3 text-[11px] font-semibold disabled:cursor-default ${
                    selected ? `${STATUS_META[option].tone} shadow-[0_1px_2px_rgba(0,0,0,0.05)]` : 'text-[#47464A] hover:bg-white'
                  }`}
                >
                  {pendingStatus === option && <Loader2 size={12} className="animate-spin" />}
                  {option}
                </button>
              )
            })}
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            <Link href={`/host/chargers/${charger.id}/availability`} className={action}>
              <Clock size={14} /> Quiet Hours
            </Link>
            <Link href={`/host/chargers/${charger.id}/setup`} className={action}>
              <IndianRupee size={14} /> Update Tariff
            </Link>
            <button
              type="button"
              disabled={Boolean(pendingStatus) || charger.status === 'MAINTENANCE'}
              onClick={() => onRequestStatus('MAINTENANCE')}
              className="flex h-7 items-center gap-1.5 rounded-[8px] bg-[#ECF5FE] px-2.5 text-[12px] text-[#47464A] disabled:cursor-default disabled:opacity-60"
            >
              <Wrench size={14} /> Maintenance
            </button>
          </div>
        </div>

        {/* Telemetry */}
        <div className="flex min-w-0 flex-col rounded-[12px] bg-[#ECF5FE] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="m-0 text-[13px] font-semibold tracking-[0.4px] text-[#47464A]">LIVE STATION TELEMETRY</h3>
            <span className="flex items-center gap-1.5 font-mono text-[12px] text-[#006E2A]">
              <span className="size-1.5 rounded-full bg-[#006E2A]" />
              {secondsAgo == null ? 'Not synced' : `Synced: ${secondsAgo}s ago`}
            </span>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <Tile
              label="Grid Voltage"
              value={session?.voltageV != null ? `${Math.round(session.voltageV)} V` : '— V'}
              note={session ? 'From active session' : 'No active session'}
              noteClass={session ? 'text-[#006E2A]' : undefined}
            />
            <Tile
              label="Current Load"
              value={`${Number(session?.currentPowerKw || 0).toFixed(1)} kW`}
              note={
                session
                  ? `${Number(session.energyDeliveredKwh || 0).toFixed(1)} kWh · ${session.sessionStatus}`
                  : 'Idle standby'
              }
            />
            <Tile
              label="Unit Tariff"
              value={tariff != null ? formatInr(tariff, 2) : '—'}
              note={hourly ? 'per hour' : 'per kWh'}
            />
          </div>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-5 text-[12px] text-[#47464A]">
            <span className="flex min-w-0 items-center gap-1.5">
              <KeyRound size={14} className="shrink-0 text-[#006E2A]" />
              <span className="truncate" title={charger.accessInstructions || ''}>
                Access: <b className="text-[#141D23]">{charger.accessInstructions || 'No instructions added'}</b>
              </span>
            </span>
            <Link href={`/host/chargers/${charger.id}`} className="font-semibold text-[#141D23] no-underline">
              Station Settings →
            </Link>
          </div>
        </div>
      </div>

      <div className="mt-5 border-0 border-t border-solid border-[#E6EFF8] pt-4">
        <p className="text-[12px] text-[#47464A]">{charger.address}</p>
        <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
          {DAYS.map((label, index) => {
            const open = hoursFor(charger.availabilitySlots, index + 1, 'startTime', 'endTime')
            const quiet = hoursFor(charger.quietHours, index + 1, 'quietStart', 'quietEnd')
            return (
              <div key={label} className="rounded-[8px] bg-[#F6FAFF] px-3 py-2 text-[11px]">
                <dt className="font-semibold">{label}</dt>
                <dd className="m-0 text-[#006E2A]">{open.join(', ') || 'No hours set'}</dd>
                {quiet.length > 0 && <dd className="m-0 text-[#47464A]">Quiet {quiet.join(', ')}</dd>}
              </div>
            )
          })}
        </dl>
      </div>
    </section>
  )
}
