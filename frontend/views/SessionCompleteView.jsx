'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { ArrowRight, Link2, Loader2 } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { apiGet, createReview, isEndpointPending } from '@/lib/api'
import DriverHeader from '@/components/driver/DriverHeader'
import DriverFooter from '@/components/driver/DriverFooter'
import { CompletionHero, HostReviewCard, ImpactGrid } from '@/components/session/SessionPanels'
import { impactFor } from '@/components/session/impact'
import '@/app/driver-tailwind.css'

/**
 * The booking in the URL (else the latest completed one) plus its charging session.
 */
async function loadCompletedSession(requestedId) {
  let id = requestedId
  if (!id) {
    // The list is newest first.
    const list = (await apiGet('/bookings/my-bookings'))?.data
    id = list?.find((b) => b.status === 'COMPLETED')?.id
    if (!id) return { booking: null, session: null }
  }

  const encoded = encodeURIComponent(id)
  const [booking, session] = await Promise.all([
    apiGet(`/bookings/${encoded}`).then((res) => res?.data),
    apiGet(`/sessions/active?bookingId=${encoded}`)
      .then((res) => res?.data)
      .catch(() => null),
  ])
  if (!booking?.id) throw new Error('Booking not found.')
  // The session endpoint falls back to the driver's latest session, so check ownership.
  return { booking, session: session?.bookingId === booking.id ? session : null }
}

export default function SessionCompleteView() {
  const router = useRouter()
  const params = useSearchParams()
  const { user, logout } = useAuth()
  const requestedId = params.get('bookingId') || params.get('id') || ''
  const queryKwh = params.get('kwh')

  const [data, setData] = useState({ booking: null, session: null, loading: true, error: '' })
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [submit, setSubmit] = useState({ busy: false, done: false, error: '' })
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let live = true
    setData({ booking: null, session: null, loading: true, error: '' })
    setRating(0)
    setComment('')
    setSubmit({ busy: false, done: false, error: '' })
    loadCompletedSession(requestedId)
      .then((result) => live && setData({ ...result, loading: false, error: '' }))
      .catch(
        (err) =>
          live &&
          setData({ booking: null, session: null, loading: false, error: err.message || 'Could not load this session.' }),
      )
    return () => {
      live = false
    }
  }, [requestedId])

  const { booking, session, loading, error } = data
  const energyKwh = session?.energyDeliveredKwh ?? queryKwh
  const impact = impactFor(energyKwh, booking?.powerOutputKw ?? session?.chargerRatedKw)

  async function handleSubmit(event) {
    event.preventDefault()
    if (!booking || !rating || submit.busy) return
    setSubmit({ busy: true, done: false, error: '' })
    try {
      await createReview({
        bookingId: booking.id,
        sessionId: session?.id ?? null,
        revieweeId: booking.hostId,
        rating,
        comment: comment.trim() || null,
      })
      setSubmit({ busy: false, done: true, error: '' })
    } catch (err) {
      if (isEndpointPending(err)) {
        // Nothing was saved. Say so, and let the driver finish.
        setSubmit({ busy: false, done: false, pending: true, error: '' })
        return
      }
      setSubmit({ busy: false, done: false, error: err.message || 'Could not submit your review.' })
    }
  }

  async function handleShare() {
    const text = `My ${Number(energyKwh).toFixed(1)} kWh ChargeBuddy session saved about ${impact.netCo2SavedKg.toFixed(1)} kg net CO₂ and ${impact.petrolSavedL.toFixed(1)} L of petrol.`
    // Booking links are private to the driver, so share the app address only.
    const url = window.location.origin
    try {
      if (navigator.share) {
        await navigator.share({ title: 'ChargeBuddy Impact Certificate', text, url })
      } else {
        await navigator.clipboard.writeText(`${text} ${url}`)
        setNotice('Impact summary copied to clipboard.')
        setTimeout(() => setNotice(''), 3000)
      }
    } catch (err) {
      // Closing the share sheet is not an error.
      if (err?.name !== 'AbortError') setNotice('Sharing is not available in this browser.')
    }
  }

  const status = loading ? 'Loading your session…' : error || (!booking ? 'No completed charging session yet.' : '')

  return (
    <div className="driver-ui flex min-h-screen w-full flex-col bg-[#F6FAFF] text-[#141D23]">
      <DriverHeader user={user} onLogout={logout} active="/driver/impact" />

      <main className="mx-auto box-border w-full max-w-[1008px] flex-1 px-4 pt-8 pb-20">
        <CompletionHero />

        {status && (
          <p
            role={error ? 'alert' : 'status'}
            className={`mt-4 text-center text-[14px] ${error ? 'text-[#BA1A1A]' : 'text-[#47464A]'}`}
          >
            {status}
          </p>
        )}

        <div className="mt-8">
          <ImpactGrid {...impact} />
        </div>

        <form onSubmit={handleSubmit} className="mx-auto mt-8 max-w-[768px]">
          <HostReviewCard
            hostName={booking?.hostName || session?.hostName}
            rating={rating}
            onRating={setRating}
            comment={comment}
            onComment={setComment}
            disabled={!booking || submit.busy || submit.done || submit.pending}
          />

          {submit.pending && (
            <p role="status" className="mt-4 text-[14px] text-[#92400E]">
              Reviews service is being connected. Your review was not saved.
            </p>
          )}

          {submit.error && (
            <p role="alert" className="mt-4 text-[14px] text-[#BA1A1A]">
              {submit.error}
            </p>
          )}
          <p role="status" className="text-[14px] text-[#006E2A] [&:not(:empty)]:mt-4">
            {notice || (submit.done ? 'Thank you! Your review was submitted.' : '')}
          </p>

          <div className="mt-6 flex flex-col-reverse items-center justify-between gap-4 sm:flex-row">
            {submit.done || submit.pending ? (
              <button
                key="finish"
                type="button"
                onClick={() => router.push('/driver')}
                className="flex h-14 items-center gap-2 rounded-[8px] bg-black px-[37px] text-[16px] text-white shadow-[0_4px_16px_rgba(0,0,0,0.1)]"
              >
                Back to Live Map
                <ArrowRight size={18} aria-hidden="true" />
              </button>
            ) : (
              <button
                key="submit"
                type="submit"
                disabled={!booking || !rating || submit.busy}
                className="flex h-14 items-center gap-2 rounded-[8px] bg-black px-[37px] text-[16px] text-white shadow-[0_4px_16px_rgba(0,0,0,0.1)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Submit Review &amp; Finish
                {submit.busy ? (
                  <Loader2 size={18} className="cb-spin" aria-hidden="true" />
                ) : (
                  <ArrowRight size={18} aria-hidden="true" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={handleShare}
              disabled={loading || impact.netCo2SavedKg == null}
              className="flex items-center gap-2 text-[16px] text-[#006E2A] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Share Impact Certificate
              <Link2 size={18} aria-hidden="true" />
            </button>
          </div>
        </form>
      </main>

      <DriverFooter />
    </div>
  )
}
