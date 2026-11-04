'use client'

import { usePathname } from 'next/navigation'
import FleetLayout from '@/components/fleet/FleetLayout'
import FleetLiveMapPage from '@/components/fleet/FleetLiveMapPage'
import FleetVehiclesPage from '@/components/fleet/FleetVehiclesPage'
import FleetAddVehiclePage from '@/components/fleet/FleetAddVehiclePage'
import FleetVehicleDetailPage from '@/components/fleet/FleetVehicleDetailPage'
import FleetRoutesPage from '@/components/fleet/FleetRoutesPage'
import FleetNewRoutePage from '@/components/fleet/FleetNewRoutePage'
import FleetRouteDetailPage from '@/components/fleet/FleetRouteDetailPage'
import FleetChargingPlanPage from '@/components/fleet/FleetChargingPlanPage'
import FleetRecurringPage from '@/components/fleet/FleetRecurringPage'
import FleetDepotsPage from '@/components/fleet/FleetDepotsPage'
import FleetAlertsPage from '@/components/fleet/FleetAlertsPage'
import FleetReportsPage from '@/components/fleet/FleetReportsPage'
import FleetNotificationsPage from '@/components/fleet/FleetNotificationsPage'
import FleetProfilePage from '@/components/fleet/FleetProfilePage'

export default function FleetView() {
  const pathname = usePathname() || '/fleet'
  const segments = pathname.split('/').filter(Boolean)
  const subSection = segments[1] || ''
  const subId = segments[2] || ''
  const subAction = segments[3] || ''

  const renderContent = () => {
    // F2: Add vehicle (/fleet/vehicles/new)
    if (subSection === 'vehicles' && subId === 'new') {
      return <FleetAddVehiclePage />
    }

    // F3: Vehicle detail (/fleet/vehicles/[id])
    if (subSection === 'vehicles' && subId) {
      return <FleetVehicleDetailPage vehicleId={subId} />
    }

    // F1: Vehicles list (/fleet/vehicles)
    if (subSection === 'vehicles' && !subId) {
      return <FleetVehiclesPage />
    }

    // F5: New route (/fleet/routes/new)
    if (subSection === 'routes' && subId === 'new') {
      return <FleetNewRoutePage />
    }

    // F7: Charging plan (/fleet/routes/[id]/plan)
    if (subSection === 'routes' && subId && subAction === 'plan') {
      return <FleetChargingPlanPage routeId={subId} />
    }

    // F6: Route detail (/fleet/routes/[id])
    if (subSection === 'routes' && subId && !subAction) {
      return <FleetRouteDetailPage routeId={subId} />
    }

    // F4: Routes list (/fleet/routes)
    if (subSection === 'routes' && !subId) {
      return <FleetRoutesPage />
    }

    // F8: Recurring slots (/fleet/recurring)
    if (subSection === 'recurring') {
      return <FleetRecurringPage />
    }

    // F9: Depot chargers (/fleet/depots)
    if (subSection === 'depots') {
      return <FleetDepotsPage />
    }

    // F10: Alerts (/fleet/alerts)
    if (subSection === 'alerts') {
      return <FleetAlertsPage />
    }

    // F11: Reports (/fleet/reports)
    if (subSection === 'reports') {
      return <FleetReportsPage />
    }

    // F12: Notifications (/fleet/notifications)
    if (subSection === 'notifications') {
      return <FleetNotificationsPage />
    }

    // F13: Profile (/fleet/profile)
    if (subSection === 'profile') {
      return <FleetProfilePage />
    }

    // F0: Live map (/fleet)
    return <FleetLiveMapPage />
  }

  return <FleetLayout activeTab={subSection || 'map'}>{renderContent()}</FleetLayout>
}
