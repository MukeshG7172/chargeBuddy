'use client'

const CHECKOUT_SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js'
const DEFAULT_TEST_KEY = 'rzp_test_U16DZlrvkHw05A'

const RAZORPAY_CALLBACK_KEYS = [
  'razorpay_payment_id',
  'razorpay_payment_link_id',
  'razorpay_payment_link_reference_id',
  'razorpay_payment_link_status',
  'razorpay_order_id',
  'razorpay_signature',
  'razorpay_error',
  'paymentId',
]

/**
 * Build a clean absolute callback URL on the current origin for Razorpay redirect return.
 */
export function buildRazorpayCallbackUrl({ basePath, params = {}, paymentId = '' } = {}) {
  if (typeof window === 'undefined') return ''
  const target = new URL(basePath || window.location.pathname, window.location.origin)
  for (const [key, value] of Object.entries(params)) {
    if (value != null && String(value).trim() !== '') {
      target.searchParams.set(key, String(value).trim())
    }
  }
  if (paymentId) {
    target.searchParams.set('paymentId', String(paymentId).trim())
  }
  return target.toString()
}

/**
 * Parse Razorpay redirect callback query params from a URLSearchParams-compatible object.
 * Returns null if the URL does not contain a Razorpay callback payload.
 */
export function extractRazorpayCallbackFromSearchParams(searchParams) {
  if (!searchParams) return null
  const get = (key) => {
    const val = searchParams.get(key)
    return val ? val.trim() : ''
  }

  const razorpayPaymentId = get('razorpay_payment_id')
  const razorpayPaymentLinkId = get('razorpay_payment_link_id')
  const razorpayPaymentLinkReferenceId = get('razorpay_payment_link_reference_id')
  const razorpayPaymentLinkStatus = get('razorpay_payment_link_status')
  const orderId = get('razorpay_order_id')
  const razorpaySignature = get('razorpay_signature')
  const errorDescription = get('razorpay_error')
  const paymentId = get('paymentId')

  const hasCallback = Boolean(
    razorpayPaymentId || razorpayPaymentLinkId || razorpayPaymentLinkStatus || errorDescription,
  )
  if (!hasCallback) return null

  const statusLower = razorpayPaymentLinkStatus.toLowerCase()
  const isFailed =
    Boolean(errorDescription) ||
    (Boolean(statusLower) && statusLower !== 'paid') ||
    !razorpayPaymentId

  return {
    paymentId,
    orderId,
    razorpayPaymentId,
    razorpayPaymentLinkId,
    razorpayPaymentLinkReferenceId,
    razorpayPaymentLinkStatus,
    razorpaySignature,
    errorDescription,
    isPaymentLink: Boolean(razorpayPaymentLinkId),
    isFailed,
    callbackKey: [razorpayPaymentId, razorpayPaymentLinkId, orderId, errorDescription].filter(Boolean).join(':'),
  }
}

/**
 * Remove transient Razorpay redirect parameters from the browser URL without losing route params.
 */
export function stripRazorpayCallbackParams(urlHref) {
  if (typeof window === 'undefined') return '/'
  const url = new URL(urlHref || window.location.href, window.location.origin)
  RAZORPAY_CALLBACK_KEYS.forEach((key) => url.searchParams.delete(key))
  return `${url.pathname}${url.search}${url.hash}`
}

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
 * Launch Razorpay hosted checkout via full-page redirect when a Razorpay Payment Link URL
 * is available, or fall back to Razorpay Standard Checkout with redirect callback_url.
 */
export async function openRazorpayCheckout({
  order,
  user,
  callbackUrl = '',
  themeColor = '#006E2A',
  onSuccess,
  onDismiss,
  onFailed,
}) {
  if (typeof window !== 'undefined' && order?.razorpayCheckoutUrl) {
    window.location.assign(order.razorpayCheckoutUrl)
    return { redirected: true }
  }

  const loaded = await loadRazorpayScript()
  if (!loaded || typeof window === 'undefined' || typeof window.Razorpay !== 'function') {
    throw new Error(
      'Failed to load Razorpay Checkout SDK (checkout.razorpay.com). Check your internet connection or ad-blocker.',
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

  let resolvedCallbackUrl = ''
  if (callbackUrl && typeof window !== 'undefined') {
    try {
      const target = new URL(callbackUrl, window.location.origin)
      const bridge = new URL('/api/razorpay/callback', window.location.origin)
      bridge.searchParams.set('returnTo', `${target.pathname}${target.search}`)
      if (order?.paymentId) bridge.searchParams.set('paymentId', String(order.paymentId))
      resolvedCallbackUrl = bridge.toString()
    } catch {
      resolvedCallbackUrl = ''
    }
  }

  const buildOptions = (includeOrderId) => {
    const useRedirectCallback = Boolean(includeOrderId && hasGatewayOrderId && resolvedCallbackUrl)
    return {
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
      ...(useRedirectCallback
        ? {
            redirect: true,
            callback_url: resolvedCallbackUrl,
          }
        : {
            handler: (response) => {
              if (onSuccess) onSuccess(response)
            },
          }),
      modal: {
        ondismiss: () => {
          if (onDismiss) onDismiss()
        },
      },
    }
  }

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
