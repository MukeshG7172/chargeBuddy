'use client'

import { useState } from 'react'
import {
  AlertOctagon,
  Plus,
  Send,
  Paperclip,
  CheckCircle2,
  Clock,
  User,
  ShieldAlert,
  X,
  Image as ImageIcon,
  AlertTriangle,
  RotateCcw,
} from 'lucide-react'
import { mockHostDisputes, mockHostBookings, USE_MOCKS } from '@/src/mocks/host'

export default function HostDisputesPage({ initialBookingId, onShowToast }) {
  const [disputes, setDisputes] = useState(mockHostDisputes)
  const [selectedDisputeId, setSelectedDisputeId] = useState(mockHostDisputes[0]?.id || '')
  const [replyMessage, setReplyMessage] = useState('')
  const [sendingMessage, setSendingMessage] = useState(false)

  // Modals
  const [showNewModal, setShowNewModal] = useState(Boolean(initialBookingId))
  const [showWithdrawDialog, setShowWithdrawDialog] = useState(false)
  const [withdrawing, setWithdrawing] = useState(false)

  // New dispute form state
  const [newBookingId, setNewBookingId] = useState(initialBookingId || 'BK-7033')
  const [newReason, setNewReason] = useState('Driver overstayed 45 minutes past booked window without extension')
  const [newCategory, setNewCategory] = useState('OVERSTAY')
  const [newEvidenceFile, setNewEvidenceFile] = useState(null)
  const [creatingDispute, setCreatingDispute] = useState(false)

  const selectedDispute = disputes.find((d) => d.id === selectedDisputeId) || disputes[0]

  // Send message in existing dispute
  const handleSendMessage = (e) => {
    e.preventDefault()
    if (!replyMessage.trim() || !selectedDispute) return

    setSendingMessage(true)
    setTimeout(() => {
      setSendingMessage(false)
      const newMessage = {
        id: `msg-${Date.now()}`,
        sender: 'HOST',
        senderName: 'Senthil Murugan (Host)',
        text: replyMessage.trim(),
        timestamp: new Date().toISOString(),
      }

      setDisputes((prev) =>
        prev.map((d) =>
          d.id === selectedDispute.id
            ? {
                ...d,
                messages: [...d.messages, newMessage],
                lastUpdate: new Date().toISOString(),
              }
            : d
        )
      )

      setReplyMessage('')

      if (onShowToast) {
        onShowToast({
          type: 'success',
          message: 'Message delivered to ChargeBuddy Support & Driver.',
        })
      }
    }, 400)
  }

  // Withdraw Dispute handler
  const handleWithdrawDispute = () => {
    setWithdrawing(true)
    setTimeout(() => {
      setWithdrawing(false)
      setShowWithdrawDialog(false)
      setDisputes((prev) =>
        prev.map((d) =>
          d.id === selectedDispute.id ? { ...d, status: 'WITHDRAWN' } : d
        )
      )

      if (onShowToast) {
        onShowToast({
          type: 'info',
          message: `Dispute #${selectedDispute.id} has been withdrawn and closed.`,
        })
      }
    }, 500)
  }

  // Create new dispute
  const handleCreateDispute = (e) => {
    e.preventDefault()
    setCreatingDispute(true)
    setTimeout(() => {
      setCreatingDispute(false)
      const createdId = `DSP-${Math.floor(100 + Math.random() * 900)}`
      const newEntry = {
        id: createdId,
        bookingId: newBookingId,
        reason: newReason,
        status: 'OPEN',
        createdAt: new Date().toISOString(),
        lastUpdate: new Date().toISOString(),
        evidencePhotos: newEvidenceFile ? ['https://images.unsplash.com/photo-1593941707882-a5bba14938c7?w=800&auto=format&fit=crop&q=80'] : [],
        messages: [
          {
            id: `msg-${Date.now()}`,
            sender: 'HOST',
            senderName: 'Senthil Murugan (Host)',
            text: newReason,
            timestamp: new Date().toISOString(),
          },
        ],
        adminDecision: null,
      }

      setDisputes([newEntry, ...disputes])
      setSelectedDisputeId(createdId)
      setShowNewModal(false)

      if (onShowToast) {
        onShowToast({
          type: 'success',
          message: `Dispute #${createdId} opened. Support team will review within 24 hours.`,
        })
      }
    }, 600)
  }

  return (
    <div style={{ maxWidth: '1120px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
            Disputes & Mediation Desk
          </h1>
          <p style={{ fontSize: '13px', color: '#6F665D', margin: '4px 0 0 0' }}>
            Fair third-party resolution for overstays, equipment damages, and parking violations.
          </p>
        </div>

        <button
          onClick={() => setShowNewModal(true)}
          style={{
            height: '36px',
            padding: '0 16px',
            background: '#F0A500',
            border: 'none',
            borderRadius: '6px',
            color: '#1E1915',
            fontSize: '13px',
            fontWeight: 600,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            cursor: 'pointer',
          }}
        >
          <Plus size={16} /> Open New Dispute
        </button>
      </div>

      {/* 2-Column Master-Detail Layout */}
      <div style={{ display: 'grid', gridTemplateColumns: '340px 1fr', gap: '20px', alignItems: 'start' }}>
        {/* Left: Dispute List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {disputes.length === 0 ? (
            <div style={{ background: '#ffffff', padding: '30px 16px', textAlign: 'center', borderRadius: '8px', border: '1px solid #E4DED5' }}>
              <CheckCircle2 size={30} style={{ color: '#2E7D4F', margin: '0 auto 8px' }} />
              <div style={{ fontSize: '13px', fontWeight: 600, color: '#1E1915' }}>No active disputes</div>
              <div style={{ fontSize: '12px', color: '#6F665D', marginTop: '2px' }}>Your hosting operations are 100% dispute-free!</div>
            </div>
          ) : (
            disputes.map((dsp) => {
              const isSelected = dsp.id === selectedDispute?.id
              return (
                <div
                  key={dsp.id}
                  onClick={() => setSelectedDisputeId(dsp.id)}
                  style={{
                    background: isSelected ? '#ffffff' : '#F6F3EE',
                    borderRadius: '8px',
                    border: isSelected ? '2px solid #3A271C' : '1px solid #E4DED5',
                    padding: '14px 16px',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '13px', fontWeight: 600, color: '#1E1915', fontVariantNumeric: 'tabular-nums' }}>
                      #{dsp.id}
                    </span>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 600,
                        padding: '2px 6px',
                        borderRadius: '4px',
                        background:
                          dsp.status === 'UNDER_REVIEW'
                            ? '#fdf4e7'
                            : dsp.status === 'OPEN'
                            ? '#fdf4e7'
                            : dsp.status === 'RESOLVED'
                            ? '#eaf5ee'
                            : '#f3efea',
                        color:
                          dsp.status === 'UNDER_REVIEW'
                            ? '#9A5B00'
                            : dsp.status === 'OPEN'
                            ? '#9A5B00'
                            : dsp.status === 'RESOLVED'
                            ? '#2E7D4F'
                            : '#6F665D',
                      }}
                    >
                      {dsp.status.replace('_', ' ')}
                    </span>
                  </div>

                  <div style={{ fontSize: '12px', color: '#6F665D' }}>
                    Linked: Booking #{dsp.bookingId}
                  </div>

                  <p
                    style={{
                      fontSize: '12px',
                      color: '#1E1915',
                      margin: '2px 0 0 0',
                      lineHeight: 1.4,
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {dsp.reason}
                  </p>
                </div>
              )
            })
          )}
        </div>

        {/* Right: Dispute Thread Panel */}
        {selectedDispute ? (
          <div
            style={{
              background: '#ffffff',
              borderRadius: '8px',
              border: '1px solid #E4DED5',
              display: 'flex',
              flexDirection: 'column',
              minHeight: '540px',
            }}
          >
            {/* Thread Header */}
            <div
              style={{
                padding: '16px 20px',
                borderBottom: '1px solid #E4DED5',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                flexWrap: 'wrap',
                gap: '12px',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#1E1915', margin: 0, fontVariantNumeric: 'tabular-nums' }}>
                    Dispute #{selectedDispute.id}
                  </h3>
                  <span style={{ fontSize: '12px', color: '#6F665D' }}>
                    for Booking #{selectedDispute.bookingId}
                  </span>
                </div>
                <div style={{ fontSize: '13px', color: '#1E1915', fontWeight: 500, marginTop: '4px' }}>
                  {selectedDispute.reason}
                </div>
              </div>

              {selectedDispute.status !== 'WITHDRAWN' && selectedDispute.status !== 'RESOLVED' && (
                <button
                  onClick={() => setShowWithdrawDialog(true)}
                  style={{
                    height: '32px',
                    padding: '0 12px',
                    background: '#ffffff',
                    border: '1px solid #E4DED5',
                    borderRadius: '6px',
                    color: '#6F665D',
                    fontSize: '12px',
                    fontWeight: 500,
                    cursor: 'pointer',
                  }}
                >
                  Withdraw dispute
                </button>
              )}
            </div>

            {/* Evidence photos banner if present */}
            {selectedDispute.evidencePhotos?.length > 0 && (
              <div style={{ padding: '12px 20px', background: '#F6F3EE', borderBottom: '1px solid #E4DED5' }}>
                <span style={{ fontSize: '12px', fontWeight: 600, color: '#1E1915', display: 'block', marginBottom: '6px' }}>
                  Evidence Uploads ({selectedDispute.evidencePhotos.length})
                </span>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {selectedDispute.evidencePhotos.map((url, idx) => (
                    <a
                      key={idx}
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        width: '60px',
                        height: '60px',
                        borderRadius: '4px',
                        overflow: 'hidden',
                        border: '1px solid #E4DED5',
                        display: 'block',
                      }}
                    >
                      <img src={url} alt="Evidence" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Message Thread Body */}
            <div style={{ flex: 1, padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px', overflowY: 'auto' }}>
              {selectedDispute.messages.map((msg) => {
                const isHost = msg.sender === 'HOST'
                const isAdmin = msg.sender === 'ADMIN'
                return (
                  <div
                    key={msg.id}
                    style={{
                      maxWidth: '82%',
                      alignSelf: isHost ? 'flex-end' : 'flex-start',
                      background: isHost ? '#3A271C' : isAdmin ? '#eaf5ee' : '#F6F3EE',
                      color: isHost ? '#ffffff' : '#1E1915',
                      padding: '12px 16px',
                      borderRadius: isHost ? '8px 8px 2px 8px' : '8px 8px 8px 2px',
                      border: isAdmin ? '1px solid #c7e6d1' : 'none',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px', marginBottom: '4px', fontSize: '11px', color: isHost ? '#ded9d3' : '#6F665D' }}>
                      <span style={{ fontWeight: 600, color: isHost ? '#F0A500' : isAdmin ? '#2E7D4F' : '#1E1915' }}>
                        {msg.senderName}
                      </span>
                      <span>{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    <p style={{ margin: 0, fontSize: '13px', lineHeight: 1.4 }}>
                      {msg.text}
                    </p>
                  </div>
                )
              })}
            </div>

            {/* Message Input Footer */}
            {selectedDispute.status !== 'WITHDRAWN' && (
              <form
                onSubmit={handleSendMessage}
                style={{
                  padding: '14px 18px',
                  borderTop: '1px solid #E4DED5',
                  display: 'flex',
                  gap: '10px',
                  alignItems: 'center',
                }}
              >
                <input
                  type="text"
                  value={replyMessage}
                  onChange={(e) => setReplyMessage(e.target.value)}
                  placeholder="Type a response to support and driver…"
                  style={{
                    flex: 1,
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
                <button
                  type="submit"
                  disabled={sendingMessage || !replyMessage.trim()}
                  style={{
                    height: '38px',
                    padding: '0 16px',
                    background: '#3A271C',
                    border: 'none',
                    borderRadius: '6px',
                    color: '#ffffff',
                    fontSize: '13px',
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    cursor: sendingMessage || !replyMessage.trim() ? 'not-allowed' : 'pointer',
                    opacity: sendingMessage || !replyMessage.trim() ? 0.6 : 1,
                  }}
                >
                  <Send size={14} /> Send
                </button>
              </form>
            )}
          </div>
        ) : (
          <div style={{ background: '#ffffff', padding: '40px', borderRadius: '8px', border: '1px solid #E4DED5', textAlign: 'center' }}>
            Select a dispute from the left list to view correspondence.
          </div>
        )}
      </div>

      {/* New Dispute Modal */}
      {showNewModal && (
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
              maxWidth: '520px',
              width: '100%',
              border: '1px solid #E4DED5',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#1E1915', margin: 0 }}>
                Raise Mediation Dispute
              </h3>
              <button onClick={() => setShowNewModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateDispute} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, color: '#1E1915', display: 'block', marginBottom: '6px' }}>
                  Select Past Booking
                </label>
                <select
                  value={newBookingId}
                  onChange={(e) => setNewBookingId(e.target.value)}
                  style={{
                    width: '100%',
                    height: '38px',
                    padding: '0 10px',
                    background: '#F6F3EE',
                    border: '1px solid #E4DED5',
                    borderRadius: '6px',
                    fontSize: '13px',
                    color: '#1E1915',
                  }}
                >
                  {mockHostBookings.map((b) => (
                    <option key={b.id} value={b.id}>
                      #{b.id} — {b.driverName} ({b.date})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, color: '#1E1915', display: 'block', marginBottom: '6px' }}>
                  Issue Category
                </label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  style={{
                    width: '100%',
                    height: '38px',
                    padding: '0 10px',
                    background: '#F6F3EE',
                    border: '1px solid #E4DED5',
                    borderRadius: '6px',
                    fontSize: '13px',
                    color: '#1E1915',
                  }}
                >
                  <option value="OVERSTAY">Driver overstayed beyond booked slot</option>
                  <option value="DAMAGE">Charger nozzle / cable physical damage</option>
                  <option value="OBSTRUCTION">Driveway parking obstruction</option>
                  <option value="NON_PAYMENT">Disputed electricity metering / rate</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, color: '#1E1915', display: 'block', marginBottom: '6px' }}>
                  Detailed Description (Include timestamps & facts)
                </label>
                <textarea
                  rows={4}
                  required
                  value={newReason}
                  onChange={(e) => setNewReason(e.target.value)}
                  placeholder="Explain exactly what happened, when the driver arrived and left…"
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    background: '#F6F3EE',
                    border: '1px solid #E4DED5',
                    borderRadius: '6px',
                    fontSize: '12px',
                    color: '#1E1915',
                    outline: 'none',
                    resize: 'none',
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, color: '#1E1915', display: 'block', marginBottom: '6px' }}>
                  Attach Photo Evidence (Optional, max 5MB)
                </label>
                <input
                  type="file"
                  accept="image/png, image/jpeg"
                  onChange={(e) => setNewEvidenceFile(e.target.files[0])}
                  style={{ fontSize: '12px', color: '#6F665D' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  disabled={creatingDispute}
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
                  disabled={creatingDispute || !newReason.trim()}
                  style={{
                    height: '36px',
                    padding: '0 16px',
                    background: '#F0A500',
                    border: 'none',
                    borderRadius: '6px',
                    color: '#1E1915',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: creatingDispute || !newReason.trim() ? 'not-allowed' : 'pointer',
                  }}
                >
                  {creatingDispute ? 'Submitting…' : 'Submit Dispute'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Withdraw Dispute Dialog */}
      {showWithdrawDialog && (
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
              Withdraw Dispute #{selectedDispute.id}?
            </h3>
            <p style={{ fontSize: '13px', color: '#6F665D', margin: '0 0 20px 0', lineHeight: 1.5 }}>
              Withdrawing marks the dispute as amicably resolved and closes mediation without penalties to either party.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                onClick={() => setShowWithdrawDialog(false)}
                disabled={withdrawing}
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
                Keep active
              </button>
              <button
                onClick={handleWithdrawDispute}
                disabled={withdrawing}
                style={{
                  height: '36px',
                  padding: '0 16px',
                  background: '#b91c1c',
                  border: 'none',
                  borderRadius: '6px',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: withdrawing ? 'not-allowed' : 'pointer',
                }}
              >
                {withdrawing ? 'Withdrawing…' : 'Confirm Withdrawal'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

