'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Moon, Pencil, PlugZap, Plus } from 'lucide-react'
import { getHostChargers, updateChargerStatus } from '@/lib/api'
import useApi from '@/components/common/useApi'
import EmptyState from '@/components/common/EmptyState'
import ErrorState from '@/components/common/ErrorState'
import {
  Badge,
  PageHeader,
  Pills,
  Sheet,
  Skeleton,
  Spinner,
  card,
  cx,
  inset,
  primaryButton,
  secondaryButton,
} from '@/components/common/ui'
import ChargerFormModal from '@/components/host/ChargerFormModal'
import { ALL_DAYS, CONNECTORS } from '@/components/host/charger-setup/setupRules'
import { formatInr } from '@/components/host/dashboard/dashboardData'

const STATUS_OPTIONS = [
  { value: 'AVAILABLE', label: 'Available' },
  { value: 'OFFLINE', label: 'Offline' },
  { value: 'MAINTENANCE', label: 'Maintenance' },
]

const STATUS_BADGE = {
  AVAILABLE: { tone: 'green', label: 'Live' },
  BUSY: { tone: 'green', label: 'Charging' },
  OFFLINE: { tone: 'slate', label: 'Offline' },
  MAINTENANCE: { tone: 'amber', label: 'Maintenance' },
}

function quietSummary(quietHours = []) {
  if (!quietHours.length) return 'No quiet hours'
  const windows = new Set(quietHours.map((q) => `${q.quietStart}–${q.quietEnd}`))
  if (windows.size > 1) return 'Quiet hours vary by day'
  const days = ALL_DAYS.filter((d) => quietHours.some((q) => Number(q.dayOfWeek) === d.id))
  const dayText = days.length === 7 ? 'every day' : days.map((d) => d.short).join(', ')
  return `Quiet ${[...windows][0]} · ${dayText}`
}

function ChargerCard({ charger, pending, onStatus, onEdit }) {
  const badge = STATUS_BADGE[charger.status] || { tone: 'slate', label: charger.status }
  const perHour = charger.pricingModel === 'PER_HOUR'
  const connector = CONNECTORS.find((c) => c.value === charger.connectorType)?.label || charger.connectorType
  const quietText = quietSummary(charger.quietHours)

  return (
    <article className={cx(card, 'flex h-full min-w-0 flex-col gap-4 p-5')}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[17px] font-bold" title={charger.title}>
            {charger.title}
          </h2>
          <p
            className="mt-1 line-clamp-2 min-h-[38px] text-[13px] leading-[19px] break-words text-[#6B7280]"
            title={charger.address}
          >
            {charger.address}
          </p>
        </div>
        <Badge tone={badge.tone}>
          {badge.tone === 'green' && <span className="size-1.5 rounded-full bg-[#00C853]" />}
          {badge.label}
        </Badge>
      </div>

      <dl className={cx(inset, 'grid grid-cols-3 gap-2 text-[12px] text-[#6B7280]')}>
        <div className="min-w-0">
          <dt>Connector</dt>
          <dd className="mt-1 truncate text-[13px] font-semibold text-[#111111]" title={connector}>
            {connector}
          </dd>
        </div>
        <div className="min-w-0">
          <dt>Power</dt>
          <dd className="cb-num mt-1 truncate text-[14px] font-semibold text-[#111111]">{charger.powerOutputKw} kW</dd>
        </div>
        <div className="min-w-0">
          <dt>Rate</dt>
          <dd className="cb-num mt-1 truncate text-[14px] font-semibold text-[#111111]">
            {formatInr(perHour ? charger.pricePerHour : charger.pricePerKwh, 2)}
            <span className="text-[11px] text-[#6B7280]">{perHour ? '/hr' : '/kWh'}</span>
          </dd>
        </div>
      </dl>

      <p className="flex items-center gap-2 text-[13px] text-[#6B7280]" title={quietText}>
        <Moon size={14} aria-hidden="true" className="shrink-0" />
        <span className="min-w-0 truncate">{quietText}</span>
      </p>

      <div className="mt-auto flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <p className="flex items-center gap-2 text-[12px] font-semibold text-[#6B7280]">
            Live status {pending && <Spinner />}
          </p>
          <Pills
            label={`Status of ${charger.title}`}
            options={STATUS_OPTIONS}
            value={charger.status}
            disabled={pending}
            onChange={(status) => status !== charger.status && onStatus(charger, status)}
          />
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => onEdit(charger)}
            className={cx(primaryButton, 'w-full px-2.5 text-[13px] whitespace-nowrap')}
          >
            <Pencil size={14} aria-hidden="true" /> Edit
          </button>
          <Link
            href={`/host/chargers/${charger.id}/availability`}
            className={cx(secondaryButton, 'w-full px-2.5 text-[13px] whitespace-nowrap')}
          >
            Availability
          </Link>
          <Link
            href={`/host/chargers/${charger.id}`}
            className={cx(secondaryButton, 'w-full px-2.5 text-[13px] whitespace-nowrap')}
          >
            Settings
          </Link>
        </div>
      </div>
    </article>
  )
}

