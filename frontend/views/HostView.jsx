'use client'

import { useState, useEffect, useCallback } from 'react'
import dynamic from 'next/dynamic'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import PortalShell from '@/components/common/PortalShell'
import DisputesView from '@/views/DisputesView'

const HostLayout = dynamic(() => import('@/components/host/HostLayout'))
const HostVerificationPage = dynamic(() => import('@/components/host/HostVerificationPage'))
const HostDashboard = dynamic(() => import('@/components/host/dashboard/HostDashboard'))
const HostChargerSettingsPage = dynamic(() => import('@/components/host/HostChargerSettingsPage'))
const ChargerSetupView = dynamic(() => import('@/views/ChargerSetupView'))
const HostQuietHoursView = dynamic(() => import('@/views/HostQuietHoursView'))
const HostAvailabilityPage = dynamic(() => import('@/components/host/HostAvailabilityPage'))
const HostBookingDetailPage = dynamic(() => import('@/components/host/HostBookingDetailPage'))
const HostChargersView = dynamic(() => import('@/views/HostChargersView'))
const HostBookingsView = dynamic(() => import('@/views/HostBookingsView'))
const HostCheckinView = dynamic(() => import('@/views/HostCheckinView'))
const HostEarningsView = dynamic(() => import('@/views/HostEarningsView'))
const HostReviewsView = dynamic(() => import('@/views/HostReviewsView'))

