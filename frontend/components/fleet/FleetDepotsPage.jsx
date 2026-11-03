'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Warehouse,
  Plus,
  Sliders,
  Zap,
  CheckCircle2,
  AlertTriangle,
  Share2,
  Repeat,
  X,
  TrendingUp,
} from 'lucide-react'
import {
  mockFleetDepotChargers,
  mockFleetCompany,
  USE_MOCKS,
} from '@/src/mocks/fleet'

export default function FleetDepotsPage({ onShowToast }) {
  const router = useRouter()

  const [depotChargers, setDepotChargers] = useState(mockFleetDepotChargers)
  const [sitePowerLimitKw, setSitePowerLimitKw] = useState(150)
  const [showPowerLimitDialog, setShowPowerLimitDialog] = useState(false)
  const [tempPowerLimit, setTempPowerLimit] = useState(150)

  // Share with community dialog
  const [shareTarget, setShareTarget] = useState(null)
  const [sharing, setSharing] = useState(false)

  // Hourly load data simulation (24 hours vs site limit)
  const hourlyLoad = [
    { hour: '00', kw: 45 }, { hour: '02', kw: 70 }, { hour: '04', kw: 110 },
    { hour: '06', kw: 95 }, { hour: '08', kw: 30 }, { hour: '10', kw: 25 },
    { hour: '12', kw: 40 }, { hour: '14', kw: 85 }, { hour: '16', kw: 60 },
    { hour: '18', kw: 35 }, { hour: '20', kw: 40 }, { hour: '22', kw: 90 },
  ]

  // Toggle share handler
  const handleConfirmShare = () => {
    if (!shareTarget) return
    setSharing(true)
    setTimeout(() => {
      setSharing(false)
      const targetId = shareTarget.id
      const newStatus = !shareTarget.isSharedCommunity
      setDepotChargers((prev) =>
        prev.map((c) =>
          c.id === targetId ? { ...c, isSharedCommunity: newStatus } : c
        )
      )
      setShareTarget(null)

      if (onShowToast) {
        onShowToast({
          type: 'success',
          message: newStatus
            ? `${shareTarget.name} is now shared with verified community EV drivers during idle hours.`
            : `${shareTarget.name} is now exclusively reserved for private fleet use.`,
        })
      }
    }, 500)
  }

  // Save Power Limit
  const handleSavePowerLimit = (e) => {
    e.preventDefault()
    setSitePowerLimitKw(Number(tempPowerLimit))
    setShowPowerLimitDialog(false)

    if (onShowToast) {
      onShowToast({
        type: 'success',
        message: `Depot site power limit set to ${tempPowerLimit} kW. Dispatch schedule guarded against overloading.`,
      })
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
            Depot Charging Infrastructure
          </h1>
          <p style={{ fontSize: '13px', color: '#6F665D', margin: '4px 0 0 0' }}>
            {mockFleetCompany.hubAddress} • Substation capacity: {sitePowerLimitKw} kW
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            onClick={() => {
              setTempPowerLimit(sitePowerLimitKw)
              setShowPowerLimitDialog(true)
            }}
            style={{
              height: '38px',
              padding: '0 14px',
              background: '#ffffff',
              border: '1px solid #E4DED5',
              borderRadius: '6px',
              color: '#1E1915',
              fontSize: '13px',
              fontWeight: 500,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              cursor: 'pointer',
            }}
          >
            <Sliders size={14} /> Set site power limit ({sitePowerLimitKw} kW)
          </button>
        </div>
      </div>

      {/* Depot 24h Load vs Limit Chart */}
      <div style={{ background: '#ffffff', borderRadius: '8px', border: '1px solid #E4DED5', padding: '20px 24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div>
            <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
              24-Hour Depot Electrical Load Profile
            </h3>
            <span style={{ fontSize: '12px', color: '#6F665D' }}>Concurrent charging kW demand vs site grid cap</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '12px' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '12px', height: '12px', background: '#3A271C', borderRadius: '2px' }} />
              Fleet Demand (kW)
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '16px', height: '2px', background: '#9B2C1F' }} />
              Grid Limit ({sitePowerLimitKw} kW)
            </span>
          </div>
        </div>

        {/* Load Bar Visualization */}
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', height: '150px', gap: '12px', position: 'relative' }}>
          {/* Site Limit Line */}
          <div
            style={{
              position: 'absolute',
              top: '15%',
              left: 0,
              right: 0,
              borderTop: '2px dashed #9B2C1F',
              zIndex: 2,
            }}
          />

          {hourlyLoad.map((item) => {
            const heightPct = (item.kw / sitePowerLimitKw) * 100
            return (
              <div key={item.hour} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end' }}>
                <span style={{ fontSize: '10px', color: '#6F665D', marginBottom: '4px', fontVariantNumeric: 'tabular-nums' }}>
                  {item.kw}
                </span>
                <div
                  style={{
                    width: '100%',
                    maxWidth: '32px',
                    height: `${heightPct}%`,
                    background: '#3A271C',
                    borderRadius: '4px 4px 0 0',
                    transition: 'height 0.3s ease',
                  }}
                  title={`${item.hour}:00 - ${item.kw} kW`}
                />
                <span style={{ fontSize: '11px', color: '#1E1915', marginTop: '6px' }}>
                  {item.hour}:00
                </span>
              </div>
            )
          })}
        </div>
      </div>

      {/* Depot Chargers Table */}
      <div style={{ background: '#ffffff', borderRadius: '8px', border: '1px solid #E4DED5', overflow: 'hidden' }}>
        <div style={{ padding: '14px 18px', borderBottom: '1px solid #E4DED5' }}>
          <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
            Depot Hardware Plugs ({depotChargers.length})
          </h3>
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
          <thead>
            <tr style={{ background: '#FBF9F6', borderBottom: '1px solid #E4DED5', color: '#6F665D', fontSize: '12px' }}>
              <th style={{ padding: '12px 16px' }}>Charger Name</th>
              <th style={{ padding: '12px 16px' }}>Power Output</th>
              <th style={{ padding: '12px 16px' }}>Connector</th>
              <th style={{ padding: '12px 16px' }}>Status</th>
              <th style={{ padding: '12px 16px' }}>Internal Tariff</th>
              <th style={{ padding: '12px 16px' }}>Weekly Utilisation</th>
              <th style={{ padding: '12px 16px' }}>Community Sharing</th>
              <th style={{ padding: '12px 16px', textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {depotChargers.map((ch) => (
              <tr key={ch.id} style={{ borderBottom: '1px solid #E4DED5' }}>
                <td style={{ padding: '14px 16px', fontWeight: 600, color: '#1E1915' }}>
                  {ch.name}
                  {ch.currentVehicleReg && (
                    <div style={{ fontSize: '11px', color: '#9A5B00', fontWeight: 500, marginTop: '2px' }}>
                      Charging {ch.currentVehicleReg}
                    </div>
                  )}
                </td>
                <td style={{ padding: '14px 16px', fontWeight: 600, color: '#1E1915', fontVariantNumeric: 'tabular-nums' }}>
                  {ch.powerKw} kW
                </td>
                <td style={{ padding: '14px 16px' }}>{ch.connectorType}</td>
                <td style={{ padding: '14px 16px' }}>
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 600,
                      padding: '2px 8px',
                      borderRadius: '4px',
                      background: ch.status === 'AVAILABLE' ? '#eaf5ee' : '#fdf4e7',
                      color: ch.status === 'AVAILABLE' ? '#2E7D4F' : '#9A5B00',
                    }}
                  >
                    {ch.status}
                  </span>
                </td>
                <td style={{ padding: '14px 16px', fontVariantNumeric: 'tabular-nums' }}>
                  ₹{ch.tariffPerKwh.toFixed(2)} / kWh
                </td>
                <td style={{ padding: '14px 16px', fontVariantNumeric: 'tabular-nums' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span>{ch.utilisationPct}%</span>
                    <div style={{ width: '60px', height: '5px', background: '#F6F3EE', borderRadius: '3px', overflow: 'hidden' }}>
                      <div style={{ width: `${ch.utilisationPct}%`, height: '100%', background: '#3A271C', borderRadius: '3px' }} />
                    </div>
                  </div>
                </td>
                <td style={{ padding: '14px 16px' }}>
                  <button
                    onClick={() => setShareTarget(ch)}
                    style={{
                      padding: '4px 8px',
                      borderRadius: '4px',
                      border: '1px solid #E4DED5',
                      background: ch.isSharedCommunity ? '#eaf5ee' : '#ffffff',
                      color: ch.isSharedCommunity ? '#2E7D4F' : '#6F665D',
                      fontSize: '11px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {ch.isSharedCommunity ? 'Shared with community' : 'Private fleet only'}
                  </button>
                </td>
                <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                  <button
                    onClick={() => router.push('/fleet/recurring')}
                    style={{
                      padding: '6px 10px',
                      background: '#ffffff',
                      border: '1px solid #E4DED5',
                      borderRadius: '4px',
                      color: '#1E1915',
                      fontSize: '11px',
                      fontWeight: 500,
                      cursor: 'pointer',
                    }}
                  >
                    + Recurring slot
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Share with Community Dialog */}
      {shareTarget && (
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
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#3A271C' }}>
              <Share2 size={20} style={{ color: '#F0A500' }} />
              <h3 style={{ fontSize: '16px', fontWeight: 600, margin: 0 }}>
                {shareTarget.isSharedCommunity ? 'Make Private?' : 'Share with Community?'}
              </h3>
            </div>
            <p style={{ fontSize: '13px', color: '#6F665D', margin: '12px 0 20px 0', lineHeight: 1.5 }}>
              {shareTarget.isSharedCommunity
                ? 'External drivers will no longer see this charger on the ChargeBuddy map.'
                : 'Neighbours and verified delivery contractors will be able to book this plug when your fleet is not actively charging.'}
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setShareTarget(null)}
                style={{ height: '36px', padding: '0 14px', background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '6px', fontSize: '13px', cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmShare}
                disabled={sharing}
                style={{ height: '36px', padding: '0 16px', background: '#F0A500', border: 'none', borderRadius: '6px', color: '#1E1915', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
              >
                {sharing ? 'Updating…' : 'Confirm Setting'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Set Site Power Limit Dialog */}
      {showPowerLimitDialog && (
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
              maxWidth: '420px',
              width: '100%',
              border: '1px solid #E4DED5',
            }}
          >
            <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#1E1915', margin: '0 0 8px 0' }}>
              Set Site Substation Power Limit
            </h3>
            <p style={{ fontSize: '13px', color: '#6F665D', margin: '0 0 16px 0' }}>
              Enter the sanctioned contract demand from TANGEDCO in kilowatts (kW):
            </p>

            <form onSubmit={handleSavePowerLimit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, color: '#1E1915', display: 'block', marginBottom: '4px' }}>
                  Maximum Concurrent kW
                </label>
                <input
                  type="number"
                  min="30"
                  max="500"
                  value={tempPowerLimit}
                  onChange={(e) => setTempPowerLimit(e.target.value)}
                  style={{ width: '100%', height: '38px', padding: '0 10px', background: '#F6F3EE', border: '1px solid #E4DED5', borderRadius: '6px', fontSize: '13px' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
                <button
                  type="button"
                  onClick={() => setShowPowerLimitDialog(false)}
                  style={{ height: '36px', padding: '0 14px', background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '6px', fontSize: '13px', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{ height: '36px', padding: '0 16px', background: '#F0A500', border: 'none', borderRadius: '6px', color: '#1E1915', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
                >
                  Save Limit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

