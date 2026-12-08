'use client'

import { useState, useEffect, useCallback } from 'react'
import { Clock, MapPin, Percent, Save, Shield } from 'lucide-react'
import { apiGet, apiPut } from '@/lib/api'
import {
  AdminCard,
  AdminPageHeader,
  ErrorState,
  LoadingState,
} from '@/components/admin/adminShared'

export default function AdminSettingsPage({ onShowToast }) {
  const [settings, setSettings] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const loadSettings = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await apiGet('/admin/settings')
      setSettings(res?.data || res)
    } catch (err) {
      setError(err.message || 'Unable to load platform settings')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadSettings()
  }, [loadSettings])

  const updateField = (key, val) => {
    setSettings((prev) => ({ ...prev, [key]: val }))
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const res = await apiPut('/admin/settings', settings)
      const data = res?.data || res
      if (data?.settings) setSettings(data.settings)
      if (onShowToast) {
        onShowToast({
          type: 'success',
          message: 'Platform configuration persisted to PostgreSQL',
          auditId: data?.auditId,
        })
      }
    } catch (err) {
      if (onShowToast) onShowToast({ type: 'error', message: err.message })
    } finally {
      setSaving(false)
    }
  }

  if (loading && !settings) return <LoadingState label="Loading platform parameters…" />
  if (error && !settings) return <ErrorState message={error} onRetry={loadSettings} />

  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader
        eyebrow="SYSTEM CONFIGURATION"
        title="Platform System Settings"
        subtitle="Configure global booking tolerances, commission rates, and security thresholds."
        actions={
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex h-10 items-center gap-2 rounded-full border-0 bg-[#00C853] px-5 text-[13px] font-bold text-[#0F0F11] shadow-[0_4px_14px_rgba(0,200,83,0.32)] transition-all hover:bg-[#00E676] disabled:opacity-60"
          >
            <Save size={15} /> {saving ? 'Saving…' : 'Save Configuration'}
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <AdminCard className="p-5">
          <div className="mb-4 flex items-center gap-2">
            <Clock size={18} className="text-[#006E2A]" />
            <h2 className="m-0 text-[16px] font-bold text-[#141D23]">Booking & Check-In Rules</h2>
          </div>
          <div className="flex flex-col gap-4">
            <label className="text-[12px] font-semibold text-[#141D23]">
              Max Advance Reservation (Days)
              <input
                type="number"
                value={settings?.maxAdvanceDays ?? 7}
                onChange={(e) => updateField('maxAdvanceDays', Number(e.target.value))}
                className="mt-1.5 box-border h-10 w-full rounded-[10px] border border-[#DBE4ED] bg-[#F6FAFF] px-3 text-[13px]"
              />
            </label>
            <label className="text-[12px] font-semibold text-[#141D23]">
              Free Cancellation Cutoff (Hours)
              <input
                type="number"
                value={settings?.freeCancellationHours ?? 4}
                onChange={(e) => updateField('freeCancellationHours', Number(e.target.value))}
                className="mt-1.5 box-border h-10 w-full rounded-[10px] border border-[#DBE4ED] bg-[#F6FAFF] px-3 text-[13px]"
              />
            </label>
            <label className="text-[12px] font-semibold text-[#141D23]">
              Check-In Grace Period (Minutes)
              <input
                type="number"
                value={settings?.checkinGraceMins ?? 15}
                onChange={(e) => updateField('checkinGraceMins', Number(e.target.value))}
                className="mt-1.5 box-border h-10 w-full rounded-[10px] border border-[#DBE4ED] bg-[#F6FAFF] px-3 text-[13px]"
              />
            </label>
          </div>
        </AdminCard>

        <AdminCard className="p-5">
          <div className="mb-4 flex items-center gap-2">
            <Percent size={18} className="text-[#006E2A]" />
            <h2 className="m-0 text-[16px] font-bold text-[#141D23]">Commission & Settlement</h2>
          </div>
          <div className="flex flex-col gap-4">
            <label className="text-[12px] font-semibold text-[#141D23]">
              Platform Commission (%)
              <input
                type="number"
                step="0.5"
                value={settings?.commissionPct ?? 12}
                onChange={(e) => updateField('commissionPct', Number(e.target.value))}
                className="mt-1.5 box-border h-10 w-full rounded-[10px] border border-[#DBE4ED] bg-[#F6FAFF] px-3 text-[13px]"
              />
            </label>
            <label className="text-[12px] font-semibold text-[#141D23]">
              GST Rate on Platform Fee (%)
              <input
                type="number"
                step="0.5"
                value={settings?.gstPct ?? 18}
                onChange={(e) => updateField('gstPct', Number(e.target.value))}
                className="mt-1.5 box-border h-10 w-full rounded-[10px] border border-[#DBE4ED] bg-[#F6FAFF] px-3 text-[13px]"
              />
            </label>
            <label className="text-[12px] font-semibold text-[#141D23]">
              Auto-Payout Threshold (₹)
              <input
                type="number"
                value={settings?.autoPayoutThreshold ?? 500}
                onChange={(e) => updateField('autoPayoutThreshold', Number(e.target.value))}
                className="mt-1.5 box-border h-10 w-full rounded-[10px] border border-[#DBE4ED] bg-[#F6FAFF] px-3 text-[13px]"
              />
            </label>
          </div>
        </AdminCard>

        <AdminCard className="p-5">
          <div className="mb-4 flex items-center gap-2">
            <MapPin size={18} className="text-[#006E2A]" />
            <h2 className="m-0 text-[16px] font-bold text-[#141D23]">Geofencing & Anti-Fraud</h2>
          </div>
          <div className="flex flex-col gap-4">
            <label className="text-[12px] font-semibold text-[#141D23]">
              Check-In Geofence Radius (Meters)
              <input
                type="number"
                value={settings?.geofenceRadiusMeters ?? 250}
                onChange={(e) => updateField('geofenceRadiusMeters', Number(e.target.value))}
                className="mt-1.5 box-border h-10 w-full rounded-[10px] border border-[#DBE4ED] bg-[#F6FAFF] px-3 text-[13px]"
              />
            </label>
            <label className="text-[12px] font-semibold text-[#141D23]">
              Max Failed OTP Attempts Before Lockout
              <input
                type="number"
                value={settings?.maxFailedCheckins ?? 3}
                onChange={(e) => updateField('maxFailedCheckins', Number(e.target.value))}
                className="mt-1.5 box-border h-10 w-full rounded-[10px] border border-[#DBE4ED] bg-[#F6FAFF] px-3 text-[13px]"
              />
            </label>
          </div>
        </AdminCard>

        <AdminCard className="p-5">
          <div className="mb-4 flex items-center gap-2">
            <Shield size={18} className="text-[#006E2A]" />
            <h2 className="m-0 text-[16px] font-bold text-[#141D23]">Compliance Toggles</h2>
          </div>
          <div className="flex flex-col gap-3">
            <label className="flex cursor-pointer items-center justify-between rounded-[12px] border border-[#E6EFF8] bg-[#F6FAFF] p-3.5">
              <div>
                <p className="m-0 text-[13px] font-semibold text-[#141D23]">Require EB Bill for Host KYC</p>
                <p className="mt-0.5 mb-0 text-[11px] text-[#47464A]">Enforce electricity consumer check before approval</p>
              </div>
              <input
                type="checkbox"
                checked={Boolean(settings?.requireEbBillKyc)}
                onChange={(e) => updateField('requireEbBillKyc', e.target.checked)}
                className="size-4 accent-[#006E2A]"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between rounded-[12px] border border-[#E6EFF8] bg-[#F6FAFF] p-3.5">
              <div>
                <p className="m-0 text-[13px] font-semibold text-[#141D23]">Global Maintenance Mode</p>
                <p className="mt-0.5 mb-0 text-[11px] text-[#47464A]">Temporarily pause new driver reservations</p>
              </div>
              <input
                type="checkbox"
                checked={Boolean(settings?.maintenanceMode)}
                onChange={(e) => updateField('maintenanceMode', e.target.checked)}
                className="size-4 accent-[#BA1A1A]"
              />
            </label>
          </div>
        </AdminCard>
      </div>
    </div>
  )
}
