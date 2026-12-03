'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Route, Zap } from 'lucide-react'
import { planTrip } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'
import DriverHeader from '@/components/driver/DriverHeader'
import DriverFooter from '@/components/driver/DriverFooter'
import EmptyState from '@/components/common/EmptyState'
import ErrorState from '@/components/common/ErrorState'
import { Skeleton, Spinner, cx, primaryButton } from '@/components/common/ui'
import { fontVars } from '@/components/common/fonts'
import RouteInputs from '@/components/driver/trip/RouteInputs'
import SocSliders from '@/components/driver/trip/SocSliders'
import RouteMap from '@/components/driver/trip/RouteMap'
import StopCard from '@/components/driver/trip/StopCard'
import useStopChargers, { stopKey } from '@/components/driver/trip/useStopChargers'
import { reverseGeocode, searchPlaces } from '@/components/driver/trip/geocode'
import {
  TAMIL_NADU_MOCK_CHARGERS,
  TAMIL_NADU_RANGE_KM,
  findMockChargersAlongRoute,
} from '@/data/tamilNaduChargers'
import {
  CITIES,
  RESERVE_SOC,
  VEHICLES,
  chargeMinutes,
  distanceKm,
  driveMinutes,
  findCity,
  formatDuration,
  planStops,
  stopCandidates,
} from '@/components/driver/trip/tripPlan'

const DEFAULTS = { origin: 'Chennai', destination: 'Hosur', startSoc: 35, targetSoc: 80, vehicleId: VEHICLES[0].id }
const DEFAULT_COORDS = {
  origin: findCity(DEFAULTS.origin),
  destination: findCity(DEFAULTS.destination),
}

/** Short place name for a stop. The API's stop names are placeholders. */
function placeName(waypoint) {
  const point = { lat: waypoint.latitude, lng: waypoint.longitude }
  const nearest = CITIES.map((city) => ({ city, km: distanceKm(point, city) })).sort((a, b) => a.km - b.km)[0]
  return nearest.km <= 35 ? `Near ${nearest.city.name}` : 'Highway stop'
}

