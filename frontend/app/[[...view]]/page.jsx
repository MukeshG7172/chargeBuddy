'use client'

import { useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import Topbar from '@/components/common/Topbar'
import PageNav from '@/components/common/PageNav'
import DriverView from '@/views/DriverView'
import BookingModal from '@/components/driver/BookingModal'
import TripPlannerView from '@/views/TripPlannerView'
import TicketView from '@/views/TicketView'
import SessionCompleteView from '@/views/SessionCompleteView'
import FleetView from '@/views/FleetView'
import FleetSectionView from '@/views/FleetSectionView'
import DriverSectionView from '@/views/DriverSectionView'
import HostView from '@/views/HostView'
import AdminView from '@/views/AdminView'
import InfoView from '@/views/InfoView'
import PortalShell from '@/components/common/PortalShell'
import ProfileView from '@/views/ProfileView'
import DisputesView from '@/views/DisputesView'
import LoginView, { SECTIONS } from '@/views/LoginView'

export default function Page() {
  const pathname = usePathname()
  const router = useRouter()
  const { user, isAuthenticated, loading, logout, getRoleRoute } = useAuth()

  const segments = pathname.split('/').filter(Boolean)
  const view = segments[0] || ''
  const subSection = segments[1] || ''
  const go = (path) => router.push(path)

  const isLoginPage = pathname === '/login' || pathname === '/' || view === 'login' || view === ''

  // Unauthenticated route guard: redirect to login if attempting to access protected route
  useEffect(() => {
    if (!loading && !isAuthenticated && !isLoginPage) {
      router.replace('/login')
    }
  }, [loading, isAuthenticated, isLoginPage, router])

  // Automatically forward authenticated users from login/root to their respective dashboard
  useEffect(() => {
    if (!loading && isAuthenticated && isLoginPage && user?.role) {
      const target = getRoleRoute(user.role)
      if (pathname !== target) {
        router.replace(target)
      }
    }
  }, [loading, isAuthenticated, isLoginPage, user, router, getRoleRoute, pathname])

  // Strict Role-Based Route Guard (Prevents cross-portal URL tampering)
  useEffect(() => {
    if (!loading && isAuthenticated && user && !isLoginPage) {
      const userRole = (user.role || '').toUpperCase().replace('ROLE_', '')

      // Driver route restrictions: Driver cannot access Admin, Host, or Fleet
      if (userRole === 'DRIVER' && (view === 'admin' || view === 'host' || view === 'fleet')) {
        router.replace('/driver')
      }
      // Admin route restrictions: Admin cannot access Driver, Host, or Fleet portals
      else if (userRole === 'ADMIN' && (view === 'driver' || view === 'host' || view === 'fleet')) {
        router.replace('/admin')
      }
      else if (userRole === 'HOST' && (view === 'driver' || view === 'fleet' || view === 'admin')) {
        router.replace('/host')
      }
      else if (userRole.includes('FLEET') && (view === 'driver' || view === 'host' || view === 'admin')) {
        router.replace('/fleet')
      }
    }
  }, [loading, isAuthenticated, user, view, isLoginPage, router])

  // Initial authentication check splash screen (prevents flash of login screen)
  if (loading) {
    return (
      <div
        suppressHydrationWarning
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          background: '#2a160f',
          color: '#ffb500',
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        }}
      >
        <div style={{ textAlign: 'center' }} suppressHydrationWarning>
          <div style={{ fontSize: '24px', fontWeight: '800', marginBottom: '8px' }} suppressHydrationWarning>
            ⚡ ChargeBuddy
          </div>
          <div style={{ fontSize: '13px', color: '#ded9d3' }} suppressHydrationWarning>
            Connecting to charging network…
          </div>
        </div>
      </div>
    )
  }

  // If not authenticated or on login route, display the full LoginView
  if (!isAuthenticated || isLoginPage) {
    const initialSection = view && SECTIONS && SECTIONS[view] ? view : 'driver'
    return <LoginView initialSection={initialSection} />
  }

  // Standalone Driver Map View (matches the reference screenshot layout 1:1)
  const isDriverMap =
    view === 'driver' && (!subSection || subSection === 'grid-map' || subSection === 'map')

  if (isDriverMap) {
    return (
      <main className="app-shell driver-standalone-shell">
        <DriverView />
      </main>
    )
  }

  // Standalone booking screen (own header and footer, like the driver map)
  const isDriverBooking =
    (view === 'driver' && (subSection === 'book' || subSection === 'reschedule')) ||
    (view === 'booking' && subSection === 'reschedule')

  if (isDriverBooking) {
    return (
      <main className="app-shell driver-standalone-shell">
        <BookingModal />
      </main>
    )
  }

  // Standalone trip planner (own header and footer)
  if (view === 'driver' && subSection === 'trip-planner') {
    return (
      <main className="app-shell driver-standalone-shell">
        <TripPlannerView />
      </main>
    )
  }

  // Standalone booking pass (/booking/reschedule is handled above)
  const isDriverTicket =
    view === 'booking' ||
    (view === 'driver' && ['ticket', 'ticket-qr', 'bookings'].includes(subSection))

  if (isDriverTicket) {
    return (
      <main className="app-shell driver-standalone-shell">
        <TicketView />
      </main>
    )
  }

  // Standalone session complete screen (impact summary and host review)
  if (view === 'driver' && (subSection === 'impact' || subSection === 'impact-reviews')) {
    return (
      <main className="app-shell driver-standalone-shell">
        <SessionCompleteView />
      </main>
    )
  }

  // Account screens shared by every role: /profile and /disputes (also under /driver)
  const accountPage = view === 'driver' ? subSection : view
  if (accountPage === 'profile' || accountPage === 'disputes') {
    return (
      <PortalShell narrow={accountPage === 'profile'}>
        {accountPage === 'profile' ? <ProfileView /> : <DisputesView />}
      </PortalShell>
    )
  }

  // Standalone Host Portal View (Desktop-first top bar + 240px sidebar layout)
  if (view === 'host') {
    return <HostView section={subSection || 'overview'} segments={segments} />
  }

  // Standalone Fleet Manager Portal View (Desktop-first top bar + tabs layout)
  if (view === 'fleet') {
    return <FleetView />
  }

  // Standalone Admin Console View (Desktop-first top bar + 240px sidebar layout)
  if (view === 'admin') {
    return <AdminView />
  }

  const renderContent = () => {
    // 1. FLEET MANAGER PORTAL (/fleet)
    if (view === 'fleet') {
      if (!subSection || subSection === 'live-ops') {
        return <FleetView />
      }
      return <FleetSectionView section={subSection} />
    }

    // 2. HOST PORTAL (/host)
    if (view === 'host') {
      return <HostView section={subSection || 'kyc'} />
    }

    // 3. ADMIN CONSOLE (/admin)
    if (view === 'admin') {
      return <AdminView section={subSection || 'host-approvals'} />
    }

    // 4. DRIVER PORTAL SUB-SECTIONS (/driver/...)
    if (view === 'driver') {
      if (
        subSection === 'charger-details' ||
        subSection === 'book' ||
        subSection === 'reschedule' ||
        subSection === 'live-session' ||
        subSection === 'payment' ||
        subSection === 'upi-payment'
      ) {
        const normalized =
          subSection === 'upi-payment'
            ? 'payment'
            : subSection === 'reschedule'
            ? 'book'
            : subSection
        return <DriverSectionView section={normalized} />
      }
      return <DriverView />
    }

    // Generic Info Pages
    if (view === 'help') {
      return (
        <InfoView
          title="Help center"
          eyebrow="SUPPORT"
          description="Find answers about charging, bookings, payments and fleet operations."
          cards={['Getting started', 'Booking support', 'Contact ChargeBuddy']}
        />
      )
    }
    if (view === 'settings') {
      return (
        <InfoView
          title="Settings"
          eyebrow="ACCOUNT"
          description="Manage your preferences, notifications and connected vehicles."
          cards={['Profile preferences', 'Notifications', 'Vehicles and connectors']}
        />
      )
    }

    return <DriverView />
  }

  return (
    <main className="app-shell">
      <Topbar view={view} onNavigate={go} onLogout={logout} />
      <PageNav pathname={pathname} onNavigate={go} />
      {renderContent()}
    </main>
  )
}
