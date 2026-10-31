'use client'

import { usePathname, useRouter } from 'next/navigation'
import Topbar from '@/components/common/Topbar'
import PageNav from '@/components/common/PageNav'
import DriverView from '@/views/DriverView'
import TicketView from '@/views/TicketView'
import FleetView from '@/views/FleetView'
import FleetSectionView from '@/views/FleetSectionView'
import InfoView from '@/views/InfoView'
import LoginView from '@/views/LoginView'

export default function Page() {
  const pathname = usePathname()
  const router = useRouter()
  const view = pathname.split('/')[1] || ''
  const go = (path) => router.push(path)

  // Show Login Page when at root '/' or '/login'
  const isLoginPage = pathname === '/login' || pathname === '/' || view === 'login' || view === ''

  if (isLoginPage) {
    return <LoginView />
  }

  const renderContent = () => {
    if (pathname.startsWith('/fleet/')) {
      return <FleetSectionView section={pathname.split('/')[2]} />
    }
    if (pathname === '/driver/navigation') {
      return (
        <InfoView
          title="Navigation to charger"
          eyebrow="LIVE ROUTE"
          description="Turn-by-turn guidance to Anna Nagar Home Charger is ready. Estimated arrival: 12 minutes."
          cards={['Route overview', 'Traffic update', 'Charger access']}
        />
      )
    }
    if (pathname === '/booking/reschedule') {
      return (
        <InfoView
          title="Reschedule booking"
          eyebrow="BOOKING"
          description="Choose a new arrival window for your Anna Nagar charging session."
          cards={['Today · 10:00 AM', 'Tomorrow · 8:00 AM', 'View availability']}
        />
      )
    }
    if (view === 'booking') {
      return <TicketView />
    }
    if (view === 'fleet') {
      return <FleetView />
    }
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
