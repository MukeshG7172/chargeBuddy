'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { PlugZap, UserRound } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import { apiGet } from '@/lib/api'
import DriverSheet from '@/components/driver/DriverSheet'
import FilterBar from '@/components/driver/FilterBar'
import VerificationModal from '@/components/auth/VerificationModal'
import '@/app/driver-tailwind.css'

const DriverMapCanvas = dynamic(() => import('@/components/map/DriverMapCanvas'), { ssr: false })

// Default search origin (Anna Nagar, Chennai).
const ORIGIN = { lat: 13.085, lng: 80.2101 }
const RADIUS_KM = 25

const NAV_LINKS = [
  { href: '/driver', label: 'Explore Map', active: true },
  { href: '/driver/bookings', label: 'My Bookings' },
  { href: '/driver/trip-planner', label: 'Trips' },
  { href: '/driver/impact', label: 'Impact' },
]

/** ChargerResponseDTO → view model. Unknown values stay null. */
function toCharger(dto) {
  return {
    id: dto.id,
    title: dto.title || 'Unnamed charger',
    address: dto.address || '',
    hostName: dto.hostName || null,
    connectorType: dto.connectorType || null,
    powerOutputKw: dto.powerOutputKw ?? null,
    pricePerKwh: dto.pricePerKwh ?? null,
    pricePerHour: dto.pricePerHour ?? null,
    distance: dto.distanceKm ?? null,
    status: dto.status,
    lat: dto.latitude,
    lng: dto.longitude,
  }
}

function matchesFilter(charger, filter) {
  if (filter === 'type2') return ['TYPE_2', 'CCS_2'].includes(charger.connectorType)
  if (filter === 'under15') return charger.pricePerKwh != null && Number(charger.pricePerKwh) < 15
  return true
}

function DriverHeader({ user, onLogout }) {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <header className="relative z-20 flex h-16 shrink-0 items-center justify-between bg-[#F6FAFF]/80 px-4 shadow-[0_1px_8px_rgba(0,0,0,0.04)] backdrop-blur-[24px] md:px-12">
      <Link href="/driver" className="flex items-center gap-3 text-[#141D23] no-underline">
        <PlugZap size={24} className="text-[#006E2A]" aria-hidden="true" />
        <span className="text-[17px] font-semibold">ChargeBuddy</span>
      </Link>

      <nav aria-label="Driver" className="hidden items-center gap-6 md:flex">
        {NAV_LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            aria-current={link.active ? 'page' : undefined}
            className={`rounded-[8px] px-2 py-1 text-[14px] no-underline ${
              link.active ? 'bg-[#1B1B1D] text-white' : 'text-[#47464A] hover:text-[#141D23]'
            }`}
          >
            {link.label}
          </Link>
        ))}
      </nav>

      <div className="relative">
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          aria-expanded={menuOpen}
          aria-label="User menu"
          className="flex size-8 items-center justify-center rounded-full bg-black text-white"
        >
          <UserRound size={16} aria-hidden="true" />
        </button>

        {menuOpen && (
          <div className="absolute top-11 right-0 flex w-56 flex-col rounded-[12px] bg-white p-2 shadow-[0_8px_32px_rgba(15,15,17,0.12)]">
            <div className="border-0 border-b border-solid border-[#E6EFF8] px-3 py-2">
              <p className="truncate text-[13px] font-semibold text-[#141D23]">{user?.fullName || 'Driver'}</p>
              <p className="truncate text-[12px] text-[#47464A]">{user?.email}</p>
            </div>
            {NAV_LINKS.slice(1).map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-[8px] px-3 py-2 text-[13px] text-[#141D23] no-underline hover:bg-[#ECF5FE] md:hidden"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/help"
              className="rounded-[8px] px-3 py-2 text-[13px] text-[#141D23] no-underline hover:bg-[#ECF5FE]"
            >
              Help
            </Link>
            <button
              type="button"
              onClick={onLogout}
              className="rounded-[8px] px-3 py-2 text-left text-[13px] text-[#BA1A1A] hover:bg-[#FFDAD6]/40"
            >
              Log out
            </button>
          </div>
        )}
      </div>
    </header>
  )
}

