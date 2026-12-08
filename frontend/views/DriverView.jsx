'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import { apiGet } from '@/lib/api'
import { getDeviceLocation } from '@/components/driver/trip/geocode'
import { TAMIL_NADU_MOCK_CHARGERS, TAMIL_NADU_RANGE_KM, haversineKm } from '@/data/tamilNaduChargers'
import DriverSheet from '@/components/driver/DriverSheet'
import FilterBar from '@/components/driver/FilterBar'
import DriverHeader from '@/components/driver/DriverHeader'
import DriverFooter from '@/components/driver/DriverFooter'
import VerificationModal from '@/components/auth/VerificationModal'
import '@/app/driver-tailwind.css'

const DriverMapCanvas = dynamic(() => import('@/components/map/DriverMapCanvas'), { ssr: false })

// Default search origin (Anna Nagar, Chennai).
const DEFAULT_ORIGIN = { lat: 13.085, lng: 80.2101 }
const RADIUS_KM = 25

/** ChargerResponseDTO → view model. Unknown values stay null. */
function toCharger(dto, refOrigin = DEFAULT_ORIGIN) {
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
      dto.latitude != null && dto.longitude != null
        ? haversineKm(refOrigin.lat, refOrigin.lng, dto.latitude, dto.longitude)
        : (dto.distanceKm ?? null),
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

  const [origin, setOrigin] = useState(DEFAULT_ORIGIN)
  const [userLocation, setUserLocation] = useState(null)
  const [locating, setLocating] = useState(false)
  const [locateNotice, setLocateNotice] = useState('')
  const [chargers, setChargers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [searchQuery, setSearchQuery] = useState('')
  const [activeFilter, setActiveFilter] = useState('all')
  const [scope, setScope] = useState('tn')
  const [pickedId, setPickedId] = useState(null)
  const [selectionTick, setSelectionTick] = useState(0)
  const [locateTick, setLocateTick] = useState(0)
  const [showVerifyModal, setShowVerifyModal] = useState(false)

  useEffect(() => {
    let cancelled = false
    getDeviceLocation()
      .then((fix) => {
        if (cancelled) return
        setUserLocation({ lat: fix.lat, lng: fix.lng })
        setOrigin({ lat: fix.lat, lng: fix.lng })
      })
      .catch(() => {
        // Keep default origin silently if location permission is not granted on load.
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError('')
      try {
        const res = await apiGet(
          `/chargers/nearby?lat=${origin.lat}&lng=${origin.lng}&radiusKm=${RADIUS_KM}`
        )
        if (!Array.isArray(res?.data)) throw new Error('Unexpected response from the charger service.')
        if (!cancelled) setChargers(res.data.map((d) => toCharger(d, origin)))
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
  }, [attempt, origin])

  const combinedChargers = useMemo(() => {
    if (scope !== 'tn') return chargers
    const seen = new Set(chargers.map((c) => c.id))
    const mocks = TAMIL_NADU_MOCK_CHARGERS.filter((m) => !seen.has(m.id)).map((m) => toCharger(m, origin))
    return [...chargers, ...mocks]
  }, [chargers, scope, origin])

  const visibleChargers = useMemo(() => {
    const query = searchQuery.toLowerCase().trim()
    return combinedChargers
      .filter(
        (c) =>
          matchesFilter(c, activeFilter) &&
          (scope !== 'local' || c.distance == null || Number(c.distance) <= RADIUS_KM) &&
          (!query || `${c.title} ${c.address} ${c.hostName || ''}`.toLowerCase().includes(query))
      )
      .sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity))
  }, [combinedChargers, searchQuery, activeFilter, scope])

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

  const handleLocate = async () => {
    setLocating(true)
    setLocateNotice('')
    try {
      const fix = await getDeviceLocation()
      setOrigin({ lat: fix.lat, lng: fix.lng })
      setUserLocation({ lat: fix.lat, lng: fix.lng })
      setPickedId(null)
      setSelectionTick(0)
      setLocateTick((n) => n + 1)
    } catch (err) {
      setLocateNotice(err?.message || 'Could not access your current location.')
    } finally {
      setLocating(false)
    }
  }

  const handleNavigate = (charger) => {
    if (!charger || charger.lat == null || charger.lng == null) return
    const q = new URLSearchParams({
      destLat: String(charger.lat),
      destLng: String(charger.lng),
      destName: charger.title || 'Selected Charger',
    })
    if (userLocation) {
      q.set('originLat', String(userLocation.lat))
      q.set('originLng', String(userLocation.lng))
      q.set('originName', 'Current location')
    }
    router.push(`/driver/trip-planner?${q.toString()}`)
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
          origin={origin}
          userLocation={userLocation}
          chargers={visibleChargers}
          selectedId={selectedId}
          onSelect={handleSelect}
          rangeKm={scope === 'tn' ? TAMIL_NADU_RANGE_KM : 0}
          scope={scope}
          selectionTick={selectionTick}
          locateTick={locateTick}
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
              onLocate={handleLocate}
              locating={locating}
              hasUserLocation={Boolean(userLocation)}
            />
            {locateNotice && (
              <p role="status" className="pointer-events-auto mt-2 rounded-[10px] bg-white/95 px-3 py-2 text-[12px] font-medium text-[#92400E] shadow">
                {locateNotice}
              </p>
            )}
          </div>

          <div className="flex max-h-[58%] min-h-0 flex-col md:max-h-none md:flex-1 md:items-start">
            <DriverSheet
              chargers={visibleChargers}
              radiusKm={scope === 'tn' ? TAMIL_NADU_RANGE_KM : RADIUS_KM}
              scope={scope}
              selectedId={selectedId}
              onSelect={handleSelect}
              onReserve={handleReserve}
              onNavigate={handleNavigate}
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
