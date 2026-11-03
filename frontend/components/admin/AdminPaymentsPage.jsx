'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  CreditCard,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
  Filter,
  Search,
  DollarSign,
  Plus,
} from 'lucide-react'
import {
  mockAdminPayments,
  mockAdminRefunds,
  mockAdminPayouts,
  mockAdminAuditLog,
} from '@/src/mocks/admin'

export default function AdminPaymentsPage({ onShowToast }) {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState('payments') // 'payments', 'refunds', 'payouts'
  const [payments, setPayments] = useState(mockAdminPayments)
  const [refunds, setRefunds] = useState(mockAdminRefunds)
  const [payouts, setPayouts] = useState(mockAdminPayouts)

  // Modals
  const [showRefundModal, setShowRefundModal] = useState(false)
  const [refundBookingId, setRefundBookingId] = useState('BK-8102')
  const [refundAmount, setRefundAmount] = useState('240')
  const [refundReason, setRefundReason] = useState('')

  const [showPayoutModal, setShowPayoutModal] = useState(false)
  const [selectedPayout, setSelectedPayout] = useState(null)
  const [utrReference, setUtrReference] = useState('')

  // Handle Manual Refund
  const handleIssueRefund = () => {
    if (refundReason.trim().length < 10) return

    const auditId = `AUD-${Math.floor(1000 + Math.random() * 9000)}`
    const newRefundId = `RF-${Math.floor(1000 + Math.random() * 9000)}`
    const newEntry = {
      id: newRefundId,
      bookingId: refundBookingId,
      recipient: 'Driver (Direct Refund)',
      amount: Number(refundAmount),
      reason: refundReason,
      processedAt: new Date().toISOString(),
      status: 'Processed',
    }

    mockAdminAuditLog.unshift({
      id: auditId,
      timestamp: new Date().toISOString(),
      adminName: 'Admin (You)',
      action: 'REFUND_ISSUED',
      targetEntity: `Refund #${newRefundId} for ${refundBookingId}`,
      reason: `Amount: ₹${refundAmount}. Reason: ${refundReason}`,
    })

    setRefunds([newEntry, ...refunds])
    setShowRefundModal(false)
    setRefundReason('')

    if (onShowToast) {
      onShowToast({
        type: 'success',
        message: `Refund of ₹${refundAmount} initiated for ${refundBookingId}`,
        auditId,
      })
    }
  }

  // Handle Mark Payout as Paid
  const handleConfirmPayout = () => {
    if (utrReference.trim().length < 6 || !selectedPayout) return

    const auditId = `AUD-${Math.floor(1000 + Math.random() * 9000)}`
    mockAdminAuditLog.unshift({
      id: auditId,
      timestamp: new Date().toISOString(),
      adminName: 'Admin (You)',
      action: 'PAYOUT_MARKED_PAID',
      targetEntity: `Payout #${selectedPayout.id} to ${selectedPayout.hostName}`,
      reason: `UTR Reference: ${utrReference}. Amount: ₹${selectedPayout.amount}`,
    })

    const updated = payouts.map((p) =>
      p.id === selectedPayout.id
        ? { ...p, status: 'Paid', utrReference, paidAt: new Date().toISOString() }
        : p
    )
    setPayouts(updated)
    setShowPayoutModal(false)
    setUtrReference('')
    setSelectedPayout(null)

    if (onShowToast) {
      onShowToast({
        type: 'success',
        message: `Payout of ₹${selectedPayout.amount} marked as PAID`,
        auditId,
      })
    }
  }

  return (
    <div style={{ maxWidth: '1240px', margin: '0 auto' }}>
      {/* Title */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 600, color: '#1E1915', margin: '0 0 4px 0' }}>
            Payments & Settlement
          </h1>
          <p style={{ fontSize: '13px', color: '#6F665D', margin: 0 }}>
            Reconcile driver gateway payments, issue manual refunds, and disburse host bank payouts.
          </p>
        </div>

        {activeTab === 'refunds' && (
          <button
            onClick={() => setShowRefundModal(true)}
            style={{
              height: '36px',
              padding: '0 16px',
              borderRadius: '6px',
              border: 'none',
              background: '#F0A500',
              color: '#1E1915',
              fontWeight: 600,
              fontSize: '13px',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <Plus size={16} /> Issue Manual Refund
          </button>
        )}
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '4px', borderBottom: '1px solid #E4DED5', marginBottom: '20px' }}>
        {[
          { key: 'payments', label: `Driver Payments (${payments.length})` },
          { key: 'refunds', label: `Refunds (${refunds.length})` },
          { key: 'payouts', label: `Host Payouts (${payouts.length})` },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            style={{
              padding: '10px 18px',
              border: 'none',
              background: 'none',
              borderBottom: activeTab === tab.key ? '2px solid #3A271C' : '2px solid transparent',
              color: activeTab === tab.key ? '#3A271C' : '#6F665D',
              fontWeight: activeTab === tab.key ? 600 : 500,
              fontSize: '14px',
              cursor: 'pointer',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Driver Payments */}
      {activeTab === 'payments' && (
        <div style={{ background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '8px', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
            <thead>
              <tr style={{ background: '#F6F3EE', borderBottom: '1px solid #E4DED5', color: '#6F665D' }}>
                <th style={{ padding: '12px 16px', fontWeight: 600 }}>Txn ID & Gateway Ref</th>
                <th style={{ padding: '12px 16px', fontWeight: 600 }}>Booking</th>
                <th style={{ padding: '12px 16px', fontWeight: 600 }}>Driver</th>
                <th style={{ padding: '12px 16px', fontWeight: 600, textAlign: 'right' }}>Amount</th>
                <th style={{ padding: '12px 16px', fontWeight: 600 }}>Method</th>
                <th style={{ padding: '12px 16px', fontWeight: 600 }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id} style={{ borderBottom: '1px solid #E4DED5' }}>
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ fontWeight: 600, color: '#3A271C' }}>{p.id}</div>
                    <div style={{ fontSize: '11px', color: '#6F665D' }}>{p.gatewayRef || 'pay_OQ192Kj102'}</div>
                  </td>
                  <td style={{ padding: '12px 16px', fontWeight: 500 }}>{p.bookingId}</td>
                  <td style={{ padding: '12px 16px' }}>{p.driverName}</td>
                  <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                    ₹{p.amount}
                  </td>
                  <td style={{ padding: '12px 16px', color: '#6F665D' }}>{p.method || 'UPI AutoPay'}</td>
                  <td style={{ padding: '12px 16px' }}>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 600,
                        padding: '2px 8px',
                        borderRadius: '4px',
                        background: p.status === 'Success' ? '#EBF5EE' : p.status === 'Failed' ? '#FDE8E8' : '#FFF4E5',
                        color: p.status === 'Success' ? '#2E7D4F' : p.status === 'Failed' ? '#9B2C1F' : '#9A5B00',
                      }}
                    >
                      {p.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 2: Refunds */}
      {activeTab === 'refunds' && (
        <div style={{ background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '8px', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
            <thead>
              <tr style={{ background: '#F6F3EE', borderBottom: '1px solid #E4DED5', color: '#6F665D' }}>
                <th style={{ padding: '12px 16px', fontWeight: 600 }}>Refund ID</th>
                <th style={{ padding: '12px 16px', fontWeight: 600 }}>Booking Ref</th>
                <th style={{ padding: '12px 16px', fontWeight: 600 }}>Recipient</th>
                <th style={{ padding: '12px 16px', fontWeight: 600 }}>Reason</th>
                <th style={{ padding: '12px 16px', fontWeight: 600, textAlign: 'right' }}>Amount</th>
                <th style={{ padding: '12px 16px', fontWeight: 600 }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {refunds.map((r) => (
                <tr key={r.id} style={{ borderBottom: '1px solid #E4DED5' }}>
                  <td style={{ padding: '12px 16px', fontWeight: 600, color: '#3A271C' }}>{r.id}</td>
                  <td style={{ padding: '12px 16px' }}>{r.bookingId}</td>
                  <td style={{ padding: '12px 16px' }}>{r.recipient}</td>
                  <td style={{ padding: '12px 16px', color: '#6F665D', maxWidth: '300px' }}>{r.reason}</td>
                  <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 600, color: '#9B2C1F', fontVariantNumeric: 'tabular-nums' }}>
                    -₹{r.amount}
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <span style={{ fontSize: '11px', fontWeight: 600, padding: '2px 8px', borderRadius: '4px', background: '#EBF5EE', color: '#2E7D4F' }}>
                      {r.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 3: Host Payouts */}
      {activeTab === 'payouts' && (
        <div style={{ background: '#ffffff', border: '1px solid #E4DED5', borderRadius: '8px', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
            <thead>
              <tr style={{ background: '#F6F3EE', borderBottom: '1px solid #E4DED5', color: '#6F665D' }}>
                <th style={{ padding: '12px 16px', fontWeight: 600 }}>Payout ID</th>
                <th style={{ padding: '12px 16px', fontWeight: 600 }}>Host & Account</th>
                <th style={{ padding: '12px 16px', fontWeight: 600 }}>Period</th>
                <th style={{ padding: '12px 16px', fontWeight: 600, textAlign: 'right' }}>Net Amount</th>
                <th style={{ padding: '12px 16px', fontWeight: 600 }}>Status</th>
                <th style={{ padding: '12px 16px', textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {payouts.map((p) => (
                <tr key={p.id} style={{ borderBottom: '1px solid #E4DED5' }}>
                  <td style={{ padding: '12px 16px', fontWeight: 600, color: '#3A271C' }}>{p.id}</td>
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ fontWeight: 500 }}>{p.hostName}</div>
                    <div style={{ fontSize: '11px', color: '#6F665D' }}>{p.accountInfo || 'sundar.v@oksbi'}</div>
                  </td>
                  <td style={{ padding: '12px 16px', color: '#6F665D' }}>{p.period || 'Oct 24 - Oct 31, 2026'}</td>
                  <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                    ₹{p.amount.toLocaleString('en-IN')}
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 600,
                        padding: '2px 8px',
                        borderRadius: '4px',
                        background: p.status === 'Paid' ? '#EBF5EE' : '#FFF4E5',
                        color: p.status === 'Paid' ? '#2E7D4F' : '#9A5B00',
                      }}
                    >
                      {p.status}
                    </span>
                  </td>
                  <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                    {p.status === 'Pending' ? (
                      <button
                        onClick={() => {
                          setSelectedPayout(p)
                          setShowPayoutModal(true)
                        }}
                        style={{
                          height: '30px',
                          padding: '0 12px',
                          borderRadius: '4px',
                          border: 'none',
                          background: '#2E7D4F',
                          color: '#ffffff',
                          fontWeight: 600,
                          fontSize: '12px',
                          cursor: 'pointer',
                        }}
                      >
                        Mark as Paid
                      </button>
                    ) : (
                      <span style={{ fontSize: '11px', color: '#6F665D' }}>
                        Ref: {p.utrReference || 'UTR-88192'}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Manual Refund Modal */}
      {showRefundModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(30, 25, 21, 0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px',
          }}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '8px',
              maxWidth: '480px',
              width: '100%',
              padding: '24px',
              border: '1px solid #E4DED5',
            }}
          >
            <h2 style={{ fontSize: '18px', fontWeight: 600, margin: '0 0 16px 0', color: '#1E1915' }}>
              Issue Manual Customer Refund
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '20px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                  Booking Reference
                </label>
                <input
                  type="text"
                  value={refundBookingId}
                  onChange={(e) => setRefundBookingId(e.target.value)}
                  style={{ width: '100%', height: '36px', borderRadius: '6px', border: '1px solid #E4DED5', padding: '0 10px', fontSize: '13px' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                  Refund Amount (₹)
                </label>
                <input
                  type="number"
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(e.target.value)}
                  style={{ width: '100%', height: '36px', borderRadius: '6px', border: '1px solid #E4DED5', padding: '0 10px', fontSize: '13px' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                  Mandatory Audit Reason (min 10 characters)
                </label>
                <textarea
                  rows={3}
                  placeholder="e.g. Host locked gate, driver was unable to connect..."
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  style={{ width: '100%', borderRadius: '6px', border: '1px solid #E4DED5', padding: '8px 10px', fontSize: '13px' }}
                />
                {refundReason.trim().length < 10 && (
                  <span style={{ fontSize: '11px', color: '#9B2C1F' }}>
                    Reason must be at least 10 characters.
                  </span>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                onClick={() => setShowRefundModal(false)}
                style={{
                  height: '36px',
                  padding: '0 16px',
                  borderRadius: '6px',
                  border: '1px solid #E4DED5',
                  background: '#ffffff',
                  fontSize: '13px',
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleIssueRefund}
                disabled={refundReason.trim().length < 10}
                style={{
                  height: '36px',
                  padding: '0 18px',
                  borderRadius: '6px',
                  border: 'none',
                  background: '#F0A500',
                  color: '#1E1915',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  opacity: refundReason.trim().length < 10 ? 0.5 : 1,
                }}
              >
                Confirm Refund
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mark Payout as Paid Modal */}
      {showPayoutModal && selectedPayout && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(30, 25, 21, 0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px',
          }}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '8px',
              maxWidth: '480px',
              width: '100%',
              padding: '24px',
              border: '1px solid #E4DED5',
            }}
          >
            <h2 style={{ fontSize: '18px', fontWeight: 600, margin: '0 0 12px 0', color: '#1E1915' }}>
              Confirm Host Bank Disbursement
            </h2>
            <p style={{ fontSize: '13px', color: '#6F665D', marginBottom: '16px' }}>
              Mark payout of <strong>₹{selectedPayout.amount}</strong> to <strong>{selectedPayout.hostName}</strong> as completed.
            </p>

            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>
                Bank UTR / UPI Transaction Reference (Required)
              </label>
              <input
                type="text"
                placeholder="e.g. UTR-631892019482 or UPI/918230192"
                value={utrReference}
                onChange={(e) => setUtrReference(e.target.value)}
                style={{ width: '100%', height: '36px', borderRadius: '6px', border: '1px solid #E4DED5', padding: '0 10px', fontSize: '13px' }}
              />
              {utrReference.trim().length < 6 && (
                <span style={{ fontSize: '11px', color: '#9B2C1F' }}>
                  Please enter a valid banking reference.
                </span>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                onClick={() => setShowPayoutModal(false)}
                style={{
                  height: '36px',
                  padding: '0 16px',
                  borderRadius: '6px',
                  border: '1px solid #E4DED5',
                  background: '#ffffff',
                  fontSize: '13px',
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmPayout}
                disabled={utrReference.trim().length < 6}
                style={{
                  height: '36px',
                  padding: '0 18px',
                  borderRadius: '6px',
                  border: 'none',
                  background: '#2E7D4F',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  opacity: utrReference.trim().length < 6 ? 0.5 : 1,
                }}
              >
                Record Disbursement
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

