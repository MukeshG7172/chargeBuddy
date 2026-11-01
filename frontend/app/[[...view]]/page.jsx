'use client'

import { usePathname, useRouter } from 'next/navigation'
import Topbar from '@/components/common/Topbar'
import PageNav from '@/components/common/PageNav'
import DriverView from '@/views/DriverView'
import TicketView from '@/views/TicketView'
import FleetView from '@/views/FleetView'
import FleetSectionView from '@/views/FleetSectionView'
import DriverSectionView from '@/views/DriverSectionView'
import HostView from '@/views/HostView'
import AdminView from '@/views/AdminView'
import InfoView from '@/views/InfoView'
import LoginView from '@/views/LoginView'

export default function Page() {
  const pathname = usePathname()
  const router = useRouter()
  const segments = pathname.split('/').filter(Boolean)
  const view = segments[0] || ''
  const subSection = segments[1] || ''
  const go = (path) => router.push(path)

  // Show Login Page when at root '/' or '/login'
  const isLoginPage = pathname === '/login' || pathname === '/' || view === 'login' || view === ''

  if (isLoginPage) {
    return <LoginView />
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

    // 4. BOOKING TICKET VIEW (/booking)
    if (view === 'booking') {
      if (subSection === 'reschedule') {
        return <DriverSectionView section="book" />
      }
      return <TicketView />
    }

    // 5. DRIVER PORTAL SUB-SECTIONS (/driver/...)
    if (view === 'driver') {
      if (subSection === 'ticket' || subSection === 'ticket-qr') {
        return <TicketView />
      }
      if (
        subSection === 'charger-details' ||
        subSection === 'book' ||
        subSection === 'reschedule' ||
        subSection === 'live-session' ||
        subSection === 'payment' ||
        subSection === 'upi-payment' ||
        subSection === 'trip-planner' ||
        subSection === 'impact' ||
        subSection === 'impact-reviews'
      ) {
        const normalized =
          subSection === 'upi-payment'
            ? 'payment'
            : subSection === 'impact-reviews'
            ? 'impact'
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
    if (view === 'profile') {
      return (
        <InfoView
          title="Ravi Kumar"
          eyebrow="PROFILE"
          description="Your ChargeBuddy driver profile and account activity."
          cards={['Personal details', 'Saved chargers', 'Trip history']}
        />
      )
    }

    return <DriverView />
  }

  return (
    <main className="app-shell">
      <Topbar view={view} onNavigate={go} onLogout={() => go('/login')} />
      <PageNav pathname={pathname} onNavigate={go} />
      {renderContent()}
    </main>
  )
}
