'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  Car,
  ChevronDown,
  CircleHelp,
  LifeBuoy,
  Mail,
  MessageSquareWarning,
  PlugZap,
  Search,
  Wrench,
  X,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import DriverHeader from '@/components/driver/DriverHeader'
import DriverFooter from '@/components/driver/DriverFooter'
import { HostFooter, HostHeader } from '@/components/host/dashboard/HostChrome'
import EmptyState from '@/components/common/EmptyState'
import { isHostRole } from '@/components/common/PortalShell'
import { cx, primaryButton, secondaryButton } from '@/components/common/ui'
import { fontVars } from '@/components/common/fonts'
import '@/app/driver-tailwind.css'

const CATEGORIES = [
  { id: 'all', label: 'All Topics', Icon: CircleHelp },
  { id: 'drivers', label: 'For EV Drivers', Icon: Car },
  { id: 'hosts', label: 'For Hosts', Icon: PlugZap },
  { id: 'support', label: 'Support & Troubleshooting', Icon: Wrench },
]

const FAQ_SECTIONS = [
  {
    id: 'drivers',
    title: 'For EV Drivers',
    description: 'Finding stations, reserving slots, Trip Planner, check-in OTPs, and payments.',
    Icon: Car,
    items: [
      {
        id: 'driver-explore',
        question: 'How do I explore nearby chargers and filter by connector or tariff?',
        answer:
          'Open Explore Map to view chargers around your area. Use the search bar to filter by charger name or address, and select filter chips like Type 2 / CCS2 or < ₹15/kWh to narrow down matching stations.',
      },
      {
        id: 'driver-book',
        question: 'How do I book a charging slot and what verification is required?',
        answer:
          'Select an available charger on Explore Map and choose Book a slot / Reserve Charger. Pick your vehicle, date, and charging window outside the host’s quiet hours. Verified email and phone details are required before confirming a reservation.',
      },
      {
        id: 'driver-otp',
        question: 'How does the 6-digit Check-In OTP work at the charger?',
        answer:
          'Every confirmed reservation generates a 6-digit handshake PIN on your booking pass under My Bookings. Share that code with the host when you arrive so they can validate your check-in and unlock power delivery.',
      },
      {
        id: 'driver-trip',
        question: 'How does the Trip Planner calculate optimal charging stops?',
        answer:
          'Enter your Starting Point (or click the location target button to use GPS) and Destination, choose your EV model, and set Current SoC and Target SoC at Arrival. ChargeBuddy computes route distance, recommends reachable charging stops keeping at least a 15% safety reserve, and estimates charging time.',
      },
      {
        id: 'driver-cancel',
        question: 'Can I reschedule or cancel an upcoming booking?',
        answer:
          'Yes. Open My Bookings and select your booking pass to reschedule to another conflict-free time slot or cancel an upcoming booking before check-in.',
      },
      {
        id: 'driver-pricing',
        question: 'How are charging sessions priced and paid?',
        answer:
          'Hosts set either a per-kWh rate (₹/kWh, with an estimated 85% charging curve and ₹15 minimum billing floor) or a per-hour rate (₹/hr). You can settle bookings using supported digital payment options such as UPI QR / Razorpay or Wallet.',
      },
    ],
  },
  {
    id: 'hosts',
    title: 'For Hosts',
    description: 'Station availability, driver check-in PINs, bookings, payouts, and GST invoices.',
    Icon: PlugZap,
    items: [
      {
        id: 'host-status',
        question: 'How do I switch my charger between Available, Offline, and Maintenance?',
        answer:
          'Use the status controls on your Host Overview dashboard or Chargers page. Set status to Available to accept bookings, Offline to hide the listing temporarily, or Maintenance when servicing hardware. Operating slots can be managed under Chargers and quiet hours under Quiet Hours.',
      },
      {
        id: 'host-otp',
        question: 'How do I verify a driver’s Check-In OTP?',
        answer:
          'Open Driver check-in (or click Verify Check-In OTP directly on an arrival card in Overview or Sessions) and enter the driver’s 6-digit handshake PIN. Validating the OTP activates the live charging session.',
      },
      {
        id: 'host-bookings',
        question: 'Where do I view upcoming, active, completed, and expired sessions?',
        answer:
          'Go to Sessions to filter across Upcoming (sorted soonest first), Active, Completed, Cancelled, and Expired tabs. Select Details on any booking card for driver, vehicle, and session telemetry.',
      },
      {
        id: 'host-earnings',
        question: 'How do I track earnings and wallet payouts?',
        answer:
          'The Host Overview cards and Earnings page display your total settled earnings, energy shared (kWh), average session size, and wallet balance across Today, 7 days, This month, and All time.',
      },
      {
        id: 'host-gst',
        question: 'How can I download GST invoices or session logs?',
        answer:
          'Use the GST Invoices or Export Logs actions in the Host Overview header or visit Earnings to review and export your completed session and payout records.',
      },
    ],
  },
  {
    id: 'support',
    title: 'Support & Troubleshooting',
    description: 'Quick fixes for station connectivity, check-in PIN errors, and billing queries.',
    Icon: Wrench,
    items: [
      {
        id: 'support-offline',
        question: 'Why does a charger appear Offline or fail telemetry sync?',
        answer:
          'Confirm power supply and network connectivity at the host station, ensure the charger status is set to Available rather than Offline or Maintenance, and refresh the Overview page to check the latest telemetry timestamp.',
      },
      {
        id: 'support-otp-fail',
        question: 'Why is a 6-digit Check-In OTP failing verification?',
        answer:
          'Check that the PIN has 6 digits, belongs to a confirmed or rescheduled booking on one of your chargers, and that the scheduled booking end time has not already expired.',
      },
      {
        id: 'support-billing',
        question: 'How do I report a billing discrepancy or session dispute?',
        answer:
          'Review the kWh delivered and final payout inside your booking details. If an issue remains unresolved, submit a ticket through Disputes or email support@chargebuddy.in with your booking ID.',
      },
    ],
  },
]

