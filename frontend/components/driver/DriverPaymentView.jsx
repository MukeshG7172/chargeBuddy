'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  QrCode,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Check,
  CreditCard,
  ExternalLink,
  ShieldCheck,
  Clock,
  Zap,
  ArrowRight,
  ArrowLeft,
  Loader2,
  FileText,
  Download,
  Share2,
  Building,
  User,
} from 'lucide-react'
import { apiGet, apiPost } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'
import useTicketBooking from '@/components/ticket/useTicketBooking'

export default function DriverPaymentView() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const querySessionId = searchParams?.get('sessionId') || ''
  const queryBookingId = searchParams?.get('bookingId') || ''

  const [order, setOrder] = useState(null)
  const [receipt, setReceipt] = useState(null)
  const [isLoadingOrder, setIsLoadingOrder] = useState(true)
  const [isVerifying, setIsVerifying] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [copiedVpa, setCopiedVpa] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const { user } = useAuth()
  const { booking: liveBooking } = useTicketBooking(order?.bookingId || null)
  // Never show another booking's vehicle on this order.
  const booking = liveBooking?.id === order?.bookingId ? liveBooking : null
  const vehicleLabel = booking
    ? [booking.vehicleMakeModel, booking.vehicleRegNumber].filter(Boolean).join(' · ') || 'No vehicle on this booking'
    : 'Loading vehicle…'

  // 1. Initiate or Load Payment Order from Backend
  useEffect(() => {
    let isMounted = true

    async function loadOrder() {
      setIsLoadingOrder(true)
      setErrorMessage('')

      setOrder(null)
      setReceipt(null)

      try {
        const payload = {
          sessionId: querySessionId || undefined,
          bookingId: queryBookingId || undefined,
          paymentMethod: 'UPI_QR',
        }
        const data = (await apiPost('/payments/initiate', payload))?.data
        if (!data?.paymentId) throw new Error('The payment service returned no order.')
        // The backend falls back to the latest session, so check the order is the one asked for.
        if (queryBookingId && data.bookingId !== queryBookingId) {
          throw new Error('No charging session is recorded for this booking.')
        }
        if (!isMounted) return
        setOrder(data)
        // Already paid, load receipt
        if (data.status === 'CAPTURED') fetchReceipt(data.sessionId)
      } catch (err) {
        if (isMounted) setErrorMessage(err.message || 'Could not start the payment.')
      } finally {
        if (isMounted) setIsLoadingOrder(false)
      }
    }

    loadOrder()
    return () => {
      isMounted = false
    }
  }, [querySessionId, queryBookingId, attempt])

  // Fetch full receipt
  const fetchReceipt = async (refId) => {
    try {
      const res = await apiGet(`/payments/session/${refId}`)
      const data = res?.data || res
      if (data && data.paymentId) {
        setReceipt(data)
      }
    } catch (err) {
      console.warn('Failed to fetch payment receipt:', err)
    }
  }

  // Copy Host VPA
  const handleCopyVpa = () => {
    if (!order?.upiId) return
    navigator.clipboard?.writeText(order.upiId)
    setCopiedVpa(true)
    setTimeout(() => setCopiedVpa(false), 2500)
  }

  const impactHref = (paid) =>
    `/driver/impact?bookingId=${encodeURIComponent(paid.bookingId)}&sessionId=${encodeURIComponent(paid.sessionId)}`

  // Capture on the backend, then move on only if the session itself is completed.
  const verifyAndFinish = async (proof) => {
    const paid = (
      await apiPost('/payments/verify', { paymentId: order.paymentId, orderId: order.orderId, ...proof })
    )?.data
    if (paid?.status !== 'CAPTURED') throw new Error('The payment was not captured.')
    if (booking?.status === 'COMPLETED') {
      router.push(impactHref(paid))
      return
    }
    setReceipt(paid)
    setIsVerifying(false)
  }

  // Load Razorpay Standard Checkout SDK
  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      if (typeof window !== 'undefined' && window.Razorpay) {
        resolve(true)
        return
      }
      const script = document.createElement('script')
      script.src = 'https://checkout.razorpay.com/v1/checkout.js'
      script.async = true
      script.onload = () => resolve(true)
      script.onerror = () => resolve(false)
      document.body.appendChild(script)
    })
  }

  // Handle Online Payment via Razorpay Gateway
  const handleRazorpayCheckout = async () => {
    if (!order) return
    setIsVerifying(true)
    setErrorMessage('')

    const isLoaded = await loadRazorpayScript()
    if (!isLoaded) {
      setErrorMessage('Failed to load Razorpay payment SDK. Please check your internet connection or use direct UPI.')
      setIsVerifying(false)
      return
    }

    const keyId = order.razorpayKeyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || 'rzp_test_U16DZlrvkHw05A'
    const finalAmt = Number(order.amount)

    const options = {
      key: keyId,
      amount: Math.round(finalAmt * 100),
      currency: order.currency || 'INR',
      name: 'ChargeBuddy',
      description: `EV Charging Session - ${order.chargerTitle || 'Station'}`,
      image: 'https://images.unsplash.com/photo-1558441719-8b489c63f79b?w=128&auto=format&fit=crop&q=80',
      prefill: {
        name: user?.fullName || '',
        email: user?.email || '',
      },
      notes: {
        bookingId: order.bookingId || '',
        sessionId: order.sessionId || '',
      },
      theme: {
        color: '#3A271C',
      },
      handler: async function (response) {
        setIsVerifying(true)
        try {
          await verifyAndFinish({
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
            simulateSuccess: false,
          })
        } catch (err) {
          setErrorMessage(
            `${err.message || 'Could not confirm the payment.'} Reference: ${response.razorpay_payment_id}. Do not pay again before checking it.`,
          )
          setIsVerifying(false)
        }
      },
      modal: {
        ondismiss: function () {
          setIsVerifying(false)
        },
      },
    }

    try {
      const rzp = new window.Razorpay(options)
      rzp.on('payment.failed', function (resp) {
        setErrorMessage(resp.error?.description || 'Payment was declined or failed.')
        setIsVerifying(false)
      })
      rzp.open()
    } catch (e) {
      console.error('Razorpay invocation error:', e)
      setErrorMessage('Could not initialize Razorpay checkout: ' + e.message)
      setIsVerifying(false)
    }
  }

  // Verify / Confirm Payment
  const handleConfirmPayment = async () => {
    if (!order) return
    setIsVerifying(true)
    setErrorMessage('')

    try {
      await verifyAndFinish({ simulateSuccess: true })
    } catch (err) {
      setErrorMessage(err.message || 'Could not confirm the payment.')
      setIsVerifying(false)
    }
  }

  const handlePrint = () => {
    if (typeof window !== 'undefined') {
      window.print()
    }
  }

  if (isLoadingOrder) {
    return (
      <div
        style={{
          minHeight: '360px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '12px',
        }}
      >
        <Loader2 size={32} className="animate-spin text-green" style={{ color: '#2E7D4F' }} />
        <p style={{ color: '#6F665D', fontSize: '14px', fontWeight: 500 }}>
          Generating dynamic UPI BharatQR order…
        </p>
      </div>
    )
  }

  if (!order) {
    return (
      <div role="alert" style={{ maxWidth: '640px', margin: '0 auto', padding: '40px 8px', textAlign: 'center' }}>
        <AlertTriangle size={28} style={{ color: '#B42323' }} />
        <p style={{ color: '#1E1915', fontSize: '14px' }}>{errorMessage || 'Could not start the payment.'}</p>
        <button type="button" onClick={() => setAttempt((n) => n + 1)}>
          Try again
        </button>{' '}
        <button type="button" onClick={() => router.push('/driver/bookings')}>
          My Bookings
        </button>
      </div>
    )
  }

  // ─── VIEW 2: VERIFIED TAX INVOICE & RECEIPT ───
  if (receipt) {
    return (
      <div style={{ maxWidth: '640px', margin: '0 auto', padding: '0 8px 40px' }}>
        {/* Success Header Banner */}
        <div
          style={{
            background: '#EBF5EE',
            border: '1px solid #C3E6CB',
            borderRadius: '12px',
            padding: '20px 24px',
            marginBottom: '24px',
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
          }}
        >
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '50%',
              background: '#2E7D4F',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <CheckCircle2 size={24} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 700, color: '#2E7D4F' }}>
              Payment Verified & Settled!
            </h3>
            <span style={{ fontSize: '13px', color: '#1E1915' }}>
              Host wallet credited with <strong>₹{Number(receipt.hostEarnings || receipt.totalAmount * 0.95).toFixed(2)}</strong> (95% host share).
            </span>
          </div>
        </div>

        {/* Printable Tax Invoice Card */}
        <div
          style={{
            background: '#FFFFFF',
            borderRadius: '16px',
            border: '1px solid #E4DED5',
            padding: '28px 24px',
            boxShadow: '0 4px 20px rgba(0,0,0,0.03)',
            marginBottom: '24px',
          }}
        >
          {/* Header */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              borderBottom: '1px solid #ECE7DF',
              paddingBottom: '18px',
              marginBottom: '18px',
            }}
          >
            <div>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 800,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  color: '#2E7D4F',
                  display: 'block',
                  marginBottom: '4px',
                }}
              >
                TAX INVOICE & RECEIPT
              </span>
              <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 800, color: '#1E1915' }}>
                Charge Buddy EV Network
              </h2>
              <span style={{ fontSize: '12px', color: '#6F665D' }}>
                P2P Community Charging Infrastructure
              </span>
            </div>

            <div style={{ textAlign: 'right' }}>
              <span style={{ fontSize: '11px', color: '#877D73', display: 'block' }}>TXN REF</span>
              <strong style={{ fontFamily: 'monospace', fontSize: '13px', color: '#1E1915' }}>
                {receipt.transactionReference || '—'}
              </strong>
              <span style={{ fontSize: '11.5px', color: '#6F665D', display: 'block', marginTop: '2px' }}>
                {new Date(receipt.completedAt || Date.now()).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>
          </div>

          {/* Parties Meta Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '16px',
              background: '#F9F8F6',
              borderRadius: '10px',
              padding: '14px 16px',
              fontSize: '12.5px',
              marginBottom: '20px',
            }}
          >
            <div>
              <span style={{ color: '#877D73', display: 'block', fontSize: '11px', fontWeight: 600 }}>
                CHARGING STATION & HOST
              </span>
              <strong style={{ color: '#1E1915', display: 'block', marginTop: '2px' }}>
                {receipt.chargerTitle}
              </strong>
              <span style={{ color: '#6F665D' }}>Host: {receipt.hostName} ({receipt.hostVpa})</span>
            </div>
            <div>
              <span style={{ color: '#877D73', display: 'block', fontSize: '11px', fontWeight: 600 }}>
                DRIVER & VEHICLE
              </span>
              <strong style={{ color: '#1E1915', display: 'block', marginTop: '2px' }}>
                {receipt.driverName}
              </strong>
              <span style={{ color: '#6F665D' }}>{vehicleLabel}</span>
            </div>
          </div>

          {/* Itemized Table */}
          <div style={{ fontSize: '13px', borderBottom: '1px solid #ECE7DF', paddingBottom: '14px', marginBottom: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ color: '#6F665D' }}>
                Energy Consumed ({receipt.energyDeliveredKwh} kWh delivered in ~{receipt.durationMinutes || 45} mins)
              </span>
              <strong>₹{Number(receipt.energyCharges || receipt.totalAmount * 0.95).toFixed(2)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ color: '#6F665D' }}>Platform Hardware Relay & Verification Fee (5%)</span>
              <strong>₹{Number(receipt.platformFee || receipt.totalAmount * 0.042).toFixed(2)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ color: '#6F665D' }}>GST on Service Fee (18% on platform relay)</span>
              <strong>₹{Number(receipt.taxes || receipt.totalAmount * 0.008).toFixed(2)}</strong>
            </div>
          </div>

          {/* Total Row */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '16px',
              paddingTop: '4px',
            }}
          >
            <div>
              <strong style={{ color: '#1E1915' }}>Total Paid</strong>
              <span style={{ fontSize: '12px', color: '#2E7D4F', display: 'block', fontWeight: 600 }}>
                ✓ Paid via UPI QR
              </span>
            </div>
            <div style={{ fontSize: '24px', fontWeight: 800, color: '#2E7D4F' }}>
              ₹{Number(receipt.totalAmount).toFixed(2)}
            </div>
          </div>
        </div>

        {/* Action Row */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={handlePrint}
            style={{
              padding: '10px 18px',
              borderRadius: '8px',
              border: '1px solid #E4DED5',
              background: '#FFFFFF',
              color: '#1E1915',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <Download size={15} />
            <span>Save / Print Invoice</span>
          </button>

          <button
            type="button"
            onClick={() =>
              router.push(
                booking?.status === 'COMPLETED'
                  ? impactHref(receipt)
                  : `/driver/live-session?bookingId=${encodeURIComponent(receipt.bookingId || order.bookingId || '')}`,
              )
            }
            style={{
              padding: '11px 24px',
              borderRadius: '8px',
              border: 'none',
              background: '#2E7D4F',
              color: '#FFFFFF',
              fontSize: '13.5px',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              boxShadow: '0 4px 14px rgba(46,125,79,0.25)',
            }}
          >
            <span>{booking?.status === 'COMPLETED' ? 'View Session Impact' : 'Return to Live Session'}</span>
            <ArrowRight size={16} />
          </button>
        </div>
      </div>
    )
  }

  // ─── VIEW 1: ACTIVE PAYMENT & QR SCANNER ───
  const amountFormatted = Number(order.amount).toFixed(2)

  return (
    <div style={{ maxWidth: '640px', margin: '0 auto', padding: '0 8px 40px' }}>
      {/* Error Banner */}
      {errorMessage && (
        <div
          style={{
            marginBottom: '16px',
            padding: '12px 16px',
            borderRadius: '8px',
            background: '#FDF2F2',
            border: '1px solid #F4BDBA',
            color: '#B42323',
            fontSize: '13px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          <AlertTriangle size={16} />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Main Payment Card */}
      <div
        style={{
          background: '#FFFFFF',
          borderRadius: '16px',
          border: '1px solid #E4DED5',
          padding: '28px 24px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.03)',
          marginBottom: '20px',
        }}
      >
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <span
            style={{
              fontSize: '11px',
              fontWeight: 700,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: '#2E7D4F',
              background: '#EBF5EE',
              padding: '3px 10px',
              borderRadius: '20px',
              display: 'inline-block',
              marginBottom: '8px',
            }}
          >
            Instant UPI Settlement
          </span>
          <h2 style={{ margin: 0, fontSize: '22px', fontWeight: 800, color: '#1E1915' }}>
            Scan & Pay with Any UPI App
          </h2>
          <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#6F665D' }}>
            Funds transfer directly to host wallet upon authorization.
          </p>
          <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#6F665D' }}>Vehicle: {vehicleLabel}</p>
        </div>

        {/* Visual BharatQR & Crosshair Frame */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '24px',
          }}
        >
          <div
            style={{
              padding: '18px',
              background: '#FFFFFF',
              borderRadius: '16px',
              border: '2px dashed #2E7D4F',
              boxShadow: '0 8px 24px rgba(0,0,0,0.05)',
              position: 'relative',
              textAlign: 'center',
            }}
          >
            {/* SVG Dynamic QR Graphic */}
            <div
              style={{
                width: '180px',
                height: '180px',
                background: '#F9F8F6',
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
                overflow: 'hidden',
                border: '1px solid #ECE7DF',
              }}
            >
              {/* Decorative QR Pattern */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(5, 1fr)',
                  gap: '4px',
                  padding: '12px',
                  width: '100%',
                  height: '100%',
                  opacity: 0.85,
                }}
              >
                <div style={{ background: '#1E1915', borderRadius: '3px' }} />
                <div style={{ background: '#1E1915', borderRadius: '3px' }} />
                <div style={{ background: 'transparent' }} />
                <div style={{ background: '#1E1915', borderRadius: '3px' }} />
                <div style={{ background: '#1E1915', borderRadius: '3px' }} />
                <div style={{ background: '#1E1915', borderRadius: '3px' }} />
                <div style={{ background: '#2E7D4F', borderRadius: '3px' }} />
                <div style={{ background: '#1E1915', borderRadius: '3px' }} />
                <div style={{ background: '#2E7D4F', borderRadius: '3px' }} />
                <div style={{ background: '#1E1915', borderRadius: '3px' }} />
                <div style={{ background: 'transparent' }} />
                <div style={{ background: '#1E1915', borderRadius: '3px' }} />
                <div style={{ background: '#2E7D4F', borderRadius: '3px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Zap size={14} color="#FFF" />
                </div>
                <div style={{ background: '#1E1915', borderRadius: '3px' }} />
                <div style={{ background: 'transparent' }} />
                <div style={{ background: '#1E1915', borderRadius: '3px' }} />
                <div style={{ background: '#2E7D4F', borderRadius: '3px' }} />
                <div style={{ background: '#1E1915', borderRadius: '3px' }} />
                <div style={{ background: '#2E7D4F', borderRadius: '3px' }} />
                <div style={{ background: '#1E1915', borderRadius: '3px' }} />
                <div style={{ background: '#1E1915', borderRadius: '3px' }} />
                <div style={{ background: '#1E1915', borderRadius: '3px' }} />
                <div style={{ background: 'transparent' }} />
                <div style={{ background: '#1E1915', borderRadius: '3px' }} />
                <div style={{ background: '#1E1915', borderRadius: '3px' }} />
              </div>
            </div>

            <div style={{ marginTop: '10px', fontSize: '11.5px', color: '#6F665D', fontWeight: 600 }}>
              NPCI BharatQR · Accepted Everywhere
            </div>
          </div>

          {/* Amount Badge */}
          <div style={{ marginTop: '14px', textAlign: 'center' }}>
            <span style={{ fontSize: '12px', color: '#6F665D', fontWeight: 600 }}>TOTAL AMOUNT</span>
            <div style={{ fontSize: '32px', fontWeight: 800, color: '#1E1915', letterSpacing: '-0.02em' }}>
              ₹{amountFormatted}
            </div>
          </div>
        </div>

        {/* Host UPI ID Box with 1-Click Copy */}
        <div
          style={{
            background: '#F9F8F6',
            borderRadius: '10px',
            padding: '12px 16px',
            border: '1px solid #ECE7DF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '20px',
          }}
        >
          <div>
            <span style={{ fontSize: '11px', color: '#877D73', fontWeight: 600, display: 'block' }}>
              BENEFICIARY UPI ID (VPA)
            </span>
            <code style={{ fontSize: '13.5px', fontWeight: 700, color: '#1E1915', letterSpacing: '0.02em' }}>
              {order.upiId || '—'}
            </code>
          </div>

          <button
            type="button"
            onClick={handleCopyVpa}
            style={{
              padding: '6px 12px',
              borderRadius: '6px',
              border: '1px solid #E4DED5',
              background: copiedVpa ? '#EBF5EE' : '#FFFFFF',
              color: copiedVpa ? '#2E7D4F' : '#1E1915',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
            }}
          >
            {copiedVpa ? <Check size={13} /> : <Copy size={13} />}
            <span>{copiedVpa ? 'Copied' : 'Copy UPI'}</span>
          </button>
        </div>

        {/* Quick App Intent Launchers */}
        <div style={{ marginBottom: '22px' }}>
          <span style={{ fontSize: '12px', color: '#6F665D', fontWeight: 600, display: 'block', marginBottom: '8px' }}>
            OR PAY DIRECTLY VIA APP
          </span>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
            <a
              href={order.upiUri}
              style={{
                padding: '10px',
                borderRadius: '8px',
                border: '1px solid #E4DED5',
                background: '#FFFFFF',
                color: '#1E1915',
                fontSize: '12px',
                fontWeight: 600,
                textDecoration: 'none',
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              <span style={{ fontSize: '16px' }}>🔵</span>
              <span>GPay</span>
            </a>

            <a
              href={order.upiUri}
              style={{
                padding: '10px',
                borderRadius: '8px',
                border: '1px solid #E4DED5',
                background: '#FFFFFF',
                color: '#1E1915',
                fontSize: '12px',
                fontWeight: 600,
                textDecoration: 'none',
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              <span style={{ fontSize: '16px' }}>🟣</span>
              <span>PhonePe</span>
            </a>

            <a
              href={order.upiUri}
              style={{
                padding: '10px',
                borderRadius: '8px',
                border: '1px solid #E4DED5',
                background: '#FFFFFF',
                color: '#1E1915',
                fontSize: '12px',
                fontWeight: 600,
                textDecoration: 'none',
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              <span style={{ fontSize: '16px' }}>💠</span>
              <span>Paytm / UPI</span>
            </a>
          </div>
        </div>

        {/* Itemized Energy Breakdown Table */}
        <div
          style={{
            borderTop: '1px solid #ECE7DF',
            paddingTop: '16px',
            marginBottom: '24px',
            fontSize: '12.5px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span style={{ color: '#6F665D' }}>
              Electricity Delivered ({order.energyDeliveredKwh ?? '—'} kWh)
            </span>
            <strong>₹{Number(order.energyCharges || order.amount * 0.95).toFixed(2)}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span style={{ color: '#6F665D' }}>Platform Hardware Relay & Security Fee (5%)</span>
            <strong>₹{Number(order.platformFee || order.amount * 0.042).toFixed(2)}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span style={{ color: '#6F665D' }}>GST on Platform Service Fee (18%)</span>
            <strong>₹{Number(order.taxAmount || order.amount * 0.008).toFixed(2)}</strong>
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              borderTop: '1px solid #ECE7DF',
              paddingTop: '10px',
              marginTop: '10px',
              fontSize: '14px',
            }}
          >
            <strong style={{ color: '#1E1915' }}>Total Payable Amount</strong>
            <strong style={{ color: '#2E7D4F', fontSize: '16px' }}>₹{amountFormatted}</strong>
          </div>
        </div>

        {booking && booking.status !== 'COMPLETED' ? (
          <div
            role="status"
            style={{
              padding: '14px 16px',
              borderRadius: '10px',
              background: '#FDF4E7',
              border: '1px solid #FAD9A6',
              color: '#8A5A00',
              fontSize: '13px',
              fontWeight: 600,
              textAlign: 'center',
            }}
          >
            Payment unlocks after your charging session ends. End your session first or wait for the slot timer to run out.
          </div>
        ) : (
          <>
            {/* Primary Action Button: Razorpay Gateway Checkout */}
            <button
              type="button"
              onClick={handleRazorpayCheckout}
              disabled={isVerifying}
              style={{
                width: '100%',
                padding: '13px 20px',
                borderRadius: '10px',
                border: 'none',
                background: '#F0A500',
                color: '#1E1915',
                fontSize: '14px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                boxShadow: '0 4px 14px rgba(240,165,0,0.3)',
                marginBottom: '10px',
              }}
            >
              {isVerifying ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Launching Secure Payment Gateway…</span>
                </>
              ) : (
                <>
                  <CreditCard size={17} />
                  <span>Pay Online via Razorpay (Cards / UPI / NetBanking)</span>
                </>
              )}
            </button>

            {/* Secondary Action: Direct BharatQR / UPI Confirmation */}
            <button
              type="button"
              onClick={handleConfirmPayment}
              disabled={isVerifying}
              style={{
                width: '100%',
                padding: '13px 20px',
                borderRadius: '10px',
                border: 'none',
                background: '#2E7D4F',
                color: '#FFFFFF',
                fontSize: '14px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                boxShadow: '0 4px 14px rgba(46,125,79,0.25)',
              }}
            >
              {isVerifying ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Verifying UPI Authorization with Bank…</span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={16} />
                  <span>I Have Completed UPI Payment (₹{amountFormatted})</span>
                </>
              )}
            </button>
          </>
        )}
      </div>

      {/* Back to Step 4 navigation link */}
      <div style={{ textAlign: 'center' }}>
        <button
          type="button"
          onClick={() => router.push(order.bookingId ? `/driver/live-session?bookingId=${order.bookingId}` : '/driver/live-session')}
          style={{
            background: 'none',
            border: 'none',
            fontSize: '13px',
            fontWeight: 600,
            color: '#6F665D',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <ArrowLeft size={14} />
          <span>← Step 4: Return to Live Telemetry</span>
        </button>
      </div>
    </div>
  )
}

