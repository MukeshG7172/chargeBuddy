'use client'

import { useState } from 'react'
import dynamic from 'next/dynamic'
import FleetHeader from '@/components/fleet/FleetHeader'
import FleetSidebar from '@/components/fleet/FleetSidebar'
import FleetRouteAlert from '@/components/fleet/FleetRouteAlert'
import FleetDetailDrawer from '@/components/fleet/FleetDetailDrawer'

const DynamicOpenStreetMap = dynamic(() => import('@/components/map/OpenStreetMap'), {
  ssr: false,
  loading: () => (
    <div
      style={{
        height: '100%',
        minHeight: '640px',
        background: '#e8e4dc',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#6b625c',
        fontSize: '11px',
        fontWeight: 'bold',
      }}
    >
      Loading OpenStreetMap Fleet Grid…
    </div>
  ),
})

export default function FleetView() {
  const [selected, setSelected] = useState(0)

  return (
    <section className="fleet-layout">
      <FleetHeader activeTab="/fleet" />

      <div className="fleet-body">
        <FleetSidebar selected={selected} onSelect={setSelected} />

        <main className="fleet-main">
          <DynamicOpenStreetMap fleet={true} />
          <FleetRouteAlert
            alertText="EB-1103 may run out of charge before stop 30"
            suggestionText="Suggested: 20 min stop at Depot-B · charger, still on time"
            onApply={() => setSelected(2)}
          />
        </main>

        <FleetDetailDrawer selected={selected} />
      </div>
    </section>
  )
}

