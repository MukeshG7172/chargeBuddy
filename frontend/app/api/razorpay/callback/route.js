import { NextResponse } from 'next/server'

function buildRedirectTarget(request, payload) {
  const reqUrl = new URL(request.url)
  const returnToRaw = reqUrl.searchParams.get('returnTo') || '/driver/payment'
  const paymentId = reqUrl.searchParams.get('paymentId') || ''

  let target
  try {
    target = new URL(returnToRaw, reqUrl.origin)
    if (target.origin !== reqUrl.origin) {
      target = new URL('/driver/payment', reqUrl.origin)
    }
  } catch {
    target = new URL('/driver/payment', reqUrl.origin)
  }

  if (paymentId && !target.searchParams.get('paymentId')) {
    target.searchParams.set('paymentId', paymentId)
  }

  for (const [key, value] of Object.entries(payload)) {
    if (value != null && String(value).trim() !== '') {
      target.searchParams.set(key, String(value).trim())
    }
  }
  return target
}

export async function POST(request) {
  let payload = {}
  const contentType = request.headers.get('content-type') || ''

  try {
    if (contentType.includes('application/json')) {
      const json = await request.json()
      payload = {
        razorpay_payment_id: json?.razorpay_payment_id,
        razorpay_order_id: json?.razorpay_order_id,
        razorpay_signature: json?.razorpay_signature,
        razorpay_error: json?.error?.description || json?.error?.reason,
      }
    } else {
      const formData = await request.formData()
      payload = {
        razorpay_payment_id: formData.get('razorpay_payment_id'),
        razorpay_order_id: formData.get('razorpay_order_id'),
        razorpay_signature: formData.get('razorpay_signature'),
        razorpay_error: formData.get('error[description]') || formData.get('error[reason]'),
      }
    }
  } catch {
    // Fall back to empty payload and redirect back cleanly
  }

  return NextResponse.redirect(buildRedirectTarget(request, payload), 303)
}

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const payload = {
    razorpay_payment_id: searchParams.get('razorpay_payment_id'),
    razorpay_order_id: searchParams.get('razorpay_order_id'),
    razorpay_signature: searchParams.get('razorpay_signature'),
    razorpay_payment_link_id: searchParams.get('razorpay_payment_link_id'),
    razorpay_payment_link_reference_id: searchParams.get('razorpay_payment_link_reference_id'),
    razorpay_payment_link_status: searchParams.get('razorpay_payment_link_status'),
    razorpay_error: searchParams.get('razorpay_error') || searchParams.get('error[description]'),
  }
  return NextResponse.redirect(buildRedirectTarget(request, payload), 303)
}
