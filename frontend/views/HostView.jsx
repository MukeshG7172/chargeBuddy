'use client'

import { useState, useEffect, useCallback } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import HostLayout from '@/components/host/HostLayout'
import HostVerificationPage from '@/components/host/HostVerificationPage'
import HostDashboard from '@/components/host/dashboard/HostDashboard'
import HostChargerSettingsPage from '@/components/host/HostChargerSettingsPage'
import ChargerSetupView from '@/views/ChargerSetupView'
import HostAvailabilityPage from '@/components/host/HostAvailabilityPage'
import HostBookingDetailPage from '@/components/host/HostBookingDetailPage'
import PortalShell from '@/components/common/PortalShell'
import HostChargersView from '@/views/HostChargersView'
import HostBookingsView from '@/views/HostBookingsView'
import HostCheckinView from '@/views/HostCheckinView'
import HostEarningsView from '@/views/HostEarningsView'
import HostReviewsView from '@/views/HostReviewsView'
import DisputesView from '@/views/DisputesView'
import ProfileView from '@/views/ProfileView'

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
  else if (subSection === 'profile') currentSidebarKey = 'profile'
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
  // Verification and the charger / booking detail pages still use HostLayout.
  const isOverview = ![
    'verification', 'chargers', 'bookings', 'checkin', 'earnings', 'reviews', 'disputes', 'profile',
  ].includes(subSection)
  const isShellPage =
    ['checkin', 'earnings', 'reviews', 'disputes', 'profile'].includes(subSection) ||
    (['chargers', 'bookings'].includes(subSection) && !subId)

  // Charger setup (add or edit) also has its own header and footer:
  // /host/chargers/new, /host/chargers/setup, /host/chargers/[id]/setup
  const setupChargerId = subAction === 'setup' ? subId : null
  const isSetup =
    subSection === 'chargers' && (subId === 'new' || subId === 'setup' || Boolean(setupChargerId))

  // Same verification gate HostLayout applies to the other host pages.
  const isGated = (isOverview || isSetup || isShellPage) && kycStatus !== 'APPROVED'
  useEffect(() => {
    if (isGated) router.replace('/host/verification')
  }, [isGated, router])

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

    // H7: Booking detail (/host/bookings/[id])
    if (subSection === 'bookings' && subId) {
      return <HostBookingDetailPage bookingId={subId} onShowToast={showToast} />
    }

    return null
  }

  // Pages rendered inside the shared portal shell, keyed by sub-section.
  const renderShellPage = () => {
    const bookingId = searchParams?.get('bookingId') || ''
    switch (subSection) {
      case 'chargers': // /host/chargers
        return <HostChargersView onShowToast={showToast} />
      case 'bookings': // /host/bookings
        return <HostBookingsView onShowToast={showToast} />
      case 'checkin': // /host/checkin?bookingId=
        return <HostCheckinView initialBookingId={bookingId} />
      case 'earnings':
        return <HostEarningsView />
      case 'reviews':
        return <HostReviewsView />
      case 'disputes': // /host/disputes?bookingId=
        return <DisputesView initialBookingId={bookingId} onShowToast={showToast} />
      case 'profile':
        return <ProfileView />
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
        narrow={subSection === 'profile'}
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