function HelpFallbackHeader({ isAuthenticated, backHref, onLogout }) {
  return (
    <header className="sticky top-0 z-30 border-0 border-b border-solid border-[#E5E7EB] bg-white">
      <div className="mx-auto flex min-h-16 w-full max-w-[1160px] items-center justify-between gap-4 px-4 sm:px-6 md:px-10">
        <Link href={backHref} className="flex items-center gap-2.5 text-[#141D23] no-underline">
          <PlugZap size={22} className="text-[#006E2A]" aria-hidden="true" />
          <span className="text-[17px] font-bold">ChargeBuddy</span>
        </Link>
        <div className="flex items-center gap-2.5">
          <Link href={backHref} className={secondaryButton}>
            <ArrowLeft size={16} aria-hidden="true" />
            {isAuthenticated ? 'Back to Portal' : 'Sign in'}
          </Link>
          {isAuthenticated && (
            <button type="button" onClick={onLogout} className={primaryButton}>
              Log out
            </button>
          )}
        </div>
      </div>
    </header>
  )
}

export default function HelpView() {
  const router = useRouter()
  const { user, isAuthenticated, logout, getRoleRoute } = useAuth()

  const [category, setCategory] = useState('all')
  const [query, setQuery] = useState('')
  const [openIds, setOpenIds] = useState(() => new Set(['driver-explore', 'host-status', 'support-offline']))

  const role = String(user?.role || '').toUpperCase().replace('ROLE_', '')
  const isHost = isAuthenticated && isHostRole(role)
  const isDriver = isAuthenticated && role === 'DRIVER'
  const backHref = isAuthenticated ? getRoleRoute(user?.role) : '/login'
  const disputesHref = isHost ? '/host/disputes' : '/disputes'

  const filteredSections = useMemo(() => {
    const q = query.trim().toLowerCase()
    return FAQ_SECTIONS.filter((section) => category === 'all' || section.id === category)
      .map((section) => ({
        ...section,
        items: section.items.filter(
          (item) =>
            !q ||
            item.question.toLowerCase().includes(q) ||
            item.answer.toLowerCase().includes(q) ||
            section.title.toLowerCase().includes(q)
        ),
      }))
      .filter((section) => section.items.length > 0)
  }, [category, query])

  const totalMatches = filteredSections.reduce((sum, s) => sum + s.items.length, 0)

  const toggleItem = (id) => {
    setOpenIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handleLogout = () => {
    logout?.()
    router.push('/login')
  }

  return (
    <div className={cx('driver-ui cb-ui flex min-h-screen w-full flex-col bg-[#F6FAFF] text-[#141D23]', fontVars)}>
      {isHost ? (
        <HostHeader user={user} onLogout={handleLogout} activeHref="/help" />
      ) : isDriver ? (
        <DriverHeader user={user} onLogout={handleLogout} active="/help" />
      ) : (
        <HelpFallbackHeader isAuthenticated={isAuthenticated} backHref={backHref} onLogout={handleLogout} />
      )}

      <main className="mx-auto flex w-full max-w-[1160px] flex-1 flex-col gap-6 px-4 py-6 sm:px-6 md:gap-8 md:px-10 md:py-10">
        <div>
          <Link
            href={backHref}
            className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#47464A] no-underline hover:text-[#141D23]"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            {isAuthenticated ? 'Back to dashboard' : 'Back to sign in'}
          </Link>
        </div>

        <section className="rounded-[20px] border border-solid border-[#E5E7EB] bg-white p-5 shadow-[0_8px_24px_rgba(15,15,17,0.05)] sm:p-8">
          <div className="flex flex-col gap-5">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#00C853]/10 px-3 py-1 text-[12px] font-semibold text-[#00692C]">
                <LifeBuoy size={14} aria-hidden="true" />
                CHARGEBUDDY HELP CENTER
              </span>
              <h1 className="mt-3 text-[28px] leading-tight font-bold tracking-[-0.4px] text-[#111111] sm:text-[34px]">
                How can we help you today?
              </h1>
              <p className="mt-1.5 max-w-[680px] text-[15px] text-[#47464A]">
                Find answers on charger discovery, Trip Planner routing, Check-In OTPs, host payouts, and troubleshooting.
              </p>
            </div>

            <div className="relative max-w-[640px]">
              <Search
                size={18}
                className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[#6B7280]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search FAQs (e.g. OTP, Trip Planner, GST invoices, wallet)..."
                aria-label="Search help articles"
                className="min-h-12 w-full rounded-[14px] border border-solid border-[#E5E7EB] bg-[#F8FAFC] pr-11 pl-11 text-[15px] text-[#111111] outline-none placeholder:text-[#6B7280] focus:border-[#0F0F11] focus:bg-white"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2.5 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-[#6B7280] hover:bg-[#E5E7EB]/60 hover:text-[#111111]"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              )}
            </div>

            <div role="tablist" aria-label="Help categories" className="flex flex-wrap gap-2">
              {CATEGORIES.map(({ id, label, Icon }) => {
                const active = category === id
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setCategory(id)}
                    className={cx(
                      'inline-flex min-h-10 items-center gap-2 rounded-full border border-solid px-4 text-[13px] font-semibold transition-colors',
                      active
                        ? 'border-[#0F0F11] bg-[#0F0F11] text-white'
                        : 'border-[#E5E7EB] bg-white text-[#141D23] hover:bg-[#F8FAFC]'
                    )}
                  >
                    <Icon size={15} className={active ? 'text-[#5CFD80]' : 'text-[#006E2A]'} aria-hidden="true" />
                    {label}
                  </button>
                )
              })}
            </div>
          </div>
        </section>

        {totalMatches === 0 ? (
          <EmptyState
            icon={CircleHelp}
            title="No matching help articles"
            description={`No FAQs matched "${query}". Try another keyword or clear your search filter.`}
            action={
              <button
                type="button"
                onClick={() => {
                  setQuery('')
                  setCategory('all')
                }}
                className={primaryButton}
              >
                Reset filters
              </button>
            }
          />
        ) : (
          <div className="flex flex-col gap-6">
            {filteredSections.map(({ id, title, description, Icon, items }) => (
              <section
                key={id}
                aria-labelledby={`help-sec-${id}`}
                className="rounded-[20px] border border-solid border-[#E5E7EB] bg-white p-5 shadow-[0_4px_16px_rgba(15,15,17,0.04)] sm:p-6"
              >
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-0 border-b border-solid border-[#F1F5F9] pb-4">
                  <div className="flex items-center gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#ECF5FE] text-[#006E2A]">
                      <Icon size={20} aria-hidden="true" />
                    </span>
                    <div>
                      <h2 id={`help-sec-${id}`} className="text-[18px] font-bold text-[#111111]">
                        {title}
                      </h2>
                      <p className="text-[13px] text-[#6B7280]">{description}</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-[#F1F5F9] px-3 py-1 text-[12px] font-semibold text-[#475569]">
                    {items.length} {items.length === 1 ? 'guide' : 'guides'}
                  </span>
                </div>

                <div className="flex flex-col divide-y divide-[#F1F5F9]">
                  {items.map((item) => {
                    const expanded = query.trim().length > 0 || openIds.has(item.id)
                    return (
                      <div key={item.id} className="py-1">
                        <button
                          type="button"
                          aria-expanded={expanded}
                          aria-controls={`faq-panel-${item.id}`}
                          onClick={() => toggleItem(item.id)}
                          className="flex w-full items-center justify-between gap-4 rounded-xl px-2 py-3.5 text-left text-[15px] font-semibold text-[#111111] transition-colors hover:bg-[#F8FAFC]"
                        >
                          <span>{item.question}</span>
                          <ChevronDown
                            size={18}
                            aria-hidden="true"
                            className={cx(
                              'shrink-0 text-[#6B7280] transition-transform duration-200',
                              expanded && 'rotate-180 text-[#006E2A]'
                            )}
                          />
                        </button>
                        {expanded && (
                          <div
                            id={`faq-panel-${item.id}`}
                            className="px-2 pb-4 text-[14px] leading-relaxed text-[#47464A]"
                          >
                            {item.answer}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </section>
            ))}
          </div>
        )}

        <section className="rounded-[20px] border border-solid border-[#E5E7EB] bg-white p-5 shadow-[0_8px_24px_rgba(15,15,17,0.05)] sm:p-7">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
            <div className="max-w-[600px]">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECF5FE] px-3 py-1 text-[12px] font-semibold text-[#006E2A]">
                DIRECT SUPPORT
              </span>
              <h2 className="mt-2.5 text-[20px] font-bold text-[#111111]">Still need help with a session or payout?</h2>
              <p className="mt-1 text-[14px] text-[#47464A]">
                Reach our team at <span className="font-semibold text-[#111111]">support@chargebuddy.in</span> or helpline{' '}
                <span className="cb-num font-semibold text-[#111111]">+91 44 4812 9000</span> (Daily, 7:00 AM – 11:00 PM IST).
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a href="mailto:support@chargebuddy.in" className={secondaryButton}>
                <Mail size={16} aria-hidden="true" />
                Email Support
              </a>
              {isAuthenticated && role !== 'ADMIN' ? (
                <Link href={disputesHref} className={primaryButton}>
                  <MessageSquareWarning size={16} aria-hidden="true" />
                  Open Disputes
                </Link>
              ) : !isAuthenticated ? (
                <Link href="/login" className={primaryButton}>
                  Sign in to Account
                </Link>
              ) : null}
            </div>
          </div>
        </section>
      </main>

      {isHost ? <HostFooter /> : <DriverFooter />}
    </div>
  )
}