export default function HostChargersView({ onShowToast }) {
  const { data, setData, error, loading, reload } = useApi(getHostChargers)
  const [pending, setPending] = useState({})
  const [confirm, setConfirm] = useState(null) // { charger, status }
  const [form, setForm] = useState(null) // { charger } while open
  const chargers = data || []

  const applyStatus = async (charger, status) => {
    setConfirm(null)
    setPending((current) => ({ ...current, [charger.id]: true }))
    try {
      const updated = await updateChargerStatus(charger.id, status)
      setData((list) => list.map((c) => (c.id === charger.id ? { ...c, status: updated?.status || status } : c)))
      onShowToast?.(`${charger.title} is now ${updated?.status || status}.`, 'success')
    } catch (err) {
      onShowToast?.(err.message || 'Could not update the status.', 'error')
    } finally {
      setPending((current) => ({ ...current, [charger.id]: false }))
    }
  }

  // Leaving AVAILABLE hides the listing, so ask first.
  const requestStatus = (charger, status) =>
    status === 'AVAILABLE' ? applyStatus(charger, status) : setConfirm({ charger, status })

  const handleSaved = (saved, edited) => {
    setForm(null)
    onShowToast?.(`${saved?.title || 'Charger'} ${edited ? 'updated' : 'added'}.`, 'success')
    reload()
  }

  return (
    <>
      <PageHeader title="My chargers" description="Set live status, pricing and quiet hours.">
        <button type="button" onClick={() => setForm({ charger: null })} className={primaryButton}>
          <Plus size={16} aria-hidden="true" /> Add charger
        </button>
      </PageHeader>

      {error && <ErrorState title="Could not load your chargers" error={error} onRetry={reload} retrying={loading} />}

      {!data && loading ? (
        <Skeleton rows={3} className="h-56" />
      ) : data && chargers.length === 0 ? (
        <EmptyState
          icon={PlugZap}
          title="No chargers yet"
          description="Add your first charger so nearby drivers can book it."
          actionLabel="Add charger"
          onAction={() => setForm({ charger: null })}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {chargers.map((charger) => (
            <ChargerCard
              key={charger.id}
              charger={charger}
              pending={Boolean(pending[charger.id])}
              onStatus={requestStatus}
              onEdit={(target) => setForm({ charger: target })}
            />
          ))}
        </div>
      )}

      {form && <ChargerFormModal charger={form.charger} onClose={() => setForm(null)} onSaved={handleSaved} />}

      {confirm && (
        <Sheet title={`Set to ${confirm.status.toLowerCase()}?`} onClose={() => setConfirm(null)}>
          <p className="text-[14px] text-[#6B7280]">
            {confirm.charger.title} will be hidden from nearby drivers. Existing bookings are not cancelled.
          </p>
          <div className="mt-5 flex flex-col gap-2.5">
            <button type="button" onClick={() => applyStatus(confirm.charger, confirm.status)} className={cx(primaryButton, 'w-full')}>
              Confirm
            </button>
            <button type="button" onClick={() => setConfirm(null)} className={cx(secondaryButton, 'w-full')}>
              Keep current status
            </button>
          </div>
        </Sheet>
      )}
    </>
  )
}