export default function TripPlannerView() {
  const router = useRouter()
  const { user, logout } = useAuth()
  const [form, setForm] = useState(DEFAULTS)
  const [coords, setCoords] = useState(DEFAULT_COORDS)
  const [errors, setErrors] = useState({})
  const [trip, setTrip] = useState({ route: null, ends: null, loading: false, error: null })
  const [locating, setLocating] = useState(false)
  const request = useRef(0)

  const vehicle = VEHICLES.find((v) => v.id === form.vehicleId) || VEHICLES[0]
  const plan = trip.route ? planStops(trip.route, { ...form, vehicle }) : null
  const stops = plan?.stops || []
  const { results, retry, reset: resetChargers } = useStopChargers(stops)

  const set = (key) => (value) => setForm((current) => ({ ...current, [key]: value }))

  // A new place makes the shown route wrong, so drop it.
  const handlePlaceChange = (key) => (value) => {
    request.current += 1
    set(key)(value)
    setCoords((current) => ({ ...current, [key]: findCity(value) }))
    setErrors((current) => ({ ...current, [key]: '' }))
    setTrip({ route: null, ends: null, loading: false, error: null })
  }

  const handlePlaceSelect = (key) => (place) => {
    request.current += 1
    set(key)(place.label || place.name)
    setCoords((current) => ({ ...current, [key]: { name: place.name, lat: place.lat, lng: place.lng } }))
    setErrors((current) => ({ ...current, [key]: '' }))
    setTrip({ route: null, ends: null, loading: false, error: null })
  }

  const resolveEndpoint = async (key) => {
    if (coords[key]) return coords[key]
    const text = String(form[key] || '').trim()
    const preset = findCity(text)
    if (preset) return preset
    if (text.length < 2) return null
    try {
      const matches = await searchPlaces(text)
      if (matches[0]) {
        const picked = { name: matches[0].name, lat: matches[0].lat, lng: matches[0].lng }
        setCoords((current) => ({ ...current, [key]: picked }))
        return picked
      }
    } catch {
      // Fall through to inline validation error.
    }
    return null
  }

  const locate = () => {
    if (!navigator.geolocation) {
      setErrors((current) => ({ ...current, origin: 'This browser cannot share a location.' }))
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      async ({ coords: pos }) => {
        const fallback = { name: 'Current location', label: 'Current location', lat: pos.latitude, lng: pos.longitude }
        handlePlaceSelect('origin')(fallback)
        const resolved = await reverseGeocode(pos.latitude, pos.longitude)
        handlePlaceSelect('origin')(resolved)
        setLocating(false)
      },
      () => {
        setErrors((current) => ({ ...current, origin: 'Location was not shared. Type a city.' }))
        setLocating(false)
      },
      { timeout: 10000 }
    )
  }

  const calculate = async (event) => {
    event?.preventDefault()
    const [origin, destination] = await Promise.all([
      resolveEndpoint('origin'),
      resolveEndpoint('destination'),
    ])
    const found = {}
    if (!origin) found.origin = 'Select a location from the suggestions.'
    if (!destination) found.destination = 'Select a location from the suggestions.'
    if (origin && destination && distanceKm(origin, destination) < 5) {
      found.destination = 'Destination must differ from the start.'
    }
    setErrors(found)
    if (Object.keys(found).length) return

    const id = ++request.current
    resetChargers()
    setTrip({ route: null, ends: { origin, destination }, loading: true, error: null })
    try {
      const route = await planTrip({
        corridorId: 'custom',
        customOrigin: origin.name,
        customDestination: destination.name,
        originLatitude: origin.lat,
        originLongitude: origin.lng,
        destinationLatitude: destination.lat,
        destinationLongitude: destination.lng,
        vehicleModel: vehicle.label,
        batteryCapacityKwh: vehicle.capacity,
        consumptionWhPerKm: vehicle.consumption,
        startSocPercent: form.startSoc,
        minSafetySocPercent: RESERVE_SOC,
      })
      if (!route?.itinerary?.length || !(route.totalDistanceKm > 0)) throw new Error('No route was returned.')
      if (id === request.current) setTrip({ route, ends: { origin, destination }, loading: false, error: null })
    } catch (error) {
      if (id === request.current) setTrip({ route: null, ends: { origin, destination }, loading: false, error })
    }
  }

  const reset = () => {
    request.current += 1
    resetChargers()
    setForm(DEFAULTS)
    setCoords(DEFAULT_COORDS)
    setErrors({})
    setTrip({ route: null, ends: null, loading: false, error: null })
  }

  const path = trip.route
    ? trip.route.itinerary
        .filter((w) => w.latitude && w.longitude)
        .map((w) => ({ lat: w.latitude, lng: w.longitude }))
    : []

  const mapStops = stops.map((stop, index) => ({
    lat: stop.waypoint.latitude,
    lng: stop.waypoint.longitude,
    label: `⚡ Stop ${index + 1}: ${Math.round(stop.km)} km`,
  }))

  const mockChargers =
    path.length > 1
      ? findMockChargersAlongRoute(path, TAMIL_NADU_RANGE_KM)
      : TAMIL_NADU_MOCK_CHARGERS

  const totalMinutes = plan
    ? driveMinutes(plan.totalKm) +
      stops.reduce((sum, stop) => {
        const power = results[stopKey(stop)]?.charger?.powerOutputKw || stop.waypoint.powerOutputKw
        return sum + chargeMinutes(stop.arriveSoc, stop.departSoc, vehicle.capacity, power)
      }, 0)
    : 0

  // Why no stop is possible: the first charging point is out of safe range.
  const first = trip.route ? stopCandidates(trip.route)[0] : null
  const safeRangeKm = Math.max(0, ((form.startSoc - RESERVE_SOC) * vehicle.capacity * 10) / vehicle.consumption)
  const stranded =
    first && first.distanceKmFromStart > safeRangeKm
      ? ` The first charging point is ${Math.round(first.distanceKmFromStart)} km away, and your safe range is ${Math.round(safeRangeKm)} km.`
      : ''

  let routePanel
  if (trip.loading) {
    routePanel = <Skeleton rows={2} className="h-32" />
  } else if (trip.error) {
    routePanel = <ErrorState title="Could not plan this trip" error={trip.error} onRetry={calculate} />
  } else if (!plan) {
    routePanel = (
      <EmptyState
        icon={Route}
        title="No route yet"
        description="Set your battery levels, then calculate charging stops."
      />
    )
  } else {
    routePanel = (
      <section aria-live="polite" className="flex min-w-0 flex-col gap-4 rounded-[20px] bg-[#ECF5FE] p-4 sm:p-7">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[19px] font-bold">
            Recommended Route ({stops.length === 0 ? 'No Stop' : `${stops.length} ${stops.length === 1 ? 'Stop' : 'Stops'}`}{' '}
            Needed)
          </h2>
          <p className="text-[13px] text-[#4B5563]">
            Total Distance: <span className="cb-num">{Math.round(plan.totalKm)} km</span> • Trip Duration:{' '}
            <span className="cb-num">{formatDuration(totalMinutes)}</span>
          </p>
        </div>

        {!plan.reachable ? (
          <p role="alert" className="rounded-[12px] bg-[#E53935]/10 p-3 text-[13px] text-[#C62828]">
            You cannot finish this trip with at least {RESERVE_SOC}% to spare. Charge more before you leave.
            {stops.length === 0 && stranded}
          </p>
        ) : (
          <p className={cx('text-[13px]', plan.meetsTarget ? 'text-[#00692C]' : 'text-[#8A5A00]')}>
            Arrive with about <span className="cb-num">{plan.arrivalSoc}%</span>
            {plan.meetsTarget ? '.' : `, below your ${form.targetSoc}% target.`}
          </p>
        )}

        {stops.length > 0 && (
          <ol className="m-0 flex list-none flex-col gap-3 p-0">
            {stops.map((stop, index) => (
              <StopCard
                key={stopKey(stop)}
                number={index + 1}
                stop={stop}
                place={placeName(stop.waypoint)}
                result={results[stopKey(stop)]}
                capacity={vehicle.capacity}
                onRetry={() => retry(stopKey(stop))}
              />
            ))}
          </ol>
        )}

        <p className="text-[12px] text-[#6B7280]">
          Distances, times and the map line are estimates. Check the route in your navigation app.
        </p>
      </section>
    )
  }

  return (
    <div className={cx('driver-ui cb-ui flex min-h-screen w-full flex-col bg-[#F6FAFF] text-[#141D23]', fontVars)}>
      <DriverHeader user={user} onLogout={logout} active="/driver/trip-planner" />

      <main className="mx-auto flex w-full max-w-[1480px] flex-1 flex-col gap-6 px-4 py-6 md:px-12">
        <div className="grid grid-cols-[64px_1fr_64px] items-center">
          <button
            type="button"
            onClick={() => router.push('/driver')}
            aria-label="Back to map"
            className="flex size-12 items-center justify-center rounded-full bg-[#ECF5FE]"
          >
            <ArrowLeft size={20} aria-hidden="true" />
          </button>
          <h1 className="text-center text-[20px] font-bold">Trip Planner</h1>
          <button type="button" onClick={reset} className="min-h-10 justify-self-end text-[16px]">
            Reset
          </button>
        </div>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-10">
          <form
            onSubmit={calculate}
            noValidate
            className="flex min-w-0 flex-col gap-6 rounded-[20px] bg-[#ECF5FE] p-4 shadow-[0_8px_24px_rgba(15,15,17,0.06)] sm:p-7"
          >
            <RouteInputs
              origin={form.origin}
              destination={form.destination}
              onOriginChange={handlePlaceChange('origin')}
              onOriginSelect={handlePlaceSelect('origin')}
              onDestinationChange={handlePlaceChange('destination')}
              onDestinationSelect={handlePlaceSelect('destination')}
              onLocate={locate}
              locating={locating}
              errors={errors}
            />
            <SocSliders
              startSoc={form.startSoc}
              targetSoc={form.targetSoc}
              vehicleId={form.vehicleId}
              onStartSoc={set('startSoc')}
              onTargetSoc={set('targetSoc')}
              onVehicle={set('vehicleId')}
            />
            <button type="submit" disabled={trip.loading} className={cx(primaryButton, 'min-h-[64px] w-full rounded-full text-[17px]')}>
              {trip.loading ? <Spinner /> : <Zap size={18} aria-hidden="true" />}
              Calculate Optimal Charging Stops
            </button>
          </form>

          <div className="flex min-w-0 flex-col gap-6">
            <div className="relative rounded-[20px] bg-white p-1.5 shadow-[0_8px_24px_rgba(15,15,17,0.06)]">
              <RouteMap
                path={path}
                ends={trip.ends || {}}
                stops={mapStops}
                mockChargers={mockChargers}
                rangeKm={TAMIL_NADU_RANGE_KM}
              />
              <p role="status" className="absolute top-5 left-5 z-[500] flex items-center gap-2 rounded-full bg-white px-4 py-2 text-[13px] font-semibold shadow-[0_2px_8px_rgba(0,0,0,0.2)]">
                <span className="size-2.5 rounded-full bg-[#006E2A]" aria-hidden="true" />
                {plan
                  ? `Live Route · ${mockChargers.length} TN Stations (${TAMIL_NADU_RANGE_KM} km range)`
                  : `Tamil Nadu · ${TAMIL_NADU_MOCK_CHARGERS.length} Mock Stations (${TAMIL_NADU_RANGE_KM} km range)`}
              </p>
            </div>
            {routePanel}
          </div>
        </div>
      </main>

      <DriverFooter />
    </div>
  )
}
