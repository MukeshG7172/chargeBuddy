'use client'

import { useState, useEffect } from 'react'
import {
  TrendingUp,
  DollarSign,
  Zap,
  Calendar,
  CreditCard,
  ArrowUpRight,
  ChevronRight,
  X,
  Edit2,
  CheckCircle2,
  Clock,
  Download,
  AlertCircle,
} from 'lucide-react'
import { mockHostEarnings, mockHostBookings, USE_MOCKS } from '@/src/mocks/host'
import { apiGet } from '@/lib/api'

export default function HostEarningsPage({ onShowToast }) {
  const [period, setPeriod] = useState('THIS_MONTH') // 'THIS_MONTH' | 'LAST_MONTH'
  const [selectedPayout, setSelectedPayout] = useState(null)
  const [showEditUpi, setShowEditUpi] = useState(false)
  const [upiId, setUpiId] = useState(mockHostEarnings.payoutUpiId)
  const [tempUpiId, setTempUpiId] = useState(mockHostEarnings.payoutUpiId)
  const [upiError, setUpiError] = useState('')
  const [savingUpi, setSavingUpi] = useState(false)
  const [walletData, setWalletData] = useState(null)

  // Fetch host wallet and settlement ledger
  useEffect(() => {
    let isMounted = true
    async function loadWallet() {
      try {
        const res = await apiGet('/payments/wallet')
        const data = res?.data || res
        if (isMounted && data && data.walletBalance != null) {
          setWalletData(data)
          if (data.upiVpa) {
            setUpiId(data.upiVpa)
            setTempUpiId(data.upiVpa)
          }
        }
      } catch (err) {
        console.warn('HostEarningsPage: Failed to load host wallet:', err)
      }
    }
    loadWallet()
    return () => {
      isMounted = false
    }
  }, [])

  const summary = period === 'THIS_MONTH' ? mockHostEarnings.summary.thisMonth : mockHostEarnings.summary.lastMonth
  const netEarnings = walletData?.walletBalance != null ? Number(walletData.walletBalance) : summary.netEarnings
  const grossEarnings = walletData?.lifetimeEarnings != null ? Number(walletData.lifetimeEarnings) : summary.grossEarnings
  const platformFee = +(grossEarnings * 0.05).toFixed(2)
  const sessionsCount = walletData?.totalSettledSessions != null ? walletData.totalSettledSessions : summary.sessionsCount

  // Save UPI handler
  const handleSaveUpi = (e) => {
    e.preventDefault()
    setUpiError('')
    const upiRegex = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/
    if (!upiRegex.test(tempUpiId.trim())) {
      setUpiError('Please enter a valid UPI ID (e.g. yourname@okhdfcbank or phone@paytm).')
      return
    }

    setSavingUpi(true)
    setTimeout(() => {
      setSavingUpi(false)
      setUpiId(tempUpiId.trim())
      setShowEditUpi(false)
      if (onShowToast) {
        onShowToast({
          type: 'success',
          message: 'Payout UPI ID successfully updated. Future Friday settlements will route here.',
        })
      }
    }, 500)
  }

  // Max daily earning for chart bar scale
  const maxDayGross = Math.max(...mockHostEarnings.dailyEarnings.map((d) => d.gross), 600)

  return (
    <div style={{ maxWidth: '1120px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header & Period Switcher */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
            Earnings & Settlements
          </h1>
          <p style={{ fontSize: '13px', color: '#6F665D', margin: '4px 0 0 0' }}>
            Transparent accounting of energy sales, 8% platform fee, and direct UPI deposits.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={() => setPeriod('THIS_MONTH')}
            style={{
              padding: '8px 14px',
              borderRadius: '6px',
              border: '1px solid #E4DED5',
              background: period === 'THIS_MONTH' ? '#3A271C' : '#ffffff',
              color: period === 'THIS_MONTH' ? '#ffffff' : '#1E1915',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            This month (Nov 2026)
          </button>
          <button
            onClick={() => setPeriod('LAST_MONTH')}
            style={{
              padding: '8px 14px',
              borderRadius: '6px',
              border: '1px solid #E4DED5',
              background: period === 'LAST_MONTH' ? '#3A271C' : '#ffffff',
              color: period === 'LAST_MONTH' ? '#ffffff' : '#1E1915',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Last month (Oct 2026)
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
        <div style={{ background: '#ffffff', padding: '18px 20px', borderRadius: '8px', border: '1px solid #E4DED5' }}>
          <div style={{ fontSize: '12px', color: '#6F665D', fontWeight: 500 }}>Net Take-Home (Wallet)</div>
          <div style={{ fontSize: '26px', fontWeight: 600, color: '#1E1915', marginTop: '6px', fontVariantNumeric: 'tabular-nums' }}>
            ₹{netEarnings.toFixed(2)}
          </div>
          <div style={{ fontSize: '12px', color: '#2E7D4F', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <TrendingUp size={13} /> Direct UPI Host Settlement
          </div>
        </div>

        <div style={{ background: '#ffffff', padding: '18px 20px', borderRadius: '8px', border: '1px solid #E4DED5' }}>
          <div style={{ fontSize: '12px', color: '#6F665D', fontWeight: 500 }}>Gross EV Energy Sales</div>
          <div style={{ fontSize: '26px', fontWeight: 600, color: '#1E1915', marginTop: '6px', fontVariantNumeric: 'tabular-nums' }}>
            ₹{grossEarnings.toFixed(2)}
          </div>
          <div style={{ fontSize: '12px', color: '#6F665D', marginTop: '4px' }}>
            Platform fee (5%): -₹{platformFee.toFixed(2)}
          </div>
        </div>

        <div style={{ background: '#ffffff', padding: '18px 20px', borderRadius: '8px', border: '1px solid #E4DED5' }}>
          <div style={{ fontSize: '12px', color: '#6F665D', fontWeight: 500 }}>Dispensed Electricity</div>
          <div style={{ fontSize: '26px', fontWeight: 600, color: '#1E1915', marginTop: '6px', fontVariantNumeric: 'tabular-nums' }}>
            {summary.kwhDelivered} <span style={{ fontSize: '14px', fontWeight: 500 }}>kWh</span>
          </div>
          <div style={{ fontSize: '12px', color: '#6F665D', marginTop: '4px' }}>
            Across {sessionsCount} charging sessions
          </div>
        </div>

        <div style={{ background: '#ffffff', padding: '18px 20px', borderRadius: '8px', border: '1px solid #E4DED5' }}>
          <div style={{ fontSize: '12px', color: '#6F665D', fontWeight: 500 }}>Plug Occupancy Rate</div>
          <div style={{ fontSize: '26px', fontWeight: 600, color: '#1E1915', marginTop: '6px', fontVariantNumeric: 'tabular-nums' }}>
            {summary.utilisationRate}%
          </div>
          <div style={{ fontSize: '12px', color: '#9A5B00', marginTop: '4px' }}>
            ★ {summary.avgRating} average host rating
          </div>
        </div>
      </div>

      {/* Daily Earnings Bar Chart & Payout Account card */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '20px' }}>
        {/* Daily chart */}
        <div style={{ background: '#ffffff', padding: '20px 24px', borderRadius: '8px', border: '1px solid #E4DED5' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
              Daily Net Earnings (Past 7 Days)
            </h3>
            <span style={{ fontSize: '12px', color: '#6F665D' }}>Updated hourly</span>
          </div>

          {/* Bar Chart Container */}
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', height: '160px', paddingBottom: '10px', gap: '12px' }}>
            {mockHostEarnings.dailyEarnings.map((day) => {
              const heightPercent = (day.gross / maxDayGross) * 100
              const labelDate = new Date(day.date).toLocaleDateString('en-US', { weekday: 'short' })
              return (
                <div key={day.date} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end' }}>
                  <div style={{ fontSize: '11px', color: '#6F665D', marginBottom: '6px', fontVariantNumeric: 'tabular-nums' }}>
                    ₹{day.gross}
                  </div>
                  <div
                    style={{
                      width: '100%',
                      maxWidth: '36px',
                      height: `${heightPercent}%`,
                      background: '#3A271C',
                      borderRadius: '4px 4px 0 0',
                      transition: 'height 0.3s ease',
                    }}
                    title={`${day.date}: ₹${day.gross} (${day.kwh} kWh)`}
                  />
                  <div style={{ fontSize: '11px', color: '#1E1915', fontWeight: 500, marginTop: '8px' }}>
                    {labelDate}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Payout Account Configuration */}
        <div style={{ background: '#ffffff', padding: '20px 24px', borderRadius: '8px', border: '1px solid #E4DED5', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
                Payout Account
              </h3>
              <button
                onClick={() => {
                  setTempUpiId(upiId)
                  setUpiError('')
                  setShowEditUpi(true)
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#3A271C',
                  fontSize: '12px',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  cursor: 'pointer',
                  padding: 0,
                }}
              >
                <Edit2 size={13} /> Edit
              </button>
            </div>

            <div style={{ background: '#F6F3EE', padding: '14px', borderRadius: '6px', border: '1px solid #E4DED5', marginBottom: '14px' }}>
              <div style={{ fontSize: '11px', color: '#6F665D', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                UPI ID (Instant Auto-Credit)
              </div>
              <div style={{ fontSize: '14px', fontWeight: 600, color: '#1E1915', marginTop: '4px', wordBreak: 'break-all' }}>
                {upiId}
              </div>
              <div style={{ fontSize: '11px', color: '#2E7D4F', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '6px' }}>
                <CheckCircle2 size={12} /> Verified & Active
              </div>
            </div>

            <div style={{ fontSize: '12px', color: '#6F665D', lineHeight: 1.5 }}>
              Payouts are auto-dispatched every <strong>Friday by 6:00 PM IST</strong> without transfer fees.
            </div>
          </div>

          <div style={{ fontSize: '11px', color: '#6F665D', borderTop: '1px solid #E4DED5', paddingTop: '12px', marginTop: '12px' }}>
            GST invoice certificates for the 8% fee are emailed monthly to your registered address.
          </div>
        </div>
      </div>

      {/* Per-Charger Revenue Breakdown */}
      <div style={{ background: '#ffffff', borderRadius: '8px', border: '1px solid #E4DED5', overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #E4DED5' }}>
          <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
            Revenue Breakdown by Charger
          </h3>
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
          <thead>
            <tr style={{ background: '#FBF9F6', borderBottom: '1px solid #E4DED5', color: '#6F665D', fontSize: '12px', fontWeight: 600 }}>
              <th style={{ padding: '12px 16px' }}>Charger</th>
              <th style={{ padding: '12px 16px' }}>Sessions</th>
              <th style={{ padding: '12px 16px' }}>Energy Delivered</th>
              <th style={{ padding: '12px 16px', textAlign: 'right' }}>Gross Revenue</th>
              <th style={{ padding: '12px 16px', textAlign: 'right' }}>Net Host Share (92%)</th>
            </tr>
          </thead>
          <tbody>
            {mockHostEarnings.chargerBreakdown.map((ch) => (
              <tr key={ch.id} style={{ borderBottom: '1px solid #E4DED5' }}>
                <td style={{ padding: '14px 16px', fontWeight: 600, color: '#1E1915' }}>{ch.name}</td>
                <td style={{ padding: '14px 16px', fontVariantNumeric: 'tabular-nums' }}>{ch.sessions}</td>
                <td style={{ padding: '14px 16px', fontVariantNumeric: 'tabular-nums' }}>{ch.kwh} kWh</td>
                <td style={{ padding: '14px 16px', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                  ₹{ch.gross.toFixed(2)}
                </td>
                <td style={{ padding: '14px 16px', textAlign: 'right', fontWeight: 600, color: '#1E1915', fontVariantNumeric: 'tabular-nums' }}>
                  ₹{ch.net.toFixed(2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Payouts History Table */}
      <div style={{ background: '#ffffff', borderRadius: '8px', border: '1px solid #E4DED5', overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #E4DED5', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
              Payout Settlements
            </h3>
            <p style={{ fontSize: '12px', color: '#6F665D', margin: '2px 0 0 0' }}>
              Direct bank transfers dispatched via NPCI UPI Rails
            </p>
          </div>
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
          <thead>
            <tr style={{ background: '#FBF9F6', borderBottom: '1px solid #E4DED5', color: '#6F665D', fontSize: '12px', fontWeight: 600 }}>
              <th style={{ padding: '12px 16px' }}>Payout ID</th>
              <th style={{ padding: '12px 16px' }}>Date</th>
              <th style={{ padding: '12px 16px' }}>UPI Reference</th>
              <th style={{ padding: '12px 16px' }}>Status</th>
              <th style={{ padding: '12px 16px', textAlign: 'right' }}>Amount</th>
              <th style={{ padding: '12px 16px', width: '90px' }}></th>
            </tr>
          </thead>
          <tbody>
            {mockHostEarnings.payouts.map((po) => (
              <tr
                key={po.id}
                onClick={() => setSelectedPayout(po)}
                style={{ borderBottom: '1px solid #E4DED5', cursor: 'pointer', transition: 'background 0.15s ease' }}
                onMouseEnter={(e) => (e.currentTarget.style.background = '#F6F3EE')}
                onMouseLeave={(e) => (e.currentTarget.style.background = '#ffffff')}
              >
                <td style={{ padding: '14px 16px', fontWeight: 600, color: '#1E1915', fontVariantNumeric: 'tabular-nums' }}>
                  {po.id}
                </td>
                <td style={{ padding: '14px 16px', color: '#6F665D' }}>{po.date}</td>
                <td style={{ padding: '14px 16px', fontFamily: 'monospace', fontSize: '12px', color: '#1E1915' }}>
                  {po.upiReference}
                </td>
                <td style={{ padding: '14px 16px' }}>
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 600,
                      padding: '3px 8px',
                      borderRadius: '4px',
                      background: po.status === 'PAID' ? '#eaf5ee' : '#fdf4e7',
                      color: po.status === 'PAID' ? '#2E7D4F' : '#9A5B00',
                    }}
                  >
                    {po.status}
                  </span>
                </td>
                <td style={{ padding: '14px 16px', textAlign: 'right', fontWeight: 600, color: '#1E1915', fontVariantNumeric: 'tabular-nums' }}>
                  ₹{po.amount.toFixed(2)}
                </td>
                <td style={{ padding: '14px 16px', textAlign: 'right', color: '#3A271C', fontSize: '12px', fontWeight: 600 }}>
                  View →
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Payout Detail Drawer */}
      {selectedPayout && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(30, 25, 21, 0.45)',
            zIndex: 1000,
            display: 'flex',
            justifyContent: 'flex-end',
          }}
          onClick={() => setSelectedPayout(null)}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '460px',
              height: '100%',
              background: '#ffffff',
              boxShadow: '-4px 0 20px rgba(0,0,0,0.1)',
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              gap: '20px',
              overflowY: 'auto',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
                  Payout #{selectedPayout.id}
                </h3>
                <span style={{ fontSize: '12px', color: '#6F665D' }}>Dispatched {selectedPayout.date}</span>
              </div>
              <button
                onClick={() => setSelectedPayout(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6F665D' }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ background: '#F6F3EE', padding: '16px', borderRadius: '8px', border: '1px solid #E4DED5' }}>
              <div style={{ fontSize: '12px', color: '#6F665D' }}>Settlement Sum</div>
              <div style={{ fontSize: '24px', fontWeight: 600, color: '#1E1915', marginTop: '4px', fontVariantNumeric: 'tabular-nums' }}>
                ₹{selectedPayout.amount.toFixed(2)}
              </div>
              <div style={{ fontSize: '12px', color: '#2E7D4F', marginTop: '6px' }}>
                Status: {selectedPayout.status} via {selectedPayout.upiReference}
              </div>
            </div>

            <div>
              <h4 style={{ fontSize: '13px', fontWeight: 600, color: '#1E1915', margin: '0 0 10px 0' }}>
                Included Sessions ({selectedPayout.sessionIds.length > 0 ? selectedPayout.sessionIds.length : 'All weekly sessions'})
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {selectedPayout.sessionIds.length > 0 ? (
                  selectedPayout.sessionIds.map((sid) => {
                    const bk = mockHostBookings.find((b) => b.id === sid)
                    return (
                      <div
                        key={sid}
                        style={{
                          padding: '12px',
                          borderRadius: '6px',
                          border: '1px solid #E4DED5',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          fontSize: '12px',
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 600, color: '#1E1915' }}>#{sid}</div>
                          <div style={{ color: '#6F665D', marginTop: '2px' }}>{bk ? `${bk.driverName} • ${bk.vehicleModel}` : 'Completed charge session'}</div>
                        </div>
                        <div style={{ fontWeight: 600, color: '#1E1915', fontVariantNumeric: 'tabular-nums' }}>
                          ₹{bk ? (bk.amount * 0.92).toFixed(2) : '—'}
                        </div>
                      </div>
                    )
                  })
                ) : (
                  <div style={{ fontSize: '12px', color: '#6F665D', padding: '12px', background: '#F6F3EE', borderRadius: '6px' }}>
                    Historical aggregated settlement batch.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit UPI Dialog */}
      {showEditUpi && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(30, 25, 21, 0.45)',
            display: 'grid',
            placeItems: 'center',
            zIndex: 1000,
            padding: '16px',
          }}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '8px',
              padding: '24px',
              maxWidth: '440px',
              width: '100%',
              border: '1px solid #E4DED5',
            }}
          >
            <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#1E1915', margin: '0 0 8px 0' }}>
              Update Payout UPI ID
            </h3>
            <p style={{ fontSize: '13px', color: '#6F665D', margin: '0 0 16px 0', lineHeight: 1.5 }}>
              Enter the Virtual Payment Address (VPA) linked to your primary savings or business bank account.
            </p>

            <form onSubmit={handleSaveUpi} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, color: '#1E1915', display: 'block', marginBottom: '6px' }}>
                  UPI Virtual Address
                </label>
                <input
                  type="text"
                  value={tempUpiId}
                  onChange={(e) => setTempUpiId(e.target.value)}
                  placeholder="e.g. name@oksbi"
                  style={{
                    width: '100%',
                    height: '38px',
                    padding: '0 12px',
                    background: '#F6F3EE',
                    border: '1px solid #E4DED5',
                    borderRadius: '6px',
                    fontSize: '13px',
                    color: '#1E1915',
                    outline: 'none',
                  }}
                />
                {upiError && (
                  <div style={{ fontSize: '12px', color: '#b91c1c', marginTop: '6px' }}>
                    {upiError}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
                <button
                  type="button"
                  onClick={() => setShowEditUpi(false)}
                  disabled={savingUpi}
                  style={{
                    height: '36px',
                    padding: '0 14px',
                    background: '#ffffff',
                    border: '1px solid #E4DED5',
                    borderRadius: '6px',
                    color: '#1E1915',
                    fontSize: '13px',
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingUpi}
                  style={{
                    height: '36px',
                    padding: '0 16px',
                    background: '#F0A500',
                    border: 'none',
                    borderRadius: '6px',
                    color: '#1E1915',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: savingUpi ? 'not-allowed' : 'pointer',
                  }}
                >
                  {savingUpi ? 'Saving…' : 'Save UPI Address'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

