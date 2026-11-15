'use client'

/**
 * Edit-route adapter for the redesigned charger-setup screen.
 *
 * The wizard itself lives in `components/host/HostAddChargerPage.jsx` so the
 * add flow (`/host/chargers/new`) and the edit flow
 * (`/host/chargers/[id]/setup`) share one implementation.
 */
import HostAddChargerPage from '@/components/host/HostAddChargerPage'

export default function ChargerSetupView({ chargerId = null, onShowToast }) {
  return <HostAddChargerPage chargerId={chargerId} onShowToast={onShowToast} />
}
