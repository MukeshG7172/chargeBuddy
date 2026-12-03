'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Download, ReceiptText, X } from 'lucide-react'
import '@/app/driver-tailwind.css'
import { useAuth } from '@/context/AuthContext'
import { HostFooter, HostHeader } from './HostChrome'
import MetricsBar from './MetricsBar'
import StationPanel from './StationPanel'
import DriverSlots from './DriverSlots'
import HostCheckinModal from '@/components/host/HostCheckinModal'
import { ConfirmStatusModal } from './DashboardModals'
import useHostDashboard from './useHostDashboard'
import {
  exportBookingsCsv,
  formatTime,
  groupBookings,
  isCheckable,
  nextCheckIn,
  slotUtilisation,
  walletMetrics,
} from './dashboardData'

const greetingFor = (hour) => {
  if (hour >= 5 && hour < 12) return 'Good morning'
  if (hour >= 12 && hour < 17) return 'Good afternoon'
  if (hour >= 17 && hour < 21) return 'Good evening'
  return 'Good night'
}

export default function HostDashboard({
  activeChargerId,
  onChangeCharger,
  kycStatus,
  toast,
  onShowToast,
  onDismissToast,
}) {
  const router = useRouter()
  const { user, logout } = useAuth()
  const { chargers, bookings, wallet, telemetry, loading, errors, syncedAt, pendingStatus, refresh, changeStatus } =
    useHostDashboard()

  const [period, setPeriod] = useState('month')
  const [tab, setTab] = useState('today')
  const [otpBooking, setOtpBooking] = useState(null)
  const [confirmStatus, setConfirmStatus] = useState(null)
  const [now, setNow] = useState(() => new Date())

  // Drives the greeting, countdowns, and the "synced x seconds ago" label.
  useEffect(() => {
    setNow(new Date())
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!toast) return undefined
    const timer = setTimeout(onDismissToast, 5000)
    return () => clearTimeout(timer)
  }, [toast, onDismissToast])

  const charger = chargers.find((c) => c.id === activeChargerId) || chargers[0] || null
  const chargerBookings = charger ? bookings.filter((b) => b.chargerId === charger.id) : bookings
  const groups = groupBookings(chargerBookings, now)
  // Arrivals on any charger can be checked in, so alerts look across all of them.
  const arrivals = groupBookings(bookings, now).today.filter(
    (b) => isCheckable(b) && new Date(b.endTime) > now
  )
  const nextBooking = nextCheckIn(groups.today, now)
  const metrics = walletMetrics(wallet, period, now)

  const applyStatus = async (status) => {
    setConfirmStatus(null)
    try {
      await changeStatus(charger.id, status)
      onShowToast(`${charger.title} is now ${status}.`, 'success')
    } catch (err) {
      onShowToast(err.message || 'Could not update charger status.', 'error')
    }
  }

  // Going unavailable hides the listing, so ask first.
  const requestStatus = (status) => (status === 'AVAILABLE' ? applyStatus(status) : setConfirmStatus(status))

  const handleVerified = (result) => {
    setOtpBooking(null)
    onShowToast(
      `Verified. ${result?.driverName || 'Driver'} checked in at ${result?.chargerTitle || 'your charger'}.`,
      'success'
    )
    refresh()
    if (result?.bookingId) router.push(`/host/bookings/${result.bookingId}`)
  }

  const firstName = (user?.fullName || user?.name || 'Host').split(' ')[0]
  const area = charger?.address?.split(',').map((p) => p.trim()).filter(Boolean).slice(-2)[0]
  const errorMessages = [...new Set(Object.values(errors))]

  return (
    <div className="driver-ui flex min-h-screen w-full flex-col bg-[#F6FAFF] text-[#141D23]">
      <HostHeader
        user={user}
        onLogout={() => {
          logout?.()
          router.push('/login')
        }}
        kycStatus={kycStatus}
        chargers={chargers}
        charger={charger}
        onSelectCharger={onChangeCharger}
        alerts={arrivals.map((b) => ({
          id: b.id,
          title: `${b.driverName || 'Driver'} arrives ${formatTime(b.startTime)}`,
          detail: b.chargerTitle,
        }))}
      />

      <main className="mx-auto box-border flex w-full max-w-[1280px] flex-col gap-8 px-4 py-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            {charger && (
              <p className="flex flex-wrap items-center gap-1.5 text-[14px]">
                <span className="font-semibold text-[#006E2A]">
                  HOST STATION #{String(charger.id).slice(0, 8).toUpperCase()}
                </span>
                {area && (
                  <>
                    <span className="size-1.5 rounded-full bg-[#006E2A]" aria-hidden="true" />
                    <span className="text-[#47464A]">{area}</span>
                  </>
                )}
              </p>
            )}
            <h1 className="mt-2 text-[36px] leading-tight font-bold tracking-[-0.5px]" suppressHydrationWarning>
              {greetingFor(now.getHours())}, {firstName}
            </h1>
            <p className="mt-1 text-[16px] text-[#47464A]">
              Here is your charger performance and driver arrivals for today.
            </p>
          </div>
          <div className="flex gap-3">
            <Link
              href="/host/earnings"
              className="flex h-9 items-center gap-2 rounded-full bg-white px-5 text-[14px] text-[#141D23] no-underline shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
            >
              <ReceiptText size={16} aria-hidden="true" /> GST Invoices
            </Link>
            <button
              type="button"
              disabled={bookings.length === 0}
              onClick={() => exportBookingsCsv(bookings)}
              className="flex h-9 items-center gap-2 rounded-full bg-black px-5 text-[14px] text-white shadow-[0_2px_4px_rgba(0,0,0,0.1)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download size={16} aria-hidden="true" /> Export Logs
            </button>
          </div>
        </div>

        {errorMessages.length > 0 && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] bg-[#FFDAD6] px-4 py-3 text-[13px] text-[#BA1A1A]">
            <span>
              Could not load {Object.keys(errors).join(', ')}: {errorMessages.join(' ')}
            </span>
            <button type="button" onClick={refresh} className="font-semibold text-[#BA1A1A] underline">
              Retry
            </button>
          </div>
        )}

        <MetricsBar
          period={period}
          onPeriodChange={setPeriod}
          metrics={metrics}
          wallet={wallet}
          bookings={groups.today}
          nextBooking={nextBooking}
          utilisation={slotUtilisation(charger, groups.today, now)}
          now={now}
        />

        {charger ? (
          <StationPanel
            charger={charger}
            telemetry={telemetry}
            syncedAt={syncedAt}
            now={now}
            pendingStatus={pendingStatus}
            onRequestStatus={requestStatus}
          />
        ) : (
          <section className="rounded-[12px] bg-white p-8 text-center shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
            <p className="text-[14px] text-[#47464A]">
              {loading ? 'Loading your chargers…' : errors.chargers ? 'Chargers unavailable.' : 'You have no chargers listed yet.'}
            </p>
            {!loading && !errors.chargers && (
              <Link
                href="/host/chargers/new"
                className="mt-4 inline-flex h-9 items-center rounded-full bg-black px-5 text-[14px] text-white no-underline"
              >
                + Add charger
              </Link>
            )}
          </section>
        )}

        <DriverSlots
          groups={groups}
          tab={tab}
          onTabChange={setTab}
          nextBookingId={nextBooking?.id}
          onVerify={setOtpBooking}
          now={now}
          loading={loading}
        />
      </main>

      <HostFooter />

      {otpBooking && (
        <HostCheckinModal
          booking={otpBooking}
          onClose={() => setOtpBooking(null)}
          onVerified={handleVerified}
        />
      )}
      {confirmStatus && charger && (
        <ConfirmStatusModal
          status={confirmStatus}
          charger={charger}
          onClose={() => setConfirmStatus(null)}
          onConfirm={() => applyStatus(confirmStatus)}
        />
      )}

      {toast && (
        <div
          role="status"
          className="fixed right-6 bottom-6 z-[60] flex max-w-[420px] items-center gap-3 rounded-[12px] bg-[#1B1B1D] px-4 py-3 text-[13px] text-white"
        >
          <span className={`size-2 shrink-0 rounded-full ${toast.type === 'error' ? 'bg-[#BA1A1A]' : 'bg-[#69FF87]'}`} />
          <span className="flex-1">{toast.message}</span>
          <button type="button" aria-label="Dismiss" onClick={onDismissToast} className="text-white">
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  )
}
