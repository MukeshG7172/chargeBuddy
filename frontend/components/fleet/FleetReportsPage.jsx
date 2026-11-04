'use client'

import { useState } from 'react'
import {
  BarChart3,
  Download,
  Printer,
  Calendar,
  Truck,
  Leaf,
  DollarSign,
  TrendingDown,
  Info,
} from 'lucide-react'
import {
  mockFleetReports,
  mockFleetVehicles,
  mockFleetCompany,
  USE_MOCKS,
} from '@/src/mocks/fleet'

export default function FleetReportsPage({ onShowToast }) {
  const [period, setPeriod] = useState('7_DAYS') // '7_DAYS' | '30_DAYS'
  const [selectedVehicleId, setSelectedVehicleId] = useState('ALL')

  const summary = mockFleetReports.summary

  // Export CSV handler
  const handleExportCsv = () => {
    const headers = ['Date', 'Cost Per Parcel (INR)', 'Parcels Delivered']
    const rows = mockFleetReports.costPerParcelTrend.map((t) => [t.date, t.cost, t.parcels])
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n')
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `ChargeBuddy_Fleet_Reports_${Date.now()}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    if (onShowToast) {
      onShowToast({
        type: 'success',
        message: 'Fleet dispatch reports exported as CSV.',
      })
    }
  }

  // Print PDF summary
  const handlePrintPdf = () => {
    window.print()
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
            Fleet Energy & Operational Reports
          </h1>
          <p style={{ fontSize: '13px', color: '#6F665D', margin: '4px 0 0 0' }}>
            Unit economics, electricity expenditure, depot vs community mix, and carbon abatement.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            onClick={handleExportCsv}
            style={{
              height: '38px',
              padding: '0 14px',
              background: '#ffffff',
              border: '1px solid #E4DED5',
              borderRadius: '6px',
              color: '#1E1915',
              fontSize: '13px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              cursor: 'pointer',
            }}
          >
            <Download size={14} /> Export CSV
          </button>

          <button
            onClick={handlePrintPdf}
            style={{
              height: '38px',
              padding: '0 14px',
              background: '#3A271C',
              border: 'none',
              borderRadius: '6px',
              color: '#ffffff',
              fontSize: '13px',
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              cursor: 'pointer',
            }}
          >
            <Printer size={14} /> Export PDF
          </button>
        </div>
      </div>

      {/* Filter Row: Period & Vehicle */}
      <div style={{ display: 'flex', gap: '12px', background: '#ffffff', padding: '12px 16px', borderRadius: '8px', border: '1px solid #E4DED5', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: '6px' }}>
          {['7_DAYS', '30_DAYS'].map((p) => {
            const isSelected = period === p
            return (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                style={{
                  height: '32px',
                  padding: '0 12px',
                  borderRadius: '4px',
                  border: '1px solid #E4DED5',
                  background: isSelected ? '#3A271C' : '#ffffff',
                  color: isSelected ? '#ffffff' : '#1E1915',
                  fontSize: '12px',
                  fontWeight: isSelected ? 600 : 500,
                  cursor: 'pointer',
                }}
              >
                {p === '7_DAYS' ? 'Past 7 Days' : 'Past 30 Days'}
              </button>
            )
          })}
        </div>

        <div style={{ height: '20px', width: '1px', background: '#E4DED5' }} />

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontSize: '12px', color: '#6F665D' }}>Vehicle:</span>
          <select
            value={selectedVehicleId}
            onChange={(e) => setSelectedVehicleId(e.target.value)}
            style={{ height: '32px', padding: '0 10px', background: '#F6F3EE', border: '1px solid #E4DED5', borderRadius: '4px', fontSize: '12px' }}
          >
            <option value="ALL">Entire Fleet Assets (8 vehicles)</option>
            {mockFleetVehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.reg} ({v.driver})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* KPI Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '14px' }}>
        <div style={{ background: '#ffffff', padding: '16px 18px', borderRadius: '8px', border: '1px solid #E4DED5' }}>
          <div style={{ fontSize: '11px', color: '#6F665D', textTransform: 'uppercase' }}>Delivered Packages</div>
          <div style={{ fontSize: '24px', fontWeight: 600, color: '#1E1915', marginTop: '4px', fontVariantNumeric: 'tabular-nums' }}>
            {summary.parcelsDelivered.toLocaleString()}
          </div>
          <div style={{ fontSize: '11px', color: '#2E7D4F', marginTop: '2px' }}>
            {summary.onTimeRate}% on-time SLA
          </div>
        </div>

        <div style={{ background: '#ffffff', padding: '16px 18px', borderRadius: '8px', border: '1px solid #E4DED5' }}>
          <div style={{ fontSize: '11px', color: '#6F665D', textTransform: 'uppercase' }}>Delivery Unit Cost</div>
          <div style={{ fontSize: '24px', fontWeight: 600, color: '#1E1915', marginTop: '4px', fontVariantNumeric: 'tabular-nums' }}>
            ₹{summary.costPerParcel.toFixed(2)}
          </div>
          <div style={{ fontSize: '11px', color: '#2E7D4F', marginTop: '2px' }}>
            -64% vs diesel baseline
          </div>
        </div>

        <div style={{ background: '#ffffff', padding: '16px 18px', borderRadius: '8px', border: '1px solid #E4DED5' }}>
          <div style={{ fontSize: '11px', color: '#6F665D', textTransform: 'uppercase' }}>Total Charging Spend</div>
          <div style={{ fontSize: '24px', fontWeight: 600, color: '#1E1915', marginTop: '4px', fontVariantNumeric: 'tabular-nums' }}>
            ₹{summary.chargingCostTotal.toLocaleString()}
          </div>
          <div style={{ fontSize: '11px', color: '#6F665D', marginTop: '2px' }}>
            Depot tariff blended ₹6.36
          </div>
        </div>

        <div style={{ background: '#ffffff', padding: '16px 18px', borderRadius: '8px', border: '1px solid #E4DED5' }}>
          <div style={{ fontSize: '11px', color: '#6F665D', textTransform: 'uppercase' }}>Energy Dispensed</div>
          <div style={{ fontSize: '24px', fontWeight: 600, color: '#1E1915', marginTop: '4px', fontVariantNumeric: 'tabular-nums' }}>
            {summary.energyKwhTotal} <span style={{ fontSize: '13px', fontWeight: 500 }}>kWh</span>
          </div>
          <div style={{ fontSize: '11px', color: '#6F665D', marginTop: '2px' }}>Across all charging bays</div>
        </div>

        <div style={{ background: '#ffffff', padding: '16px 18px', borderRadius: '8px', border: '1px solid #E4DED5' }}>
          <div style={{ fontSize: '11px', color: '#6F665D', textTransform: 'uppercase' }}>Net CO₂ Abatement</div>
          <div style={{ fontSize: '24px', fontWeight: 600, color: '#2E7D4F', marginTop: '4px', fontVariantNumeric: 'tabular-nums' }}>
            {summary.co2SavedKg} <span style={{ fontSize: '13px', fontWeight: 500 }}>kg</span>
          </div>
          <div style={{ fontSize: '11px', color: '#2E7D4F', marginTop: '2px' }}>Verified carbon credit</div>
        </div>
      </div>

      {/* Visual Analytics Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: '20px' }}>
        {/* Cost per parcel trend chart */}
        <div style={{ background: '#ffffff', borderRadius: '8px', border: '1px solid #E4DED5', padding: '20px 24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
            <div>
              <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
                Cost per Parcel Trend (Past 7 Days)
              </h3>
              <span style={{ fontSize: '12px', color: '#6F665D' }}>Electricity charge / parcel delivered</span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', height: '140px', gap: '14px' }}>
            {mockFleetReports.costPerParcelTrend.map((d) => {
              const heightPct = (d.cost / 4.0) * 100
              return (
                <div key={d.date} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end' }}>
                  <span style={{ fontSize: '11px', color: '#1E1915', fontWeight: 600, marginBottom: '4px', fontVariantNumeric: 'tabular-nums' }}>
                    ₹{d.cost}
                  </span>
                  <div
                    style={{
                      width: '100%',
                      maxWidth: '36px',
                      height: `${heightPct}%`,
                      background: '#3A271C',
                      borderRadius: '4px 4px 0 0',
                    }}
                    title={`${d.date}: ₹${d.cost} (${d.parcels} parcels)`}
                  />
                  <span style={{ fontSize: '11px', color: '#6F665D', marginTop: '6px' }}>{d.date}</span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Depot vs Community Charging Share */}
        <div style={{ background: '#ffffff', borderRadius: '8px', border: '1px solid #E4DED5', padding: '20px 24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#1E1915', margin: '0 0 4px 0' }}>
              Depot vs. Community Charging Mix
            </h3>
            <span style={{ fontSize: '12px', color: '#6F665D' }}>Energy consumption proportion</span>

            <div style={{ marginTop: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px' }}>
                  <span style={{ fontWeight: 600, color: '#1E1915' }}>Private Depot Chargers</span>
                  <span style={{ fontWeight: 600 }}>{mockFleetReports.depotVsCommunityShare.depotKwhPct}%</span>
                </div>
                <div style={{ width: '100%', height: '8px', background: '#F6F3EE', borderRadius: '4px', overflow: 'hidden' }}>
                  <div style={{ width: `${mockFleetReports.depotVsCommunityShare.depotKwhPct}%`, height: '100%', background: '#3A271C' }} />
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px' }}>
                  <span style={{ fontWeight: 600, color: '#1E1915' }}>Neighbourhood Community Plugs</span>
                  <span style={{ fontWeight: 600 }}>{mockFleetReports.depotVsCommunityShare.communityKwhPct}%</span>
                </div>
                <div style={{ width: '100%', height: '8px', background: '#F6F3EE', borderRadius: '4px', overflow: 'hidden' }}>
                  <div style={{ width: `${mockFleetReports.depotVsCommunityShare.communityKwhPct}%`, height: '100%', background: '#F0A500' }} />
                </div>
              </div>
            </div>
          </div>

          {/* Footnote */}
          <div style={{ padding: '12px', background: '#F6F3EE', borderRadius: '6px', border: '1px solid #E4DED5', fontSize: '11px', color: '#6F665D', lineHeight: 1.4 }}>
            <strong>CO₂ Calculation Methodology:</strong> kg CO₂ saved = km driven × (diesel van factor ({mockFleetCompany.dieselFactorKgPerKm} kg/km) − India grid emission factor ({mockFleetCompany.gridFactorKgPerKwh} kg/kWh ÷ {mockFleetCompany.evKmPerKwh} km/kWh)).
          </div>
        </div>
      </div>
    </div>
  )
}