function DriverFooter() {
  return (
    <footer className="flex min-h-[88px] flex-col items-center justify-between gap-2 bg-[#ECF5FE] px-4 py-5 md:flex-row md:px-12">
      <div className="flex items-center gap-2 text-[16px] font-semibold text-[#141D23]">
        <PlugZap size={20} className="text-[#006E2A]" aria-hidden="true" />
        ChargeBuddy Ecosystem
      </div>
      <p className="text-center text-[12px] text-[#47464A]">
        © 2024 ChargeBuddy Inc. All rights reserved. Seamless EV Discovery &amp; Booking.
      </p>
    </footer>
  )
}

export default function DriverView() {
  const router = useRouter()
  const { user, logout } = useAuth()

  const [chargers, setChargers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [searchQuery, setSearchQuery] = useState('')
  const [activeFilter, setActiveFilter] = useState('all')
  const [pickedId, setPickedId] = useState(null)
  const [showVerifyModal, setShowVerifyModal] = useState(false)

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError('')
      try {
        const res = await apiGet(
          `/chargers/nearby?lat=${ORIGIN.lat}&lng=${ORIGIN.lng}&radiusKm=${RADIUS_KM}`
        )
        if (!Array.isArray(res?.data)) throw new Error('Unexpected response from the charger service.')
        if (!cancelled) setChargers(res.data.map(toCharger))
      } catch (err) {
        if (!cancelled) {
          setChargers([])
          setError(err.message)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [attempt])

  const visibleChargers = useMemo(() => {
    const query = searchQuery.toLowerCase().trim()
    return chargers
      .filter(
        (c) =>
          matchesFilter(c, activeFilter) &&
          (!query || `${c.title} ${c.address}`.toLowerCase().includes(query))
      )
      .sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity))
  }, [chargers, searchQuery, activeFilter])

  // Fall back to the nearest visible charger when the picked one is filtered out.
  const selectedId = visibleChargers.some((c) => c.id === pickedId)
    ? pickedId
    : (visibleChargers[0]?.id ?? null)

  const handleSelect = useCallback((id) => setPickedId(id), [])

  const handleReserve = (id) => {
    if (user?.isVerified === false) {
      setShowVerifyModal(true)
      return
    }
    router.push(`/driver/book?chargerId=${encodeURIComponent(id)}`)
  }

  return (
    <div className="driver-ui flex min-h-screen w-full flex-col bg-[#F6FAFF] text-[#141D23]">
      <DriverHeader user={user} onLogout={logout} />

      <main className="relative isolate h-[calc(100dvh-64px)] min-h-[560px] overflow-hidden bg-[#E6EFF8] md:min-h-[720px]">
        <DriverMapCanvas
          origin={ORIGIN}
          chargers={visibleChargers}
          selectedId={selectedId}
          onSelect={handleSelect}
        />

        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between md:justify-start md:gap-8 md:px-12 md:py-6">
          <div className="px-3 pt-3 md:w-[672px] md:max-w-full md:p-0">
            <FilterBar
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              activeFilter={activeFilter}
              onFilterChange={setActiveFilter}
            />
          </div>

          <div className="flex max-h-[58%] min-h-0 flex-col md:max-h-none md:flex-1 md:items-start">
            <DriverSheet
              chargers={visibleChargers}
              radiusKm={RADIUS_KM}
              selectedId={selectedId}
              onSelect={handleSelect}
              onReserve={handleReserve}
              loading={loading}
              error={error}
              onRetry={() => setAttempt((n) => n + 1)}
            />
          </div>
        </div>
      </main>

      <DriverFooter />

      <VerificationModal isOpen={showVerifyModal} onClose={() => setShowVerifyModal(false)} />
    </div>
  )
}
