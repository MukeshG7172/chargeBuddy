'use client'

import { useState } from 'react'
import {
  BarChart3,
  TrendingUp,
  MapPin,
  Calendar,
  Zap,
  ArrowUpRight,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react'

export default function AdminAnalyticsPage() {
  const [dateRange, setDateRange] = useState('30d')

  // Chennai Grid Cells Supply vs Demand data
  const gridCells = [
    { cell: 'OMR Sholinganallur', searches: 1420, chargers: 4, gapRatio: '355 : 1', risk: 'CRITICAL', incentive: '₹2,500' },
    { cell: 'Velachery Station Area', searches: 980, chargers: 5, gapRatio: '196 : 1', risk: 'HIGH', incentive: '₹2,000' },
    { cell: 'Porur Junction', searches: 840, chargers: 3, gapRatio: '280 : 1', risk: 'CRITICAL', incentive: '₹2,500' },
    { cell: 'Guindy Industrial Estate', searches: 710, chargers: 6, gapRatio: '118 : 1', risk: 'MODERATE', incentive: '₹1,500' },
    { cell: 'T. Nagar Commercial', searches: 1250, chargers: 9, gapRatio: '138 : 1', risk: 'HIGH', incentive: '₹1,500' },
    { cell: 'Tambaram East', searches: 620, chargers: 3, gapRatio: '206 : 1', risk: 'HIGH', incentive: '₹2,000' },
    { cell: 'Anna Nagar West', searches: 890, chargers: 8, gapRatio: '111 : 1', risk: 'MODERATE', incentive: '₹1,000' },
    { cell: 'Adyar Besant Nagar', searches: 540, chargers: 7, gapRatio: '77 : 1', risk: 'BALANCED', incentive: '₹500' },
  ]

  const hourlyDistribution = [
    { hour: '06:00', pct: 12 },
    { hour: '08:00', pct: 35 },
    { hour: '10:00', pct: 48 },
    { hour: '12:00', pct: 55 },
    { hour: '14:00', pct: 42 },
    { hour: '16:00', pct: 68 },
    { hour: '18:00', pct: 94 },
    { hour: '20:00', pct: 88 },
    { hour: '22:00', pct: 50 },
    { hour: '00:00', pct: 22 },
  ]

  return (
    <div style={{ maxWidth: '1240px', margin: '0 auto' }}>
      {/* Title & Date Range */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 600, color: '#1E1915', margin: '0 0 4px 0' }}>
            Grid Analytics & Demand Heat Map
          </h1>
          <p style={{ fontSize: '13px', color: '#6F665D', margin: 0 }}>
            Macro telemetry, community charger utilization and localized geographic supply bottlenecks.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '6px', background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '6px', padding: '3px' }}>
          {['7d', '30d', '90d', 'all'].map((r) => (
            <button
              key={r}
              onClick={() => setDateRange(r)}
              style={{
                height: '28px',
                padding: '0 12px',
                border: 'none',
                borderRadius: '4px',
                background: dateRange === r ? '#3A271C' : 'transparent',
                color: dateRange === r ? '#ffffff' : '#6F665D',
                fontWeight: 600,
                fontSize: '12px',
                cursor: 'pointer',
              }}
            >
              {r.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '16px',
          marginBottom: '20px',
        }}
      >
        <div style={{ background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '8px', padding: '16px' }}>
          <div style={{ fontSize: '12px', color: '#6F665D', marginBottom: '4px' }}>Gross Merchandise Value</div>
          <div style={{ fontSize: '22px', fontWeight: 600, color: '#1E1915', fontVariantNumeric: 'tabular-nums' }}>
            ₹14,80,200
          </div>
          <div style={{ fontSize: '11px', color: '#2E7D4F', marginTop: '4px', fontWeight: 500 }}>
            +18.4% vs previous period
          </div>
        </div>

        <div style={{ background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '8px', padding: '16px' }}>
          <div style={{ fontSize: '12px', color: '#6F665D', marginBottom: '4px' }}>Platform Net Commission</div>
          <div style={{ fontSize: '22px', fontWeight: 600, color: '#1E1915', fontVariantNumeric: 'tabular-nums' }}>
            ₹1,77,624
          </div>
          <div style={{ fontSize: '11px', color: '#2E7D4F', marginTop: '4px', fontWeight: 500 }}>
            12.0% blended take-rate
          </div>
        </div>

        <div style={{ background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '8px', padding: '16px' }}>
          <div style={{ fontSize: '12px', color: '#6F665D', marginBottom: '4px' }}>Energy Delivered (kWh)</div>
          <div style={{ fontSize: '22px', fontWeight: 600, color: '#1E1915', fontVariantNumeric: 'tabular-nums' }}>
            92,512 kWh
          </div>
          <div style={{ fontSize: '11px', color: '#6F665D', marginTop: '4px' }}>
            ~74 tonnes CO2 prevented
          </div>
        </div>

        <div style={{ background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '8px', padding: '16px' }}>
          <div style={{ fontSize: '12px', color: '#6F665D', marginBottom: '4px' }}>Network Utilization</div>
          <div style={{ fontSize: '22px', fontWeight: 600, color: '#1E1915', fontVariantNumeric: 'tabular-nums' }}>
            68.4%
          </div>
          <div style={{ fontSize: '11px', color: '#2E7D4F', marginTop: '4px', fontWeight: 500 }}>
            +6.2% peak saturation
          </div>
        </div>
      </div>

      {/* Hourly Demand Profile */}
      <div
        style={{
          background: '#ffffff',
          border: '1px solid #E4DED5',
          borderRadius: '8px',
          padding: '20px',
          marginBottom: '20px',
        }}
      >
        <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '4px', color: '#1E1915' }}>
          Network Load & Driver Demand Profile (24-Hour Curve)
        </h3>
        <p style={{ fontSize: '12px', color: '#6F665D', margin: '0 0 20px 0' }}>
          Peak demand occurs between 18:00 and 21:00 as drivers recharge upon returning home or concluding shifts.
        </p>

        <div style={{ display: 'flex', alignItems: 'flex-end', gap: '16px', height: '140px', borderBottom: '1px solid #E4DED5', paddingBottom: '8px' }}>
          {hourlyDistribution.map((h) => (
            <div key={h.hour} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end' }}>
              <span style={{ fontSize: '11px', fontWeight: 600, marginBottom: '4px', color: h.pct > 80 ? '#9B2C1F' : '#3A271C' }}>
                {h.pct}%
              </span>
              <div
                style={{
                  width: '100%',
                  background: h.pct > 80 ? '#F0A500' : '#3A271C',
                  height: `${h.pct}%`,
                  borderRadius: '4px 4px 0 0',
                }}
              />
              <span style={{ fontSize: '11px', color: '#6F665D', marginTop: '8px' }}>{h.hour}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Underserved Grid Cells Supply-Demand Bottleneck Table */}
      <div style={{ background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '8px', overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #E4DED5', background: '#F6F3EE' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 600, margin: '0 0 4px 0', color: '#1E1915' }}>
            Top Under-Served Chennai Micro-Markets (Host Expansion Targets)
          </h3>
          <p style={{ fontSize: '12px', color: '#6F665D', margin: 0 }}>
            Geographic areas with the highest unmet driver search requests and proposed host onboarding bounty.
          </p>
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
          <thead>
            <tr style={{ background: '#ffffff', borderBottom: '1px solid #E4DED5', color: '#6F665D' }}>
              <th style={{ padding: '12px 16px', fontWeight: 600 }}>Micro-Market Locality</th>
              <th style={{ padding: '12px 16px', fontWeight: 600, textAlign: 'right' }}>Daily Driver Searches</th>
              <th style={{ padding: '12px 16px', fontWeight: 600, textAlign: 'right' }}>Active Chargers</th>
              <th style={{ padding: '12px 16px', fontWeight: 600, textAlign: 'right' }}>Deficit Ratio</th>
              <th style={{ padding: '12px 16px', fontWeight: 600 }}>Bottleneck Severity</th>
              <th style={{ padding: '12px 16px', fontWeight: 600, textAlign: 'right' }}>Host Bounty</th>
            </tr>
          </thead>
          <tbody>
            {gridCells.map((cell) => (
              <tr key={cell.cell} style={{ borderBottom: '1px solid #E4DED5' }}>
                <td style={{ padding: '12px 16px', fontWeight: 600, color: '#3A271C' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <MapPin size={14} color="#6F665D" />
                    <span>{cell.cell}</span>
                  </div>
                </td>
                <td style={{ padding: '12px 16px', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                  {cell.searches.toLocaleString('en-IN')}
                </td>
                <td style={{ padding: '12px 16px', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                  {cell.chargers}
                </td>
                <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                  {cell.gapRatio}
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: '4px',
                      background:
                        cell.risk === 'CRITICAL'
                          ? '#FDE8E8'
                          : cell.risk === 'HIGH'
                          ? '#FFF4E5'
                          : cell.risk === 'MODERATE'
                          ? '#F0EFEA'
                          : '#EBF5EE',
                      color:
                        cell.risk === 'CRITICAL'
                          ? '#9B2C1F'
                          : cell.risk === 'HIGH'
                          ? '#9A5B00'
                          : cell.risk === 'MODERATE'
                          ? '#6F665D'
                          : '#2E7D4F',
                    }}
                  >
                    {cell.risk}
                  </span>
                </td>
                <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 600, color: '#2E7D4F', fontVariantNumeric: 'tabular-nums' }}>
                  {cell.incentive}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

