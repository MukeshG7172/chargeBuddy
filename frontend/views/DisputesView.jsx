'use client'

import { useState } from 'react'
import { CheckCircle2, LifeBuoy, Ticket } from 'lucide-react'
import { createDispute, getDisputes, getDriverBookings, getHostBookings, isEndpointPending } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'
import useApi from '@/components/common/useApi'
import EmptyState from '@/components/common/EmptyState'
import ErrorState from '@/components/common/ErrorState'
import { isHostRole } from '@/components/common/PortalShell'
import { Badge, PageHeader, Pills, Skeleton, Spinner, card, cx, field, primaryButton } from '@/components/common/ui'
import { slotLabel } from '@/components/host/bookingFacts'

const CATEGORIES = [
  { value: 'CHARGER_OFFLINE', label: 'Charger Offline' },
  { value: 'BILLING_MISMATCH', label: 'Billing Mismatch' },
  { value: 'ACCESS_BLOCKED', label: 'Access Blocked' },
  { value: 'OTHER', label: 'Other' },
]

const RESOLVED = ['RESOLVED', 'CLOSED', 'REJECTED', 'WITHDRAWN']
const MIN_DESCRIPTION = 5

const isResolved = (ticket) => RESOLVED.includes(String(ticket.status || '').toUpperCase())

