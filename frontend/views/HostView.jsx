'use client'

import { useState, useEffect, useCallback } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import HostLayout from '@/components/host/HostLayout'
import HostVerificationPage from '@/components/host/HostVerificationPage'
import HostDashboard from '@/components/host/dashboard/HostDashboard'
import HostChargersPage from '@/components/host/HostChargersPage'
import HostAddChargerPage from '@/components/host/HostAddChargerPage'
import HostChargerSettingsPage from '@/components/host/HostChargerSettingsPage'
import ChargerSetupView from '@/views/ChargerSetupView'
import HostAvailabilityPage from '@/components/host/HostAvailabilityPage'
import HostBookingsPage from '@/components/host/HostBookingsPage'
import HostBookingDetailPage from '@/components/host/HostBookingDetailPage'
import HostEarningsPage from '@/components/host/HostEarningsPage'
import HostReviewsPage from '@/components/host/HostReviewsPage'
import HostDisputesPage from '@/components/host/HostDisputesPage'
import HostProfilePage from '@/components/host/HostProfilePage'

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

  // The overview has its own header and footer; every other page uses HostLayout.
  const isOverview = ![
    'verification', 'chargers', 'bookings', 'earnings', 'reviews', 'disputes', 'profile',
  ].includes(subSection)

  // Same verification gate HostLayout applies to the other host pages.
  const isGated = isOverview && kycStatus !== 'APPROVED'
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

    // H3: Add charger — redesigned 2-step wizard (/host/chargers/new)
    if (subSection === 'chargers' && subId === 'new') {
      return <HostAddChargerPage onShowToast={showToast} />
    }

    // H3b: Charger setup — edit an existing listing (/host/chargers/[id]/setup)
    if (subSection === 'chargers' && subId && subAction === 'setup') {
      return <ChargerSetupView chargerId={subId} onShowToast={showToast} />
    }

    // H3c: Charger setup — new listing (/host/chargers/setup)
    if (subSection === 'chargers' && subId === 'setup') {
      return <HostAddChargerPage onShowToast={showToast} />
    }

    // H5: Availability & quiet hours (/host/chargers/[id]/availability)
    if (subSection === 'chargers' && subId && subAction === 'availability') {
      return <HostAvailabilityPage chargerId={subId} onShowToast={showToast} />
    }

    // H4: Charger settings (/host/chargers/[id])
    if (subSection === 'chargers' && subId && !subAction) {
      return <HostChargerSettingsPage chargerId={subId} onShowToast={showToast} />
    }

    // H2: My chargers list (/host/chargers)
    if (subSection === 'chargers' && !subId) {
      return <HostChargersPage onShowToast={showToast} />
    }

    // H7: Booking detail (/host/bookings/[id])
    if (subSection === 'bookings' && subId) {
      return <HostBookingDetailPage bookingId={subId} onShowToast={showToast} />
    }

    // H6: Bookings list (/host/bookings)
    if (subSection === 'bookings' && !subId) {
      return <HostBookingsPage activeChargerId={activeChargerId} onShowToast={showToast} />
    }

    // H8: Earnings (/host/earnings)
    if (subSection === 'earnings') {
      return <HostEarningsPage onShowToast={showToast} />
    }

    // H9: Reviews (/host/reviews)
    if (subSection === 'reviews') {
      return <HostReviewsPage onShowToast={showToast} />
    }

    // H10: Disputes (/host/disputes)
    if (subSection === 'disputes') {
      const queryBookingId = searchParams?.get('bookingId') || ''
      return <HostDisputesPage initialBookingId={queryBookingId} onShowToast={showToast} />
    }

    // H12: Profile (/host/profile)
    if (subSection === 'profile') {
      return <HostProfilePage onShowToast={showToast} />
    }

    return null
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
