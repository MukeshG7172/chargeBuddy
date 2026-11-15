'use client'

import { useState, useEffect } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import HostLayout from '@/components/host/HostLayout'
import HostVerificationPage from '@/components/host/HostVerificationPage'
import HostOverviewPage from '@/components/host/HostOverviewPage'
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
import { mockHostVerification, mockHostChargers, USE_MOCKS } from '@/src/mocks/host'
import { apiGet } from '@/lib/api'

export default function HostView({ section: propSection, segments: propSegments }) {
  const pathname = usePathname()
  const router = useRouter()
  const searchParams = useSearchParams()

  // Track host-level KYC state across the portal
  const [kycStatus, setKycStatus] = useState(mockHostVerification.status) // 'NOT_SUBMITTED' | 'PENDING' | 'APPROVED' | 'REJECTED'
  const [hostChargers, setHostChargers] = useState([])
  const [activeChargerId, setActiveChargerId] = useState(null)
  const [activeCharger, setActiveCharger] = useState(null)
  const [toastNotification, setToastNotification] = useState(null)

  // Fetch host's live chargers on mount
  useEffect(() => {
    let isMounted = true
    async function loadHostChargers() {
      try {
        const res = await apiGet('/chargers/my-listings')
        const list = res?.data || res
        if (isMounted && Array.isArray(list) && list.length > 0) {
          const mapped = list.map((c) => ({
            id: c.id,
            name: c.title || c.name || 'EV Charger',
            title: c.title || c.name || 'EV Charger',
            status: c.status === 'AVAILABLE' ? 'ACTIVE' : c.status || 'ACTIVE',
            address: c.address,
            pricePerKwh: c.pricePerKwh,
            powerOutputKw: c.powerOutputKw,
            ...c,
          }))
          setHostChargers(mapped)
          setActiveChargerId((prev) => {
            const matched = mapped.find((c) => c.id === prev)
            const chosen = matched || mapped[0]
            setActiveCharger(chosen)
            return chosen.id
          })
        } else if (isMounted && USE_MOCKS) {
          setHostChargers(mockHostChargers)
          setActiveChargerId(mockHostChargers[0]?.id || 'ch-1')
          setActiveCharger(mockHostChargers[0] || null)
        }
      } catch (err) {
        console.warn('Failed to load host chargers in HostView:', err)
        if (isMounted && USE_MOCKS) {
          setHostChargers(mockHostChargers)
          setActiveChargerId(mockHostChargers[0]?.id || 'ch-1')
          setActiveCharger(mockHostChargers[0] || null)
        }
      }
    }
    loadHostChargers()
    return () => {
      isMounted = false
    }
  }, [])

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
  const showToast = (toast, type) => {
    if (typeof toast === 'string') {
      setToastNotification({ message: toast, type: type || 'success' })
      return
    }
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

    // H1: Overview (/host or /host/overview)
    return (
      <HostOverviewPage
        activeCharger={activeCharger}
        activeChargerId={activeChargerId}
        onShowToast={showToast}
      />
    )
  }

  const handleSelectCharger = (id) => {
    setActiveChargerId(id)
    const found = hostChargers.find((c) => c.id === id)
    if (found) setActiveCharger(found)
  }

  return (
    <HostLayout
      currentSection={currentSidebarKey}
      activeChargerId={activeChargerId}
      onChangeCharger={handleSelectCharger}
      kycStatus={kycStatus}
      onKycStatusChange={(status) => setKycStatus(status)}
      externalToast={toastNotification}
      onDismissExternalToast={() => setToastNotification(null)}
    >
      {renderSubPage()}
    </HostLayout>
  )
}