export default function HostView({ section: propSection, segments: propSegments }) {
  const pathname = usePathname()
  const router = useRouter()
  const searchParams = useSearchParams()

  // Track host-level KYC state across the portal
  const [kycStatus, setKycStatus] = useState('APPROVED') // 'NOT_SUBMITTED' | 'PENDING' | 'APPROVED' | 'REJECTED'
  const [activeChargerId, setActiveChargerId] = useState(null)
  const [toastNotification, setToastNotification] = useState(null)

  // Parse path segments: ['host', subSection, subId, subAction]
  const segments = (pathname || '').split('/').filter(Boolean)
  const view = segments[0] || 'host'
  const subSection = segments[1] || ''
  const subId = segments[2] || ''
  const subAction = segments[3] || ''

  // Determine active section for sidebar highlight
  let currentSidebarKey = 'overview'
  if (subSection === 'chargers') currentSidebarKey = 'chargers'
  else if (subSection === 'bookings') currentSidebarKey = 'bookings'
  else if (subSection === 'earnings') currentSidebarKey = 'earnings'
  else if (subSection === 'reviews') currentSidebarKey = 'reviews'
  else if (subSection === 'disputes') currentSidebarKey = 'disputes'
  else if (subSection === 'verification') currentSidebarKey = 'overview'

  // Accepts either (message, type) or ({ message, type }) so every child page
  // can raise a toast through the same channel.
  const showToast = useCallback((toast, type) => {
    if (typeof toast === 'string') {
      setToastNotification({ message: toast, type: type || 'success' })
      return
    }
    setToastNotification(toast)
  }, [])

  const dismissToast = useCallback(() => setToastNotification(null), [])

  // The overview and the pages below bring their own header and footer.
  // Verification and the charger detail pages still use HostLayout.
  const isOverview = ![
    'verification', 'chargers', 'bookings', 'checkin', 'earnings', 'reviews', 'disputes',
  ].includes(subSection)
  const isShellPage =
    ['checkin', 'earnings', 'reviews', 'disputes', 'bookings'].includes(subSection) ||
    (subSection === 'chargers' && !subId)

  // Quiet hours (/host/chargers/setup) and full charger setup (/host/chargers/new,
  // /host/chargers/[id]/setup) bring their own header and footer.
  const setupChargerId = subAction === 'setup' ? subId : null
  const isQuietHours = subSection === 'chargers' && subId === 'setup'
  const isSetup = subSection === 'chargers' && (subId === 'new' || Boolean(setupChargerId))

  // Same verification gate HostLayout applies to the other host pages.
  const isGated = (isOverview || isQuietHours || isSetup || isShellPage) && kycStatus !== 'APPROVED'
  useEffect(() => {
    if (isGated) router.replace('/host/verification')
    else if (subSection === 'profile') router.replace('/host')
  }, [isGated, subSection, router])

  // Render the matching sub-page
  const renderSubPage = () => {
    // H0: Verification (/host/verification)
    if (subSection === 'verification') {
      return (
        <HostVerificationPage
          kycStatus={kycStatus}
          onKycStatusChange={(newStatus) => {
            setKycStatus(newStatus)
            showToast({
              type: 'success',
              message: `KYC verification status changed to ${newStatus}.`,
            })
          }}
          onShowToast={showToast}
        />
      )
    }

    // H5: Availability & quiet hours (/host/chargers/[id]/availability)
    if (subSection === 'chargers' && subId && subAction === 'availability') {
      return <HostAvailabilityPage chargerId={subId} onShowToast={showToast} />
    }

    // H4: Charger settings (/host/chargers/[id])
    if (subSection === 'chargers' && subId && !subAction) {
      return <HostChargerSettingsPage chargerId={subId} onShowToast={showToast} />
    }

    return null
  }

  // Pages rendered inside the shared portal shell, keyed by sub-section.
  const renderShellPage = () => {
    const bookingId = searchParams?.get('bookingId') || ''
    switch (subSection) {
      case 'chargers': // /host/chargers
        return <HostChargersView onShowToast={showToast} />
      case 'bookings': // /host/bookings and /host/bookings/[id]
        return subId ? (
          <HostBookingDetailPage bookingId={subId} onShowToast={showToast} />
        ) : (
          <HostBookingsView onShowToast={showToast} />
        )
      case 'checkin': // /host/checkin?bookingId=
        return <HostCheckinView initialBookingId={bookingId} />
      case 'earnings':
        return <HostEarningsView />
      case 'reviews':
        return <HostReviewsView />
      case 'disputes': // /host/disputes?bookingId=
        return <DisputesView initialBookingId={bookingId} onShowToast={showToast} />
      default:
        return null
    }
  }

  if (isShellPage) {
    if (isGated) return null
    return (
      <PortalShell
        activeHref={`/host/${subSection}`}
        kycStatus={kycStatus}
        toast={toastNotification}
        onDismissToast={dismissToast}
      >
        {renderShellPage()}
      </PortalShell>
    )
  }

  if (isOverview) {
    if (isGated) return null
    return (
      <HostDashboard
        activeChargerId={activeChargerId}
        onChangeCharger={setActiveChargerId}
        kycStatus={kycStatus}
        toast={toastNotification}
        onShowToast={showToast}
        onDismissToast={dismissToast}
      />
    )
  }

  if (isQuietHours) {
    if (isGated) return null
    return (
      <HostQuietHoursView
        activeChargerId={activeChargerId}
        onChangeCharger={setActiveChargerId}
        kycStatus={kycStatus}
        toast={toastNotification}
        onShowToast={showToast}
        onDismissToast={dismissToast}
      />
    )
  }

  if (isSetup) {
    if (isGated) return null
    return (
      <ChargerSetupView
        chargerId={setupChargerId}
        activeChargerId={activeChargerId}
        onChangeCharger={setActiveChargerId}
        kycStatus={kycStatus}
        toast={toastNotification}
        onShowToast={showToast}
        onDismissToast={dismissToast}
      />
    )
  }

  return (
    <HostLayout
      currentSection={currentSidebarKey}
      activeChargerId={activeChargerId}
      onChangeCharger={setActiveChargerId}
      kycStatus={kycStatus}
      onKycStatusChange={(status) => setKycStatus(status)}
      externalToast={toastNotification}
      onDismissExternalToast={dismissToast}
    >
      {renderSubPage()}
    </HostLayout>
  )
}
