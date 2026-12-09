'use client'

import { useState, useEffect, useCallback } from 'react'
import dynamic from 'next/dynamic'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import PortalShell from '@/components/common/PortalShell'
import DisputesView from '@/views/DisputesView'
import { getHostVerification } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'

const HostLayout = dynamic(() => import('@/components/host/HostLayout'))
const HostVerificationPage = dynamic(() => import('@/components/host/HostVerificationPage'))
const HostDashboard = dynamic(() => import('@/components/host/dashboard/HostDashboard'))
const ChargerSetupView = dynamic(() => import('@/views/ChargerSetupView'))
const HostAvailabilityPage = dynamic(() => import('@/components/host/HostAvailabilityPage'))
const HostChargerSettingsPage = dynamic(() => import('@/components/host/HostChargerSettingsPage'))
const HostBookingDetailPage = dynamic(() => import('@/components/host/HostBookingDetailPage'))
const HostChargersView = dynamic(() => import('@/views/HostChargersView'))
const HostBookingsView = dynamic(() => import('@/views/HostBookingsView'))
const HostCheckinView = dynamic(() => import('@/views/HostCheckinView'))
const HostEarningsView = dynamic(() => import('@/views/HostEarningsView'))
const HostReviewsView = dynamic(() => import('@/views/HostReviewsView'))
const ProfileView = dynamic(() => import('@/views/ProfileView'))

export default function HostView({ section: propSection, segments: propSegments }) {
  const pathname = usePathname()
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user } = useAuth()

  // Track host-level KYC state across the portal (synced from backend)
  const [kycStatus, setKycStatus] = useState('APPROVED') // 'NOT_SUBMITTED' | 'PENDING' | 'INFO_REQUESTED' | 'APPROVED' | 'REJECTED'
  const [activeChargerId, setActiveChargerId] = useState(null)
  const [toastNotification, setToastNotification] = useState(null)

  useEffect(() => {
    let active = true
    if (!user?.email) return undefined
    getHostVerification()
      .then((res) => {
        if (!active || !res?.status) return
        setKycStatus(String(res.status).toUpperCase())
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [user?.email])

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
  // Verification and the charger detail pages still use HostLayout.
  // Charger setup (add or edit): /host/chargers/new and /host/chargers/[id]/setup
  const isRemovedSetup = subSection === 'chargers' && subId === 'setup'
  const setupChargerId = subAction === 'setup' ? subId : null
  const isSetup =
    subSection === 'chargers' && (subId === 'new' || Boolean(setupChargerId))

  const isOverview = ![
    'verification', 'chargers', 'bookings', 'checkin', 'earnings', 'reviews', 'disputes', 'profile',
  ].includes(subSection)
  const isShellPage =
    !isRemovedSetup &&
    (['verification', 'checkin', 'earnings', 'reviews', 'disputes', 'profile', 'bookings'].includes(subSection) ||
      (subSection === 'chargers' && !isSetup && !subAction))

  useEffect(() => {
    if (isRemovedSetup) router.replace('/host/chargers')
  }, [isRemovedSetup, router])

  // Render the matching sub-page
  const renderSubPage = () => {
    // H5: Availability & quiet hours (/host/chargers/[id]/availability)
    if (subSection === 'chargers' && subId && subAction === 'availability') {
      return <HostAvailabilityPage chargerId={subId} onShowToast={showToast} />
    }

    return null
  }

  // Pages rendered inside the shared portal shell, keyed by sub-section.
  const renderShellPage = () => {
    const bookingId = searchParams?.get('bookingId') || ''
    switch (subSection) {
      case 'verification': // /host/verification
        return (
          <HostVerificationPage
            currentStatus={kycStatus}
            onStatusChange={(newStatus) => {
              setKycStatus(newStatus)
            }}
            onShowToast={showToast}
          />
        )
      case 'chargers': // /host/chargers and /host/chargers/[id]
        return subId ? (
          <HostChargerSettingsPage chargerId={subId} onShowToast={showToast} />
        ) : (
          <HostChargersView onShowToast={showToast} />
        )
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
      case 'profile':
        return <ProfileView />
      default:
        return null
    }
  }

  if (isRemovedSetup) return null

  if (isShellPage) {
    return (
      <PortalShell
        activeHref={`/host/${subSection}`}
        kycStatus={kycStatus}
        toast={toastNotification}
        onDismissToast={dismissToast}
        narrow={subSection === 'profile' || subSection === 'verification'}
      >
        {renderShellPage()}
      </PortalShell>
    )
  }

  if (isOverview) {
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
