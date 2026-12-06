'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { apiGet } from '@/lib/api'

const POLL_MS = 5000
const AWAITING = ['PENDING', 'CONFIRMED', 'RESCHEDULED']
const FINISHED = ['COMPLETED', 'CANCELLED']

const EMPTY = { booking: null, session: null, receipt: null, loading: true, error: '' }

/** True once a booking's scheduled endTime has passed. */
export function isBookingTimeOver(booking, nowMs = Date.now()) {
  if (!booking?.endTime) return false
  const endMs = new Date(booking.endTime).getTime()
  return !Number.isNaN(endMs) && endMs <= nowMs
}

/** Backend booking status (or booking object) → the stage shown on the pass. */
export function passStage(statusOrBooking, nowMs = Date.now()) {
  const status = typeof statusOrBooking === 'string' ? statusOrBooking : statusOrBooking?.status
  const booking = statusOrBooking && typeof statusOrBooking === 'object' ? statusOrBooking : null
  if (status === 'CANCELLED') return 'CANCELLED'
  if (status === 'COMPLETED') return 'COMPLETED'
  if (booking && isBookingTimeOver(booking, nowMs)) {
    return status === 'IN_PROGRESS' ? 'COMPLETED' : 'ENDED'
  }
  return AWAITING.includes(status) ? 'AWAITING_CHECKIN' : status
}

/** Without an ID in the URL: the running session, else the next slot, else the latest booking. */
function pickBooking(list) {
  const now = Date.now()
  return (
    list.find((b) => b.status === 'IN_PROGRESS') ||
    // The list is newest first, so the last upcoming entry is the soonest one.
    list.filter((b) => AWAITING.includes(b.status) && new Date(b.endTime).getTime() > now).pop() ||
    list[0]
  )
}

/** Resolves to the response data only if it belongs to this booking. */
async function getForBooking(path, bookingId) {
  try {
    const res = await apiGet(path)
    return res?.data?.bookingId === bookingId ? res.data : null
  } catch {
    // No session or receipt yet is normal.
    return null
  }
}

/**
 * Live booking pass data. Polls GET /bookings/{id} until the booking is finished,
 * adding session telemetry and the payment receipt once they can exist.
 * An empty ID picks a booking; null waits until the caller knows the ID.
 */
export default function useTicketBooking(requestedId, { includeSession = true } = {}) {
  const [state, setState] = useState(EMPTY)
  const [attempt, setAttempt] = useState(0)
  // Remembered so a refresh never jumps to another booking.
  const resolved = useRef({ requestedId: null, id: '' })

  const refresh = useCallback(() => setAttempt((n) => n + 1), [])

  useEffect(() => {
    if (requestedId === null) return undefined
    let live = true
    let timer

    if (resolved.current.requestedId !== requestedId) {
      resolved.current = { requestedId, id: requestedId }
      setState(EMPTY)
    }

    async function load() {
      // Hidden tabs wait for the next tick instead of calling the API.
      if (document.hidden) {
        timer = setTimeout(load, POLL_MS)
        return
      }
      let status
      try {
        if (!resolved.current.id) {
          const res = await apiGet('/bookings/my-bookings')
          if (!Array.isArray(res?.data)) throw new Error('Unexpected response from the booking service.')
          if (!live) return
          if (!res.data.length) {
            setState({ ...EMPTY, loading: false })
            return
          }
          resolved.current.id = pickBooking(res.data).id
        }

        const id = resolved.current.id
        const encoded = encodeURIComponent(id)
        const res = await apiGet(`/bookings/${encoded}`)
        const booking = res?.data
        if (!booking?.id) throw new Error(res?.message || 'Booking not found.')
        status = booking.status

        const [session, receipt] = await Promise.all([
          includeSession && (status === 'IN_PROGRESS' || status === 'COMPLETED')
            ? getForBooking(`/sessions/active?bookingId=${encoded}`, id)
            : null,
          status === 'IN_PROGRESS' || status === 'COMPLETED'
            ? getForBooking(`/payments/session/${encoded}`, id)
            : null,
        ])
        if (!live) return
        setState((s) => ({
          booking,
          session: session ?? s.session,
          receipt: receipt ?? s.receipt,
          loading: false,
          error: '',
        }))
      } catch (err) {
        if (!live) return
        // Keep the last good data on screen and try again.
        setState((s) => ({ ...s, loading: false, error: err.message || 'Could not load this booking.' }))
      }
      if (live && !FINISHED.includes(status)) timer = setTimeout(load, POLL_MS)
    }

    load()
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [requestedId, attempt, includeSession])

  return { ...state, refresh }
}
