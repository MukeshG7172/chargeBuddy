'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import dynamic from 'next/dynamic'
import {
  Users,
  Zap,
  CalendarCheck,
  CreditCard,
  Leaf,
  FileCheck,
  AlertOctagon,
  Activity,
  ArrowRight,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
import {
  mockAdminVerifications,
  mockAdminDisputes,
  mockAdminPayments,
  mockAdminSystemHealth,
  USE_MOCKS,
} from '@/src/mocks/admin'

const DynamicMiniHeatmap = dynamic(() => import('@/components/map/OpenStreetMap'), {
  ssr: false,
  loading: () => <div style={{ height: '220px', background: '#e8e4dc', borderRadius: '6px' }} />,
})

export default function AdminOverviewPage() {
  const router = useRouter()
  const [period, setPeriod] = useState('7_DAYS') // 'TODAY' | '7_DAYS' | '30_DAYS'

  const pendingVerifications = mockAdminVerifications.filter((v) => v.status === 'Pending').length
  const openDisputes = mockAdminDisputes.filter((d) => d.status === 'Open' || d.status === 'Under review').length
  const overdueDisputes = mockAdminDisputes.filter((d) => d.slaBadge === 'OVERDUE').length
  const failedDeadLetters = mockAdminSystemHealth.deadLetters.length
  const failedPayments = mockAdminPayments.filter((p) => p.status === 'Failed').length

  const hasNeedsAttention = pendingVerifications > 0 || openDisputes > 0 || failedDeadLetters > 0 || failedPayments > 0

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      {/* Header & Period Selector */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
            Platform Overview
          </h1>
          <p style={{ fontSize: '13px', color: '#6F665D', margin: '4px 0 0 0' }}>
            System-wide operational metrics, safety queues, and grid charging utilization.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '6px', background: '#ffffff', padding: '4px', borderRadius: '6px', border: '1px solid #E4DED5' }}>
          {[
            { key: 'TODAY', label: 'Today' },
            { key: '7_DAYS', label: 'Past 7 Days' },
            { key: '30_DAYS', label: 'Past 30 Days' },
          ].map((p) => {
            const isSelected = period === p.key
            return (
              <button
                key={p.key}
                onClick={() => setPeriod(p.key)}
                style={{
                  height: '30px',
                  padding: '0 12px',
                  borderRadius: '4px',
                  border: 'none',
                  background: isSelected ? '#3A271C' : 'transparent',
                  color: isSelected ? '#ffffff' : '#6F665D',
                  fontSize: '12px',
                  fontWeight: isSelected ? 600 : 500,
                  cursor: 'pointer',
                }}
              >
                {p.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* KPI Strip (6 values) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '14px' }}>
        <div style={{ background: '#ffffff', padding: '16px 18px', borderRadius: '8px', border: '1px solid #E4DED5' }}>
          <div style={{ fontSize: '11px', color: '#6F665D', textTransform: 'uppercase' }}>Active EV Drivers & Hosts</div>
          <div style={{ fontSize: '24px', fontWeight: 600, color: '#1E1915', marginTop: '4px', fontVariantNumeric: 'tabular-nums' }}>
            1,420
          </div>
          <div style={{ fontSize: '11px', color: '#2E7D4F', marginTop: '2px' }}>+38 verified this week</div>
        </div>

        <div style={{ background: '#ffffff', padding: '16px 18px', borderRadius: '8px', border: '1px solid #E4DED5' }}>
          <div style={{ fontSize: '11px', color: '#6F665D', textTransform: 'uppercase' }}>Active Plugs Online</div>
          <div style={{ fontSize: '24px', fontWeight: 600, color: '#1E1915', marginTop: '4px', fontVariantNumeric: 'tabular-nums' }}>
            184
          </div>
          <div style={{ fontSize: '11px', color: '#6F665D', marginTop: '2px' }}>Across 42 Chennai grid cells</div>
        </div>

        <div style={{ background: '#ffffff', padding: '16px 18px', borderRadius: '8px', border: '1px solid #E4DED5' }}>
          <div style={{ fontSize: '11px', color: '#6F665D', textTransform: 'uppercase' }}>Completed Bookings</div>
          <div style={{ fontSize: '24px', fontWeight: 600, color: '#1E1915', marginTop: '4px', fontVariantNumeric: 'tabular-nums' }}>
            428
          </div>
          <div style={{ fontSize: '11px', color: '#2E7D4F', marginTop: '2px' }}>96.8% fulfillment rate</div>
        </div>

        <div style={{ background: '#ffffff', padding: '16px 18px', borderRadius: '8px', border: '1px solid #E4DED5' }}>
          <div style={{ fontSize: '11px', color: '#6F665D', textTransform: 'uppercase' }}>Energy Dispensed</div>
          <div style={{ fontSize: '24px', fontWeight: 600, color: '#1E1915', marginTop: '4px', fontVariantNumeric: 'tabular-nums' }}>
            4,850.5 <span style={{ fontSize: '13px', fontWeight: 500 }}>kWh</span>
          </div>
          <div style={{ fontSize: '11px', color: '#6F665D', marginTop: '2px' }}>Avg session 11.3 kWh</div>
        </div>

        <div style={{ background: '#ffffff', padding: '16px 18px', borderRadius: '8px', border: '1px solid #E4DED5' }}>
          <div style={{ fontSize: '11px', color: '#6F665D', textTransform: 'uppercase' }}>Gross Platform Value</div>
          <div style={{ fontSize: '24px', fontWeight: 600, color: '#1E1915', marginTop: '4px', fontVariantNumeric: 'tabular-nums' }}>
            ₹62,450.00
          </div>
          <div style={{ fontSize: '11px', color: '#2E7D4F', marginTop: '2px' }}>8% platform fee: ₹4,996</div>
        </div>

        <div style={{ background: '#ffffff', padding: '16px 18px', borderRadius: '8px', border: '1px solid #E4DED5' }}>
          <div style={{ fontSize: '11px', color: '#6F665D', textTransform: 'uppercase' }}>CO₂ Emissions Abated</div>
          <div style={{ fontSize: '24px', fontWeight: 600, color: '#2E7D4F', marginTop: '4px', fontVariantNumeric: 'tabular-nums' }}>
            1,840 <span style={{ fontSize: '13px', fontWeight: 500 }}>kg</span>
          </div>
          <div style={{ fontSize: '11px', color: '#6F665D', marginTop: '2px' }}>vs diesel combustion</div>
        </div>
      </div>

      {/* "Needs Attention" Row of 4 Cards */}
      <div>
        <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#1E1915', margin: '0 0 10px 0' }}>
          Operational Work Queues (Needs Attention)
        </h3>

        {!hasNeedsAttention ? (
          <div style={{ background: '#ffffff', padding: '24px', borderRadius: '8px', border: '1px solid #E4DED5', textAlign: 'center', color: '#6F665D' }}>
            Nothing needs attention. All queues clear!
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
            {/* Card 1: Pending KYC */}
            <div
              onClick={() => router.push('/admin/verifications')}
              style={{
                background: '#ffffff',
                borderRadius: '8px',
                border: '1px solid #E4DED5',
                padding: '16px 18px',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.borderColor = '#3A271C')}
              onMouseLeave={(e) => (e.currentTarget.style.borderColor = '#E4DED5')}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '12px', fontWeight: 600, color: '#6F665D' }}>Pending KYC Reviews</span>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#F0A500' }} />
              </div>
              <div style={{ fontSize: '26px', fontWeight: 700, color: '#1E1915', marginTop: '4px', fontVariantNumeric: 'tabular-nums' }}>
                {pendingVerifications}
              </div>
              <div style={{ fontSize: '12px', color: '#9A5B00', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                2 pending &gt; 48 hours →
              </div>
            </div>

            {/* Card 2: Open Disputes */}
            <div
              onClick={() => router.push('/admin/disputes')}
              style={{
                background: '#ffffff',
                borderRadius: '8px',
                border: overdueDisputes > 0 ? '1px solid #fad9a6' : '1px solid #E4DED5',
                padding: '16px 18px',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.borderColor = '#9B2C1F')}
              onMouseLeave={(e) => (e.currentTarget.style.borderColor = overdueDisputes > 0 ? '#fad9a6' : '#E4DED5')}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '12px', fontWeight: 600, color: '#6F665D' }}>Open Disputes</span>
                {overdueDisputes > 0 && (
                  <span style={{ background: '#9B2C1F', color: '#ffffff', fontSize: '10px', fontWeight: 700, padding: '1px 5px', borderRadius: '4px' }}>
                    {overdueDisputes} OVERDUE
                  </span>
                )}
              </div>
              <div style={{ fontSize: '26px', fontWeight: 700, color: overdueDisputes > 0 ? '#9B2C1F' : '#1E1915', marginTop: '4px', fontVariantNumeric: 'tabular-nums' }}>
                {openDisputes}
              </div>
              <div style={{ fontSize: '12px', color: '#9B2C1F', marginTop: '2px' }}>
                48h SLA response timer active →
              </div>
            </div>

            {/* Card 3: Dead Letter Queue */}
            <div
              onClick={() => router.push('/admin/system')}
              style={{
                background: '#ffffff',
                borderRadius: '8px',
                border: '1px solid #E4DED5',
                padding: '16px 18px',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.borderColor = '#3A271C')}
              onMouseLeave={(e) => (e.currentTarget.style.borderColor = '#E4DED5')}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '12px', fontWeight: 600, color: '#6F665D' }}>RabbitMQ DLQ Messages</span>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#9B2C1F' }} />
              </div>
              <div style={{ fontSize: '26px', fontWeight: 700, color: '#1E1915', marginTop: '4px', fontVariantNumeric: 'tabular-nums' }}>
                {failedDeadLetters}
              </div>
              <div style={{ fontSize: '12px', color: '#6F665D', marginTop: '2px' }}>
                Failed async notifications →
              </div>
            </div>

            {/* Card 4: Failed Payments */}
            <div
              onClick={() => router.push('/admin/payments?status=Failed')}
              style={{
                background: '#ffffff',
                borderRadius: '8px',
                border: '1px solid #E4DED5',
                padding: '16px 18px',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.borderColor = '#3A271C')}
              onMouseLeave={(e) => (e.currentTarget.style.borderColor = '#E4DED5')}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '12px', fontWeight: 600, color: '#6F665D' }}>Failed UPI Transactions</span>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#9B2C1F' }} />
              </div>
              <div style={{ fontSize: '26px', fontWeight: 700, color: '#1E1915', marginTop: '4px', fontVariantNumeric: 'tabular-nums' }}>
                {failedPayments}
              </div>
              <div style={{ fontSize: '12px', color: '#6F665D', marginTop: '2px' }}>
                Requires manual reconciliation →
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Charts & Heatmap Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '20px' }}>
        {/* Daily Bookings Chart */}
        <div style={{ background: '#ffffff', borderRadius: '8px', border: '1px solid #E4DED5', padding: '20px 24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <div>
              <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
                Daily Bookings & Cancellations
              </h3>
              <span style={{ fontSize: '12px', color: '#6F665D' }}>Past 7 days volume across Chennai network</span>
            </div>
            <div style={{ display: 'flex', gap: '12px', fontSize: '12px' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#1E1915' }}>
                <span style={{ width: '10px', height: '10px', background: '#3A271C', borderRadius: '2px' }} /> Completed
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#9B2C1F' }}>
                <span style={{ width: '10px', height: '10px', background: '#9B2C1F', borderRadius: '2px' }} /> Cancelled
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', height: '150px', gap: '12px' }}>
            {[
              { day: 'Wed', count: 58, cancelled: 2 },
              { day: 'Thu', count: 64, cancelled: 3 },
              { day: 'Fri', count: 72, cancelled: 4 },
              { day: 'Sat', count: 85, cancelled: 5 },
              { day: 'Sun', count: 90, cancelled: 6 },
              { day: 'Mon', count: 61, cancelled: 2 },
              { day: 'Tue', count: 68, cancelled: 3 },
            ].map((d) => {
              const hPct = (d.count / 100) * 100
              const cHund = (d.cancelled / 10) * 20
              return (
                <div key={d.day} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end' }}>
                  <span style={{ fontSize: '10px', color: '#1E1915', fontWeight: 600, marginBottom: '4px', fontVariantNumeric: 'tabular-nums' }}>
                    {d.count}
                  </span>
                  <div
                    style={{
                      width: '100%',
                      maxWidth: '32px',
                      height: `${hPct}%`,
                      background: '#3A271C',
                      borderRadius: '4px 4px 0 0',
                    }}
                  />
                  <span style={{ fontSize: '11px', color: '#6F665D', marginTop: '6px' }}>{d.day}</span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Mini Grid Density Map */}
        <div style={{ background: '#ffffff', borderRadius: '8px', border: '1px solid #E4DED5', padding: '20px 24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
                Chennai Grid Cell Density
              </h3>
              <button
                onClick={() => router.push('/admin/analytics')}
                style={{ background: 'none', border: 'none', color: '#3A271C', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
              >
                View full heat map →
              </button>
            </div>
            <p style={{ fontSize: '12px', color: '#6F665D', margin: '0 0 12px 0' }}>
              Active residential and commercial chargers aggregated by geohash cluster.
            </p>
          </div>

          <div style={{ height: '160px', borderRadius: '6px', overflow: 'hidden' }}>
            <DynamicMiniHeatmap fleet={true} />
          </div>
        </div>
      </div>
    </div>
  )
}
