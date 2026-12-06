'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import { apiGet } from '@/lib/api'
import { TAMIL_NADU_MOCK_CHARGERS, TAMIL_NADU_RANGE_KM, haversineKm } from '@/data/tamilNaduChargers'
import DriverSheet from '@/components/driver/DriverSheet'
import FilterBar from '@/components/driver/FilterBar'
import DriverHeader from '@/components/driver/DriverHeader'
import DriverFooter from '@/components/driver/DriverFooter'
import VerificationModal from '@/components/auth/VerificationModal'
import '@/app/driver-tailwind.css'

const DriverMapCanvas = dynamic(() => import('@/components/map/DriverMapCanvas'), { ssr: false })

// Default search origin (Anna Nagar, Chennai).
const ORIGIN = { lat: 13.085, lng: 80.2101 }
const RADIUS_KM = 25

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
    distance:
      dto.distanceKm ??
      (dto.latitude != null && dto.longitude != null
        ? haversineKm(ORIGIN.lat, ORIGIN.lng, dto.latitude, dto.longitude)
        : null),
    status: dto.status,
    lat: dto.latitude,
    lng: dto.longitude,
    isMock: Boolean(dto.isMock),
  }
}

function matchesFilter(charger, filter) {
  if (filter === 'type2') return ['TYPE_2', 'CCS_2'].includes(charger.connectorType)
  if (filter === 'under15') return charger.pricePerKwh != null && Number(charger.pricePerKwh) < 15
  return true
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
  const [scope, setScope] = useState('tn')
  const [pickedId, setPickedId] = useState(null)
  const [selectionTick, setSelectionTick] = useState(0)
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

  const combinedChargers = useMemo(() => {
    if (scope !== 'tn') return chargers
    const seen = new Set(chargers.map((c) => c.id))
    const mocks = TAMIL_NADU_MOCK_CHARGERS.filter((m) => !seen.has(m.id)).map(toCharger)
    return [...chargers, ...mocks]
  }, [chargers, scope])

  const visibleChargers = useMemo(() => {
    const query = searchQuery.toLowerCase().trim()
    return combinedChargers
      .filter(
        (c) =>
          matchesFilter(c, activeFilter) &&
          (!query || `${c.title} ${c.address} ${c.hostName || ''}`.toLowerCase().includes(query))
      )
      .sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity))
  }, [combinedChargers, searchQuery, activeFilter])

  // Fall back to the nearest visible charger when the picked one is filtered out.
  const selectedId = visibleChargers.some((c) => c.id === pickedId)
    ? pickedId
    : (visibleChargers[0]?.id ?? null)

  const handleSelect = useCallback((id) => {
    setPickedId(id)
    setSelectionTick((n) => n + 1)
  }, [])

  const handleScopeChange = (nextScope) => {
    setScope(nextScope)
    setSelectionTick(0)
  }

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
          rangeKm={scope === 'tn' ? TAMIL_NADU_RANGE_KM : 0}
          scope={scope}
          selectionTick={selectionTick}
        />

        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between md:justify-start md:gap-8 md:px-12 md:py-6">
          <div className="px-3 pt-3 md:w-[672px] md:max-w-full md:p-0">
            <FilterBar
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              activeFilter={activeFilter}
              onFilterChange={setActiveFilter}
              scope={scope}
              onScopeChange={handleScopeChange}
            />
          </div>

          <div className="flex max-h-[58%] min-h-0 flex-col md:max-h-none md:flex-1 md:items-start">
            <DriverSheet
              chargers={visibleChargers}
              radiusKm={scope === 'tn' ? TAMIL_NADU_RANGE_KM : RADIUS_KM}
              scope={scope}
              selectedId={selectedId}
              onSelect={handleSelect}
              onReserve={handleReserve}
              loading={scope === 'local' && loading}
              error={scope === 'local' ? error : ''}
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
