'use client'

import { mockFleetVehicles } from '@/data/mockFleet'

export default function FleetDetailDrawer({ selected = 0 }) {
  const van = mockFleetVehicles[selected] || mockFleetVehicles[0]

  return (
    <aside className="fleet-detail">
      <div className="detail-driver">
        <div className="ring">
          <b>{van.battery}%</b>
        </div>
        <div>
          <h2>{van.reg}</h2>
          <p>
            {van.driver} · Range left {van.rangeKm || 92} km
          </p>
        </div>
      </div>

      <h3>Route tracking</h3>
      <div className="timeline">
        <p className="done">
          <i />
          Depot departure · 8:00 AM
          <small>40 stops · 212 parcels</small>
        </p>
        <p className="done">
          <i />
          Stops 1 to 28 delivered
          <small>On time</small>
        </p>
        <p className="current">
          <i />
          Stop 29 · Anna Salai
          <small>3 parcels · ETA 2:10 PM</small>
        </p>
        <p>
          <i />
          Charge 20 min · Depot-B
          <small>11 kW, slot booked 3:00 PM</small>
        </p>
        <p>
          <i />
          Stops 30 to 40 and return
          <small>Expected 5:30 PM</small>
        </p>
      </div>

      <div className="detail-actions">
        <button>Re-route</button>
        <button>Call driver</button>
      </div>
    </aside>
  )
}

