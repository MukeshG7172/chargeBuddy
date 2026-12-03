'use client'

const CHECKOUT_SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js'
const DEFAULT_TEST_KEY = 'rzp_test_U16DZlrvkHw05A'

/**
 * Dynamically load Razorpay Standard Checkout SDK once in browser context,
 * handling already-loaded / failed script tags and timeouts safely.
 */
export function loadRazorpayScript(timeoutMs = 8000) {
  return new Promise((resolve) => {
    if (typeof window !== 'undefined' && typeof window.Razorpay === 'function') {
      resolve(true)
      return
    }
    if (typeof document === 'undefined') {
      resolve(false)
      return
    }

    const existing = document.querySelector(`script[src="${CHECKOUT_SCRIPT_URL}"]`)
    if (existing) {
      if (existing.dataset.rzpState === 'loading') {
        let settled = false
        const timer = setTimeout(() => {
          if (!settled) {
            settled = true
            resolve(typeof window.Razorpay === 'function')
          }
        }, timeoutMs)

        existing.addEventListener(
          'load',
          () => {
            if (!settled) {
              settled = true
              clearTimeout(timer)
              resolve(typeof window.Razorpay === 'function')
            }
          },
          { once: true },
        )
        existing.addEventListener(
          'error',
          () => {
            if (!settled) {
              settled = true
              clearTimeout(timer)
              resolve(false)
            }
          },
          { once: true },
        )
        return
      }
      // Remove stale script element that finished/failed without initializing window.Razorpay
      existing.remove()
    }

    const script = document.createElement('script')
    script.src = CHECKOUT_SCRIPT_URL
    script.async = true
    script.dataset.rzpState = 'loading'

    let settled = false
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true
        script.dataset.rzpState = typeof window.Razorpay === 'function' ? 'ready' : 'error'
        resolve(typeof window.Razorpay === 'function')
      }
    }, timeoutMs)

    script.onload = () => {
      if (!settled) {
        settled = true
        clearTimeout(timer)
        script.dataset.rzpState = typeof window.Razorpay === 'function' ? 'ready' : 'error'
        resolve(typeof window.Razorpay === 'function')
      }
    }
    script.onerror = () => {
      if (!settled) {
        settled = true
        clearTimeout(timer)
        script.dataset.rzpState = 'error'
        resolve(false)
      }
    }
    document.body.appendChild(script)
  })
}

/**
 * Open Razorpay Standard Checkout modal for a prepared ChargeBuddy payment order.
 * If an order_id fails to open due to key/order mismatch in test mode, retries
 * cleanly in client test checkout mode without order_id.
 */
export async function openRazorpayCheckout({
  order,
  user,
  themeColor = '#006E2A',
  onSuccess,
  onDismiss,
  onFailed,
}) {
  const loaded = await loadRazorpayScript()
  if (!loaded || typeof window === 'undefined' || typeof window.Razorpay !== 'function') {
    throw new Error(
      'Failed to load Razorpay Checkout SDK (checkout.razorpay.com). Check internet/ad-blocker or use Simulate.',
    )
  }

  const rawKey =
    order.razorpayKeyId && !String(order.razorpayKeyId).includes('placeholder')
      ? String(order.razorpayKeyId).trim()
      : ''
  const envKey =
    process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID &&
    !String(process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID).includes('placeholder')
      ? String(process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID).trim()
      : ''
  const keyId = rawKey || envKey || DEFAULT_TEST_KEY

  const finalAmt = Number(order.amount || 0)
  if (!Number.isFinite(finalAmt) || finalAmt <= 0) {
    throw new Error('Invalid payment amount returned by backend order.')
  }

  const amountPaise = Math.max(100, Math.round(finalAmt * 100))
  const hasGatewayOrderId =
    Boolean(order.orderId) &&
    !String(order.orderId).startsWith('order_CB_') &&
    !String(order.orderId).includes('demo')

  const prefill = {}
  if (user?.fullName) prefill.name = String(user.fullName).trim()
  if (user?.email) prefill.email = String(user.email).trim()

  const buildOptions = (includeOrderId) => ({
    key: keyId,
    amount: amountPaise,
    currency: order.currency || 'INR',
    ...(includeOrderId && hasGatewayOrderId ? { order_id: order.orderId } : {}),
    name: 'ChargeBuddy',
    description: `EV Charging Session - ${order.chargerTitle || 'Station'}`,
    ...(Object.keys(prefill).length ? { prefill } : {}),
    notes: {
      bookingId: String(order.bookingId || ''),
      sessionId: String(order.sessionId || ''),
    },
    theme: {
      color: themeColor,
    },
    handler: (response) => {
      if (onSuccess) onSuccess(response)
    },
    modal: {
      ondismiss: () => {
        if (onDismiss) onDismiss()
      },
    },
  })

  const launch = (includeOrderId) => {
    const rzp = new window.Razorpay(buildOptions(includeOrderId))
    rzp.on('payment.failed', (resp) => {
      const desc = resp?.error?.description || resp?.error?.reason || 'Payment was declined or failed.'
      if (includeOrderId && hasGatewayOrderId && /order/i.test(desc)) {
        try {
          launch(false)
          return
        } catch {
          // Fall through to report error
        }
      }
      if (onFailed) onFailed(desc)
    })
    rzp.open()
    return rzp
  }

  try {
    return launch(hasGatewayOrderId)
  } catch (err) {
    if (hasGatewayOrderId) {
      return launch(false)
    }
    throw err
  }
}
