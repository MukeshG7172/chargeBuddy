'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { ArrowLeft, ChevronDown, ChevronUp, ExternalLink, Navigation, Route, Zap } from 'lucide-react'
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
import { getDeviceLocation, reverseGeocode, searchPlaces } from '@/components/driver/trip/geocode'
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
  fetchOsrmRoute,
  findCity,
  formatDuration,
  mergeOsrmIntoRoute,
  planStops,
  resolveRoutePath,
  samplePathPoints,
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
  const searchParams = useSearchParams()
  const { user, logout } = useAuth()
  const [form, setForm] = useState(DEFAULTS)
  const [coords, setCoords] = useState(DEFAULT_COORDS)
  const [errors, setErrors] = useState({})
  const [trip, setTrip] = useState({ route: null, ends: null, loading: false, error: null })
  const [locating, setLocating] = useState(false)
  const [showSteps, setShowSteps] = useState(false)
  const [activeStep, setActiveStep] = useState(null)
  const [tracking, setTracking] = useState(false)
  const [navigating, setNavigating] = useState(false)
  const [liveVehicle, setLiveVehicle] = useState(null)
  const [focusPoint, setFocusPoint] = useState(null)
  const mapSectionRef = useRef(null)
  const watchIdRef = useRef(null)
  const prefilledRef = useRef(false)
  const request = useRef(0)

  useEffect(() => {
    if (prefilledRef.current || !searchParams) return
    const destLat = Number(searchParams.get('destLat'))
    const destLng = Number(searchParams.get('destLng'))
    const destName = searchParams.get('destName') || ''
    if (!Number.isFinite(destLat) || !Number.isFinite(destLng) || !destName) return
    prefilledRef.current = true

    const originLat = Number(searchParams.get('originLat'))
    const originLng = Number(searchParams.get('originLng'))
    const originName = searchParams.get('originName') || ''
    const hasOrigin = Number.isFinite(originLat) && Number.isFinite(originLng) && Boolean(originName)

    const nextOrigin = hasOrigin ? { name: originName, lat: originLat, lng: originLng } : DEFAULT_COORDS.origin
    const nextDest = { name: destName, lat: destLat, lng: destLng }
    setForm((curr) => ({ ...curr, origin: nextOrigin.name, destination: nextDest.name }))
    setCoords({ origin: nextOrigin, destination: nextDest })
    if (hasOrigin) {
      setLiveVehicle({ lat: originLat, lng: originLng, heading: null, speed: null, accuracy: null, timestamp: Date.now() })
    }
    runTripCalculation(nextOrigin, nextDest)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams])

  useEffect(() => {
    if (!tracking) {
      if (watchIdRef.current != null && typeof navigator !== 'undefined' && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current)
        watchIdRef.current = null
      }
      return
    }
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setErrors((current) => ({ ...current, origin: 'This browser cannot share live GPS.' }))
      setTracking(false)
      return
    }
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        setLiveVehicle({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          heading: Number.isFinite(pos.coords.heading) ? pos.coords.heading : null,
          speed: Number.isFinite(pos.coords.speed) ? pos.coords.speed : null,
          accuracy: pos.coords.accuracy ?? null,
          timestamp: pos.timestamp || Date.now(),
        })
      },
      () => {
        setTracking(false)
      },
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 10000 }
    )
    return () => {
      if (watchIdRef.current != null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current)
        watchIdRef.current = null
      }
    }
  }, [tracking])

  const toggleTracking = () => {
    if (tracking) {
      setTracking(false)
      setNavigating(false)
      setLiveVehicle(null)
      return
    }
    setTracking(true)
  }

  const startNavigation = async () => {
    if (navigating) {
      setNavigating(false)
      return
    }
    setNavigating(true)
    setTracking(true)
    mapSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    if (!liveVehicle) {
      try {
        const fix = await getDeviceLocation()
        setLiveVehicle(fix)
      } catch {
        // Navigation still works along the OSRM route if browser GPS is blocked.
      }
    }
  }

  const vehicle = VEHICLES.find((v) => v.id === form.vehicleId) || VEHICLES[0]
  const isNoRoute = trip.route?.routeSource === 'NO_ROUTE'
  const plan = trip.route && !isNoRoute ? planStops(trip.route, { ...form, vehicle }) : null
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

  const locate = async () => {
    setLocating(true)
    setErrors((current) => ({ ...current, origin: '' }))
    try {
      const fix = await getDeviceLocation()
      const immediate = { name: 'Current location', label: 'Current location', lat: fix.lat, lng: fix.lng }
      setForm((curr) => ({ ...curr, origin: immediate.label }))
      setCoords((curr) => ({ ...curr, origin: immediate }))
      setLiveVehicle(fix)
      setTracking(true)
      setFocusPoint({ lat: fix.lat, lng: fix.lng, ts: fix.timestamp })

      // Recalculate automatically if destination is already chosen so car + OSRM route update seamlessly.
      const destPoint = coords.destination || (await resolveEndpoint('destination'))
      if (destPoint && distanceKm(immediate, destPoint) >= 0.5) {
        runTripCalculation(immediate, destPoint)
      } else {
        setTrip({ route: null, ends: null, loading: false, error: null })
      }

      reverseGeocode(fix.lat, fix.lng)
        .then((resolved) => {
          const updated = { name: resolved.name, lat: fix.lat, lng: fix.lng }
          setForm((curr) => ({ ...curr, origin: resolved.label || resolved.name }))
          setCoords((curr) => ({ ...curr, origin: updated }))
          setTrip((curr) =>
            curr.ends
              ? { ...curr, ends: { ...curr.ends, origin: updated } }
              : curr
          )
        })
        .catch(() => {})
    } catch (err) {
      setErrors((current) => ({
        ...current,
        origin: err?.message || 'Location was not shared. Type a city.',
      }))
    } finally {
      setLocating(false)
    }
  }

  const runTripCalculation = async (origin, destination) => {
    const found = {}
    if (!origin) found.origin = 'Select a location from the suggestions.'
    if (!destination) found.destination = 'Select a location from the suggestions.'
    if (
      origin &&
      (!Number.isFinite(origin.lat) || !Number.isFinite(origin.lng) || Math.abs(origin.lat) > 90 || Math.abs(origin.lng) > 180)
    ) {
      found.origin = 'Starting coordinates are invalid.'
    }
    if (
      destination &&
      (!Number.isFinite(destination.lat) || !Number.isFinite(destination.lng) || Math.abs(destination.lat) > 90 || Math.abs(destination.lng) > 180)
    ) {
      found.destination = 'Destination coordinates are invalid.'
    }
    if (!found.origin && !found.destination && origin && destination && distanceKm(origin, destination) < 0.5) {
      found.destination = 'Destination must differ from the start.'
    }
    setErrors(found)
    if (Object.keys(found).length) return

    const id = ++request.current
    resetChargers()
    setShowSteps(false)
    setActiveStep(null)
    setTrip({ route: null, ends: { origin, destination }, loading: true, error: null })
    try {
      let route = await planTrip({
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
      if (route?.routeSource === 'NO_ROUTE') {
        if (id === request.current) {
          setTrip({
            route: { ...route, itinerary: [], routeGeometry: [], navigationSteps: [], totalDistanceKm: 0 },
            ends: { origin, destination },
            loading: false,
            error: null,
          })
        }
        return
      }
      if (!route?.itinerary?.length || !(route.totalDistanceKm > 0)) throw new Error('No route was returned.')
      if (route.routeSource !== 'OSRM' || !Array.isArray(route.routeGeometry) || route.routeGeometry.length < 2) {
        const directOsrm = await fetchOsrmRoute(origin, destination)
        if (directOsrm?.routeSource === 'NO_ROUTE') {
          if (id === request.current) {
            setTrip({
              route: {
                ...route,
                routeSource: 'NO_ROUTE',
                routeNotice: directOsrm.routeNotice,
                itinerary: [],
                routeGeometry: [],
                navigationSteps: [],
                totalDistanceKm: 0,
              },
              ends: { origin, destination },
              loading: false,
              error: null,
            })
          }
          return
        }
        if (directOsrm?.routeSource === 'OSRM') {
          route = mergeOsrmIntoRoute(route, directOsrm)
        }
      }
      if (id === request.current) setTrip({ route, ends: { origin, destination }, loading: false, error: null })
    } catch (error) {
      if (id === request.current) setTrip({ route: null, ends: { origin, destination }, loading: false, error })
    }
  }

  const calculate = async (event) => {
    event?.preventDefault()
    const [origin, destination] = await Promise.all([
      resolveEndpoint('origin'),
      resolveEndpoint('destination'),
    ])
    await runTripCalculation(origin, destination)
  }

  const handleSwap = async () => {
    const nextOriginText = form.destination
    const nextDestText = form.origin
    const nextOriginCoords = coords.destination
    const nextDestCoords = coords.origin
    setForm((curr) => ({ ...curr, origin: nextOriginText, destination: nextDestText }))
    setCoords({ origin: nextOriginCoords, destination: nextDestCoords })
    setErrors({})
    if (nextOriginCoords && nextDestCoords) {
      await runTripCalculation(nextOriginCoords, nextDestCoords)
    }
  }

  const handleMapPick = async (key, point) => {
    const fallbackName = point.name || `${point.lat.toFixed(3)}, ${point.lng.toFixed(3)}`
    const immediate = { name: fallbackName, lat: point.lat, lng: point.lng }
    const nextCoords = { ...coords, [key]: immediate }
    setForm((curr) => ({ ...curr, [key]: fallbackName }))
    setCoords(nextCoords)
    setErrors((curr) => ({ ...curr, [key]: '' }))

    if (!point.name) {
      reverseGeocode(point.lat, point.lng)
        .then((resolved) => {
          setForm((curr) => ({ ...curr, [key]: resolved.label || resolved.name }))
          setCoords((curr) => ({ ...curr, [key]: { ...resolved, lat: point.lat, lng: point.lng } }))
        })
        .catch(() => {})
    }

    const otherKey = key === 'origin' ? 'destination' : 'origin'
    const otherPoint = nextCoords[otherKey] || (await resolveEndpoint(otherKey))
    if (otherPoint) {
      await runTripCalculation(
        key === 'origin' ? immediate : otherPoint,
        key === 'destination' ? immediate : otherPoint
      )
    }
  }

  const reset = () => {
    request.current += 1
    resetChargers()
    setForm(DEFAULTS)
    setCoords(DEFAULT_COORDS)
    setErrors({})
    setShowSteps(false)
    setActiveStep(null)
    setTracking(false)
    setNavigating(false)
    setLiveVehicle(null)
    setFocusPoint(null)
    setTrip({ route: null, ends: null, loading: false, error: null })
  }

  const anyStopLoading = stops.some((stop) => !results[stopKey(stop)] || results[stopKey(stop)].loading)
  const allStopsChecked = stops.length > 0 && !anyStopLoading
  const verifiedStops = stops.filter((stop) => Boolean(results[stopKey(stop)]?.charger))
  const noCheckpointStops = stops.filter((stop) => {
    const res = results[stopKey(stop)]
    return res && !res.loading && !res.error && !res.charger
  })
  const hasNoCheckpointRecommendation =
    stops.length > 0 && allStopsChecked && verifiedStops.length === 0 && noCheckpointStops.length === stops.length

  const directArrivalSoc = plan
    ? form.startSoc - plan.totalKm * (vehicle.consumption / (vehicle.capacity * 10))
    : null
  const canReachWithoutCharge = directArrivalSoc != null && directArrivalSoc >= RESERVE_SOC
  const impossibleWithoutCharge =
    Boolean(plan) &&
    (!plan.reachable || (!canReachWithoutCharge && allStopsChecked && verifiedStops.length === 0))
  const noRouteAvailable = isNoRoute || impossibleWithoutCharge

  const path = noRouteAvailable ? [] : resolveRoutePath(trip.route)
  const mapEnds = trip.ends || {
    origin: coords.origin || null,
    destination: coords.destination || null,
  }

  const mapStops = noRouteAvailable
    ? []
    : verifiedStops.map((stop, index) => {
        const charger = results[stopKey(stop)]?.charger
        return {
          lat: charger?.latitude ?? stop.waypoint.latitude,
          lng: charger?.longitude ?? stop.waypoint.longitude,
          label: `⚡ Stop ${index + 1}: ${charger?.title || Math.round(stop.km) + ' km'}`,
          detail: `${charger?.city || placeName(stop.waypoint)} · ${stop.arriveSoc}% → ${stop.departSoc}%`,
        }
      })

  const mockChargers =
    path.length > 1
      ? findMockChargersAlongRoute(samplePathPoints(path, 80), TAMIL_NADU_RANGE_KM)
      : TAMIL_NADU_MOCK_CHARGERS

  const baseDriveMinutes =
    trip.route?.estimatedDriveTimeMinutes > 0
      ? trip.route.estimatedDriveTimeMinutes
      : plan
        ? driveMinutes(plan.totalKm)
        : 0

  const chargeTotalMinutes = verifiedStops.reduce((sum, stop) => {
    const power = results[stopKey(stop)]?.charger?.powerOutputKw || stop.waypoint.powerOutputKw
    return sum + chargeMinutes(stop.arriveSoc, stop.departSoc, vehicle.capacity, power)
  }, 0)

  const totalMinutes = plan ? baseDriveMinutes + chargeTotalMinutes : 0
  const navSteps = Array.isArray(trip.route?.navigationSteps) ? trip.route.navigationSteps : []
  const isOsrmRoute = trip.route?.routeSource === 'OSRM'

  const googleMapsUrl = (() => {
    const startPt = liveVehicle?.lat != null ? liveVehicle : mapEnds.origin
    const destPt = mapEnds.destination
    if (!startPt?.lat || !destPt?.lat) return ''
    const params = new URLSearchParams({
      api: '1',
      origin: `${startPt.lat},${startPt.lng}`,
      destination: `${destPt.lat},${destPt.lng}`,
      travelmode: 'driving',
    })
    if (verifiedStops.length > 0) {
      params.set(
        'waypoints',
        verifiedStops
          .slice(0, 8)
          .map((s) => {
            const ch = results[stopKey(s)]?.charger
            return `${ch?.latitude ?? s.waypoint.latitude},${ch?.longitude ?? s.waypoint.longitude}`
          })
          .join('|')
      )
    }
    return `https://www.google.com/maps/dir/?${params.toString()}`
  })()

  const activeNavStep = (() => {
    if (!navSteps.length) return null
    if (activeStep) return activeStep
    if (liveVehicle?.lat != null && liveVehicle?.lng != null) {
      let best = navSteps[0]
      let bestKm = Infinity
      for (const s of navSteps) {
        if (s.latitude == null || s.longitude == null) continue
        const d = distanceKm(liveVehicle, { lat: s.latitude, lng: s.longitude })
        if (d < bestKm) {
          bestKm = d
          best = s
        }
      }
      return best
    }
    return navSteps[0]
  })()

  const navBanner =
    plan && !noRouteAvailable
      ? {
        instruction:
          activeNavStep?.instruction ||
          `Head toward ${mapEnds.destination?.name || 'destination'}`,
        distanceText: `${Number(plan.totalKm).toFixed(1)} km`,
        etaText: `${formatDuration(baseDriveMinutes)} drive`,
        stopText:
          verifiedStops.length > 0
            ? `Next stop: ${Math.round(verifiedStops[0].km)} km`
            : hasNoCheckpointRecommendation
              ? 'No stop recommendation'
              : 'Direct route',
      }
    : null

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
  } else if (noRouteAvailable) {
    routePanel = (
      <EmptyState
        icon={Route}
        title="No route found"
        description={
          isNoRoute
            ? trip.route?.routeNotice ||
              'No drivable road route was found between the selected points, so no stop recommendation can be made.'
            : `Impossible to route from ${mapEnds.origin?.name || 'source'} to ${mapEnds.destination?.name || 'destination'} without charging${stranded || ' — no charging checkpoints are available within safe range'}. No stop recommendation.`
        }
      />
    )
  } else if (!plan) {
    routePanel = (
      <EmptyState
        icon={Route}
        title="No route yet"
        description="Set your battery levels, then calculate charging stops."
      />
    )
  } else {
    const recommendedStopsLabel = hasNoCheckpointRecommendation
      ? 'No Stop Recommendation'
      : verifiedStops.length > 0
        ? `${verifiedStops.length} ${verifiedStops.length === 1 ? 'Stop' : 'Stops'} Needed`
        : stops.length === 0
          ? 'No Stop Needed'
          : 'Checking Checkpoints…'

    routePanel = (
      <section aria-live="polite" className="flex min-w-0 flex-col gap-4 rounded-[20px] bg-[#ECF5FE] p-4 sm:p-7">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[19px] font-bold">
            Recommended Route ({recommendedStopsLabel})
          </h2>
          <p className="text-[13px] text-[#4B5563]">
            Total Distance: <span className="cb-num">{Number(plan.totalKm).toFixed(1)} km</span> • Drive:{' '}
            <span className="cb-num">{formatDuration(baseDriveMinutes)}</span> • Total:{' '}
            <span className="cb-num">{formatDuration(totalMinutes)}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={startNavigation}
            className={cx(
              'inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full px-5 text-[14px] font-semibold transition-colors sm:flex-none',
              navigating
                ? 'bg-[#C62828] text-white hover:bg-[#B71C1C]'
                : 'bg-[#006E2A] text-white hover:bg-[#005922]'
            )}
          >
            <Navigation size={16} aria-hidden="true" />
            {navigating ? 'Stop Navigation' : 'Navigate'}
          </button>
          {googleMapsUrl && (
            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-solid border-[#D1D5DB] bg-white px-4 text-[14px] font-semibold text-[#141D23] no-underline hover:bg-[#F3F4F6]"
            >
              Google Maps
              <ExternalLink size={14} aria-hidden="true" />
            </a>
          )}
        </div>

        {trip.route?.routeSource === 'FALLBACK' && trip.route?.routeNotice && (
          <p role="status" className="rounded-[12px] bg-[#FEF3C7] px-3 py-2 text-[12px] text-[#92400E]">
            {trip.route.routeNotice}
          </p>
        )}

        {!plan.reachable ? (
          <p role="alert" className="rounded-[12px] bg-[#E53935]/10 p-3 text-[13px] text-[#C62828]">
            You cannot finish this trip with at least {RESERVE_SOC}% to spare. Charge more before you leave.
            {stops.length === 0 && (
              <>
                {stranded} No stop recommendation available.
              </>
            )}
          </p>
        ) : (
          <p className={cx('text-[13px]', plan.meetsTarget ? 'text-[#00692C]' : 'text-[#8A5A00]')}>
            Arrive with about <span className="cb-num">{plan.arrivalSoc}%</span>
            {plan.meetsTarget ? '.' : `, below your ${form.targetSoc}% target.`}
          </p>
        )}

        {hasNoCheckpointRecommendation && (
          <p role="status" className="rounded-[12px] bg-[#FEF3C7] p-3 text-[13px] font-medium text-[#92400E]">
            No stop recommendation — no real charging checkpoints were found near the planned route points.
          </p>
        )}

        {stops.length > 0 && !hasNoCheckpointRecommendation && (
          <ol className="m-0 flex list-none flex-col gap-3 p-0">
            {stops
              .filter((stop) => {
                const res = results[stopKey(stop)]
                return !res || res.loading || res.error || res.charger
              })
              .map((stop, index) => (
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

        {navSteps.length > 0 && (
          <div className="rounded-[14px] bg-white p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            <button
              type="button"
              onClick={() => setShowSteps((v) => !v)}
              aria-expanded={showSteps}
              className="flex w-full items-center justify-between gap-3 text-left text-[14px] font-semibold text-[#141D23]"
            >
              <span className="flex items-center gap-2">
                <Navigation size={16} className="text-[#006E2A]" aria-hidden="true" />
                Turn-by-Turn Directions ({navSteps.length} steps)
              </span>
              {showSteps ? <ChevronUp size={16} aria-hidden="true" /> : <ChevronDown size={16} aria-hidden="true" />}
            </button>
            {showSteps && (
              <ol className="mt-3 flex max-h-64 list-decimal flex-col gap-1.5 overflow-y-auto border-0 border-t border-solid border-[#E5E7EB] pt-3 pl-5 text-[13px]">
                {navSteps.map((step, i) => {
                  const selected = activeStep === step
                  return (
                    <li key={`${step.maneuverType}-${i}`} className="text-[#141D23]">
                      <button
                        type="button"
                        onClick={() => setActiveStep(selected ? null : step)}
                        className={`flex w-full items-baseline justify-between gap-3 rounded-[8px] px-2 py-1.5 text-left transition-colors ${
                          selected ? 'bg-[#ECF5FE] font-semibold text-[#006E2A]' : 'hover:bg-[#F6FAFF]'
                        }`}
                      >
                        <span className="font-medium">{step.instruction}</span>
                        <span className="cb-num shrink-0 text-[12px] text-[#6B7280]">
                          {step.distanceKm >= 1
                            ? `${Number(step.distanceKm).toFixed(1)} km`
                            : `${Math.round((step.distanceKm || 0) * 1000)} m`}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ol>
            )}
          </div>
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
              onSwap={handleSwap}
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

          <div ref={mapSectionRef} className="flex min-w-0 flex-col gap-6">
            <div className="relative rounded-[20px] bg-white p-1.5 shadow-[0_8px_24px_rgba(15,15,17,0.06)]">
              <RouteMap
                path={path}
                ends={mapEnds}
                stops={mapStops}
                mockChargers={mockChargers}
                rangeKm={TAMIL_NADU_RANGE_KM}
                routeSource={trip.route?.routeSource}
                routeSummary={
                  plan
                    ? `${Number(plan.totalKm).toFixed(1)} km • ${formatDuration(baseDriveMinutes)} drive`
                    : ''
                }
                activeStep={activeStep}
                liveVehicle={liveVehicle}
                tracking={tracking}
                navigating={navigating}
                navBanner={navBanner}
                googleMapsUrl={googleMapsUrl}
                focusPoint={focusPoint}
                onToggleTracking={toggleTracking}
                onExitNavigation={() => setNavigating(false)}
                onPickLocation={handleMapPick}
                onLocate={locate}
                onReserveCharger={(chargerId) =>
                  router.push(`/driver/book?chargerId=${encodeURIComponent(chargerId)}`)
                }
              />
              {!navigating && (
                <p role="status" className="pointer-events-none absolute top-3 left-3 z-[500] flex items-center gap-2 rounded-full bg-white/95 px-3.5 py-1.5 text-[12px] font-semibold shadow-[0_2px_8px_rgba(0,0,0,0.2)] backdrop-blur-sm">
                  <span className="size-2.5 rounded-full bg-[#006E2A]" aria-hidden="true" />
                  {plan
                    ? isOsrmRoute
                      ? `OSRM Road Route · ${mockChargers.length} TN Stations (${TAMIL_NADU_RANGE_KM} km range)`
                      : `Estimated Corridor · ${mockChargers.length} TN Stations (${TAMIL_NADU_RANGE_KM} km range)`
                    : `Tamil Nadu · ${TAMIL_NADU_MOCK_CHARGERS.length} Mock Stations (${TAMIL_NADU_RANGE_KM} km range)`}
                </p>
              )}
            </div>
            {routePanel}
          </div>
        </div>
      </main>

      <DriverFooter />
    </div>
  )
}