function ReportForm({ bookings, initialBookingId, unavailable, onCreated }) {
  const [bookingId, setBookingId] = useState(initialBookingId)
  const [category, setCategory] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [busy, setBusy] = useState(false)
  const [notSent, setNotSent] = useState(false)

  const list = [...(bookings.data || [])].sort((a, b) => new Date(b.startTime) - new Date(a.startTime))
  const selected = list.some((b) => b.id === bookingId) ? bookingId : ''

  const submit = async (event) => {
    event.preventDefault()
    setSuccess('')
    if (!selected) return setError('Choose the booking this is about.')
    if (!category) return setError('Choose a category.')
    if (description.trim().length < MIN_DESCRIPTION) {
      return setError(`Describe the problem in at least ${MIN_DESCRIPTION} characters.`)
    }
    setBusy(true)
    setError('')
    setNotSent(false)
    try {
      await createDispute({ bookingId: selected, category, description: description.trim() })
      setBookingId('')
      setCategory('')
      setDescription('')
      setSuccess('Dispute reported successfully.')
      onCreated()
    } catch (err) {
      if (isEndpointPending(err)) setNotSent(true)
      else setError(err.message || 'Could not send the report.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className={cx(card, 'flex min-w-0 flex-col gap-4 p-5')}>
      <h2 className="text-[19px] font-bold">Report an issue</h2>

      {bookings.error && (
        <ErrorState title="Could not load bookings" error={bookings.error} onRetry={bookings.reload} retrying={bookings.loading} />
      )}

      <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
        Booking
        <select className={field} value={selected} onChange={(e) => setBookingId(e.target.value)} disabled={!list.length}>
          <option value="">
            {bookings.loading ? 'Loading bookings…' : list.length ? 'Select a booking' : 'No bookings to report'}
          </option>
          {list.map((b) => (
            <option key={b.id} value={b.id}>
              {b.chargerTitle} · {slotLabel(b)}
            </option>
          ))}
        </select>
      </label>

      <div className="flex flex-col gap-1.5">
        <span className="text-[13px] font-semibold">Category</span>
        <Pills label="Category" options={CATEGORIES} value={category} onChange={setCategory} />
      </div>

      <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
        What happened?
        <textarea
          className={cx(field, 'resize-y py-2.5')}
          rows={5}
          maxLength={1000}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </label>

      {error && (
        <p role="alert" className="text-[13px] text-[#E53935]">
          {error}
        </p>
      )}
      {success && (
        <p
          role="status"
          className="flex items-center gap-2 rounded-[12px] border border-solid border-[#00C853]/30 bg-[#00C853]/10 px-3.5 py-2.5 text-[13px] font-semibold text-[#00692C]"
        >
          <CheckCircle2 size={16} className="shrink-0" aria-hidden="true" />
          <span>{success}</span>
        </p>
      )}
      {(unavailable || notSent) && (
        <p role="status" className="text-[13px] text-[#8A5A00]">
          {notSent
            ? 'Disputes service did not respond (restart the backend server to activate /api/v1/disputes). Your text is still here.'
            : 'Disputes service is connecting — restart the backend server if this persists.'}
        </p>
      )}

      <button type="submit" disabled={busy || !list.length} className={cx(primaryButton, 'w-full')}>
        {busy && <Spinner />}
        Submit report
      </button>
    </form>
  )
}

function TicketCard({ ticket }) {
  const resolved = isResolved(ticket)
  const category = CATEGORIES.find((c) => c.value === ticket.category)?.label || ticket.category || 'Issue'
  const created = ticket.createdAt ? new Date(ticket.createdAt) : null
  return (
    <li className={cx(card, 'flex min-w-0 flex-col gap-2 p-4')}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[14px] font-semibold">{category}</p>
        <Badge tone={resolved ? 'green' : 'amber'}>{String(ticket.status || 'OPEN').replace(/_/g, ' ')}</Badge>
      </div>
      <p className="text-[13px] break-words">{ticket.description || ticket.reason}</p>
      {ticket.resolution && (
        <p className="rounded-[12px] bg-[#F8F9FA] p-3 text-[13px] break-words">{ticket.resolution}</p>
      )}
      <p className="cb-num text-[11px] break-all text-[#6B7280]">
        {ticket.bookingId && `Booking ${ticket.bookingId}`}
        {created && !Number.isNaN(created.getTime()) && ` · ${created.toLocaleDateString('en-IN')}`}
      </p>
    </li>
  )
}

function TicketTracker({ tickets }) {
  const [tab, setTab] = useState('active')
  const { data, error, loading, reload } = tickets
  const all = data || []
  const visible = all.filter((t) => isResolved(t) === (tab === 'resolved'))

  let content
  if (error && isEndpointPending(error)) {
    content = (
      <EmptyState
        icon={LifeBuoy}
        title="Disputes service is being connected"
        description="Your tickets will show here once the service is live."
        actionLabel="Check again"
        onAction={reload}
      />
    )
  } else if (error) {
    content = <ErrorState title="Could not load tickets" error={error} onRetry={reload} retrying={loading} />
  } else if (!data) {
    content = <Skeleton rows={3} />
  } else if (!visible.length) {
    content = <EmptyState icon={Ticket} title={`No ${tab} tickets`} description="Reports you send will show here." />
  } else {
    content = (
      <ul className="flex flex-col gap-3">
        {visible.map((ticket, index) => (
          <TicketCard key={ticket.id || index} ticket={ticket} />
        ))}
      </ul>
    )
  }

  return (
    <section className="flex min-w-0 flex-col gap-4">
      <h2 className="text-[19px] font-bold">Your tickets</h2>
      <Pills
        label="Ticket status"
        options={[
          { value: 'active', label: 'Active', count: data ? all.filter((t) => !isResolved(t)).length : null },
          { value: 'resolved', label: 'Resolved', count: data ? all.filter(isResolved).length : null },
        ]}
        value={tab}
        onChange={setTab}
      />
      {content}
    </section>
  )
}

export default function DisputesView({ initialBookingId = '', onShowToast }) {
  const { user } = useAuth()
  const bookings = useApi(isHostRole(user?.role) ? getHostBookings : getDriverBookings)
  const tickets = useApi(getDisputes)

  const handleCreated = () => {
    onShowToast?.('Dispute reported successfully.', 'success')
    tickets.reload()
  }

  return (
    <>
      <PageHeader title="Disputes" description="Report a problem and follow its progress." />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <ReportForm
          bookings={bookings}
          initialBookingId={initialBookingId}
          unavailable={isEndpointPending(tickets.error)}
          onCreated={handleCreated}
        />
        <TicketTracker tickets={tickets} />
      </div>
    </>
  )
}
