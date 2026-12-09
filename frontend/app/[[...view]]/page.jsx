'use client'

import { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import AppLoader from '@/components/common/AppLoader'
import PortalShell from '@/components/common/PortalShell'
import ProfileView from '@/views/ProfileView'
import DisputesView from '@/views/DisputesView'
import HelpView from '@/views/HelpView'

function ViewFallback() {
  return <AppLoader message="Loading workspace…" />
}

const Topbar = dynamic(() => import('@/components/common/Topbar'))
const PageNav = dynamic(() => import('@/components/common/PageNav'))
const DriverView = dynamic(() => import('@/views/DriverView'), { loading: ViewFallback })
const BookingModal = dynamic(() => import('@/components/driver/BookingModal'), { loading: ViewFallback })
const TripPlannerView = dynamic(() => import('@/views/TripPlannerView'), { loading: ViewFallback })
const TicketView = dynamic(() => import('@/views/TicketView'), { loading: ViewFallback })
const DriverBookingsView = dynamic(() => import('@/views/DriverBookingsView'), { loading: ViewFallback })
const SessionCompleteView = dynamic(() => import('@/views/SessionCompleteView'), { loading: ViewFallback })
const DriverSectionView = dynamic(() => import('@/views/DriverSectionView'), { loading: ViewFallback })
const HostView = dynamic(() => import('@/views/HostView'), { loading: ViewFallback })
const AdminView = dynamic(() => import('@/views/AdminView'), { loading: ViewFallback })
const InfoView = dynamic(() => import('@/views/InfoView'), { loading: ViewFallback })
const LoginView = dynamic(() => import('@/views/LoginView'), { loading: ViewFallback })

const LOGIN_SECTIONS = new Set(['driver', 'host', 'admin'])

export default function Page() {
  const pathname = usePathname()
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user, isAuthenticated, loading, logout, getRoleRoute } = useAuth()
  const [accountToast, setAccountToast] = useState(null)

  const segments = pathname.split('/').filter(Boolean)
  const view = segments[0] || ''
  const subSection = segments[1] || ''
  const go = (path) => router.push(path)

  const isLoginPage = pathname === '/login' || pathname === '/register' || pathname === '/' || view === 'login' || view === 'register' || view === ''
  const isHelpPage = view === 'help'

  // Unauthenticated route guard: redirect to login if attempting to access protected route
  useEffect(() => {
    if (!loading && !isAuthenticated && !isLoginPage && !isHelpPage) {
      router.replace('/login')
    }
  }, [loading, isAuthenticated, isLoginPage, isHelpPage, router])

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

      // Driver route restrictions: Driver cannot access Admin or Host
      if (userRole === 'DRIVER' && (view === 'admin' || view === 'host')) {
        router.replace('/driver')
      }
      // Admin route restrictions: Admin cannot access Driver or Host portals
      else if (userRole === 'ADMIN' && (view === 'driver' || view === 'host')) {
        router.replace('/admin')
      }
      else if (userRole === 'HOST' && (view === 'driver' || view === 'admin')) {
        router.replace('/host')
      }
    }
  }, [loading, isAuthenticated, user, view, isLoginPage, router])

  // Initial startup splash screen
  if (loading) {
    return <AppLoader message="Starting ChargeBuddy…" />
  }

  // Unified Help Center (/help), accessible both before and after sign-in
  if (isHelpPage) {
    return (
      <main className="app-shell driver-standalone-shell">
        <HelpView />
      </main>
    )
  }

  // If not authenticated or on login/register route, display the full LoginView
  if (!isAuthenticated || isLoginPage) {
    const initialSection = LOGIN_SECTIONS.has(view) ? view : 'driver'
    return <LoginView initialSection={initialSection} initialMode={view === 'register' ? 'register' : 'login'} />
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

  // Driver bookings list (/driver/bookings)
  if (view === 'driver' && subSection === 'bookings') {
    return (
      <main className="app-shell driver-standalone-shell">
        <DriverBookingsView />
      </main>
    )
  }

  // Standalone booking pass (/booking/reschedule is handled above)
  const isDriverTicket =
    view === 'booking' ||
    (view === 'driver' && ['ticket', 'ticket-qr'].includes(subSection))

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
    const bookingId = searchParams?.get('bookingId') || ''
    return (
      <PortalShell
        narrow={accountPage === 'profile'}
        toast={accountToast}
        onDismissToast={() => setAccountToast(null)}
      >
        {accountPage === 'profile' ? (
          <ProfileView />
        ) : (
          <DisputesView
            initialBookingId={bookingId}
            onShowToast={(message, type = 'success') => setAccountToast({ message, type })}
          />
        )}
      </PortalShell>
    )
  }

  // Standalone Host Portal View (Desktop-first top bar + 240px sidebar layout)
  if (view === 'host') {
    return <HostView section={subSection || 'overview'} segments={segments} />
  }

  // Standalone Admin Console View
  if (view === 'admin') {
    return <AdminView />
  }

  const renderContent = () => {
    // 1. HOST PORTAL (/host)
    if (view === 'host') {
      return <HostView section={subSection || 'kyc'} />
    }

    // 2. ADMIN CONSOLE (/admin)
    if (view === 'admin') {
      return <AdminView section={subSection || 'overview'} />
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
