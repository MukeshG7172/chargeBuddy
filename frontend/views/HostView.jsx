'use client'

import { useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import HostLayout from '@/components/host/HostLayout'
import HostVerificationPage from '@/components/host/HostVerificationPage'
import HostOverviewPage from '@/components/host/HostOverviewPage'
import HostChargersPage from '@/components/host/HostChargersPage'
import HostAddChargerPage from '@/components/host/HostAddChargerPage'
import HostChargerSettingsPage from '@/components/host/HostChargerSettingsPage'
import HostAvailabilityPage from '@/components/host/HostAvailabilityPage'
import HostBookingsPage from '@/components/host/HostBookingsPage'
import HostBookingDetailPage from '@/components/host/HostBookingDetailPage'
import HostEarningsPage from '@/components/host/HostEarningsPage'
import HostReviewsPage from '@/components/host/HostReviewsPage'
import HostDisputesPage from '@/components/host/HostDisputesPage'
import HostProfilePage from '@/components/host/HostProfilePage'
import { mockHostVerification, mockHostChargers, USE_MOCKS } from '@/src/mocks/host'

export default function HostView({ section: propSection, segments: propSegments }) {
  const pathname = usePathname()
  const router = useRouter()
  const searchParams = useSearchParams()

  // Track host-level KYC state across the portal
  const [kycStatus, setKycStatus] = useState(mockHostVerification.status) // 'NOT_SUBMITTED' | 'PENDING' | 'APPROVED' | 'REJECTED'
  const [activeChargerId, setActiveChargerId] = useState(mockHostChargers[0]?.id || 'ch-1')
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

  const showToast = (toast) => {
    setToastNotification(toast)
  }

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

    // H3: Add charger (/host/chargers/new)
    if (subSection === 'chargers' && subId === 'new') {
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
      return <HostBookingsPage onShowToast={showToast} />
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

    // H1: Overview (/host or /host/overview)
    return (
      <HostOverviewPage
        activeChargerId={activeChargerId}
        onShowToast={showToast}
      />
    )
  }

  return (
    <HostLayout
      currentSection={currentSidebarKey}
      activeChargerId={activeChargerId}
      onChangeCharger={(id) => setActiveChargerId(id)}
      kycStatus={kycStatus}
      onKycStatusChange={(status) => setKycStatus(status)}
    >
      {renderSubPage()}
    </HostLayout>
  )
}
