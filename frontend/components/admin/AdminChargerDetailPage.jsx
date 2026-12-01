'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Ban, CheckCircle2, MapPin, Wrench, Zap } from 'lucide-react'
import { apiGet, apiRequest } from '@/lib/api'
import {
  AdminCard,
  AdminPageHeader,
  AdminSkyPanel,
  CONNECTOR_LABELS,
  ErrorState,
  LoadingState,
  ModalShell,
  StatusPill,
  formatDateTime,
  formatRupees,
} from '@/components/admin/adminShared'

export default function AdminChargerDetailPage({ chargerId, onShowToast }) {
  const router = useRouter()
  const [charger, setCharger] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [targetStatus, setTargetStatus] = useState(null) // 'OFFLINE' | 'MAINTENANCE' | 'AVAILABLE'
  const [reason, setReason] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const loadDetail = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await apiGet(`/admin/chargers/${chargerId}`)
      setCharger(res?.data || res)
    } catch (err) {
      setError(err.message || 'Unable to load charger details')
    } finally {
      setLoading(false)
    }
  }, [chargerId])

  useEffect(() => {
    loadDetail()
  }, [loadDetail])

  const submitStatusChange = async () => {
    if (!targetStatus) return
    setSubmitting(true)
    try {
      const res = await apiRequest(`/admin/chargers/${chargerId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: targetStatus, reason: reason.trim() || 'Administrative moderation' }),
      })
      const updated = res?.data || res
      setCharger(updated)
      setTargetStatus(null)
      setReason('')
      if (onShowToast) {
        onShowToast({
          type: 'success',
          message: `Station status changed to ${targetStatus}`,
          auditId: updated?.auditId,
        })
      }
    } catch (err) {
      if (onShowToast) onShowToast({ type: 'error', message: err.message })
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <LoadingState label="Loading charger telemetry and bookings…" />
  if (error || !charger) return <ErrorState message={error} onRetry={loadDetail} />

  const isOffline = charger.status === 'OFFLINE' || charger.status === 'MAINTENANCE'

  return (
    <div className="flex flex-col gap-5">
      <button
        type="button"
        onClick={() => router.push('/admin/chargers')}
        className="inline-flex w-fit items-center gap-1.5 border-0 bg-transparent p-0 text-[13px] font-semibold text-[#47464A] hover:text-[#141D23]"
      >
        <ArrowLeft size={16} /> Back to Charger Registry
      </button>

      <AdminPageHeader
        eyebrow={`STATION • ${charger.id}`}
        title={charger.name}
        subtitle={`Hosted by ${charger.hostName} (${charger.hostEmail})`}
        badge={<StatusPill status={charger.status} />}
        actions={
          <div className="flex flex-wrap gap-2">
            {isOffline ? (
              <button
                type="button"
                onClick={() => {
                  setReason('Station cleared safety checks and restored to public grid map')
                  setTargetStatus('AVAILABLE')
                }}
                className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border-0 bg-[#00C853] px-4 text-[13px] font-bold text-[#141D23]"
              >
                <CheckCircle2 size={15} /> Activate Station
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setReason('Scheduled maintenance or host hardware inspection')
                    setTargetStatus('MAINTENANCE')
                  }}
                  className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-[#DBE4ED] bg-white px-4 text-[13px] font-semibold text-[#141D23] hover:bg-[#ECF5FE]"
                >
                  <Wrench size={14} /> Set Maintenance
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setReason('Safety or compliance hold — taken offline by administrator')
                    setTargetStatus('OFFLINE')
                  }}
                  className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-[#BA1A1A]/20 bg-[#FFDAD6]/50 px-4 text-[13px] font-semibold text-[#BA1A1A]"
                >
                  <Ban size={14} /> Take Offline
                </button>
              </>
            )}
          </div>
        }
      />

      <AdminCard className="p-5" glow>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <AdminSkyPanel className="p-3.5">
            <p className="m-0 text-[11px] font-semibold text-[#47464A] uppercase">Power Output</p>
            <p className="mt-1 mb-0 text-[16px] font-bold text-[#141D23]">
              {charger.powerOutputKw ?? charger.powerKw} kW {CONNECTOR_LABELS[charger.connector] || charger.connector}
            </p>
          </AdminSkyPanel>
          <AdminSkyPanel className="p-3.5">
            <p className="m-0 text-[11px] font-semibold text-[#47464A] uppercase">Energy Tariff</p>
            <p className="mt-1 mb-0 text-[16px] font-bold text-[#141D23]">
              {charger.pricePerKwh != null
                ? `${formatRupees(charger.pricePerKwh)} / kWh`
                : charger.pricePerHour != null
                ? `${formatRupees(charger.pricePerHour)} / hr`
                : '—'}
            </p>
          </AdminSkyPanel>
          <AdminSkyPanel className="p-3.5">
            <p className="m-0 text-[11px] font-semibold text-[#47464A] uppercase">Total Bookings</p>
            <p className="mt-1 mb-0 text-[16px] font-bold text-[#141D23] tabular-nums">
              {charger.bookingsCount ?? 0}
            </p>
          </AdminSkyPanel>
          <AdminSkyPanel className="p-3.5">
            <p className="m-0 text-[11px] font-semibold text-[#47464A] uppercase">Coordinates</p>
            <p className="mt-1 mb-0 font-mono text-[13px] font-bold text-[#141D23]">
              {Number(charger.latitude).toFixed(4)}, {Number(charger.longitude).toFixed(4)}
            </p>
          </AdminSkyPanel>
        </div>

        <div className="mt-4 rounded-[12px] border border-[#E6EFF8] bg-[#F6FAFF] p-4">
          <p className="m-0 flex items-center gap-1.5 text-[11px] font-semibold text-[#47464A] uppercase">
            <MapPin size={13} className="text-[#006E2A]" /> Address & Access Instructions
          </p>
          <p className="mt-1 mb-0 text-[14px] font-medium text-[#141D23]">{charger.address}</p>
          {charger.accessInstructions && (
            <p className="mt-1.5 mb-0 text-[12px] text-[#47464A]">{charger.accessInstructions}</p>
          )}
        </div>
      </AdminCard>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <AdminCard className="p-5">
          <h2 className="m-0 text-[16px] font-bold text-[#141D23]">
            Station Bookings ({(charger.bookings || []).length})
          </h2>
          <div className="mt-3 flex flex-col gap-2.5">
            {(charger.bookings || []).length === 0 ? (
              <p className="m-0 text-[13px] text-[#47464A]">No reservations recorded for this charger.</p>
            ) : (
              charger.bookings.map((b) => (
                <div
                  key={b.id}
                  onClick={() => router.push(`/admin/bookings/${b.id}`)}
                  className="flex cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#E6EFF8] bg-[#F6FAFF] p-3 hover:bg-[#ECF5FE]"
                >
                  <div>
                    <p className="m-0 text-[13px] font-semibold text-[#141D23]">{b.driverName}</p>
                    <p className="mt-0.5 mb-0 text-[11px] text-[#47464A]">{formatDateTime(b.startTime)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-[#141D23] tabular-nums">{formatRupees(b.amount)}</span>
                    <StatusPill status={b.status} />
                  </div>
                </div>
              ))
            )}
          </div>
        </AdminCard>

        <AdminCard className="p-5">
          <h2 className="m-0 text-[16px] font-bold text-[#141D23]">Moderation Audit Log</h2>
          <div className="mt-3 flex flex-col gap-2.5">
            {(charger.audits || []).length === 0 ? (
              <p className="m-0 text-[13px] text-[#47464A]">No moderation events recorded for this charger.</p>
            ) : (
              charger.audits.map((a) => (
                <div key={a.id} className="rounded-[10px] border border-[#E6EFF8] bg-[#F6FAFF] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold text-[#006E2A]">{a.action}</span>
                    <span className="text-[11px] text-[#47464A]">{formatDateTime(a.timestamp)}</span>
                  </div>
                  <p className="mt-1 mb-0 text-[12px] text-[#141D23]">{a.reason}</p>
                </div>
              ))
            )}
          </div>
        </AdminCard>
      </div>

      <ModalShell
        open={Boolean(targetStatus)}
        title={`Change Charger Status to ${targetStatus}`}
        subtitle="Updates station visibility on the driver map and logs an immutable audit event."
        onClose={() => setTargetStatus(null)}
        footer={
          <>
            <button
              type="button"
              onClick={() => setTargetStatus(null)}
              className="h-10 rounded-[10px] border border-[#DBE4ED] bg-white px-4 text-[13px] font-semibold text-[#141D23]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={submitting || reason.trim().length < 5}
              onClick={submitStatusChange}
              className="h-10 rounded-[10px] border-0 bg-[#1B1B1D] px-5 text-[13px] font-semibold text-white"
            >
              {submitting ? 'Updating…' : 'Confirm Status Change'}
            </button>
          </>
        }
      >
        <label className="text-[12px] font-semibold text-[#141D23]">
          Justification Reason
          <textarea
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="mt-1.5 box-border w-full rounded-[10px] border border-[#DBE4ED] bg-[#F6FAFF] p-3 text-[13px] text-[#141D23] outline-none"
          />
        </label>
      </ModalShell>
    </div>
  )
}
