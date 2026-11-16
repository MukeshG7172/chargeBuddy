'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import {
  Navigation,
  Battery,
  BatteryCharging,
  Zap,
  MapPin,
  Clock,
  ArrowRight,
  ArrowLeft,
  ArrowUpDown,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Car,
  Compass,
  TrendingUp,
  CreditCard,
  Sliders,
  Sparkles,
  Info,
  ChevronRight,
  ExternalLink,
  RotateCcw,
  Map as MapIcon,
} from 'lucide-react'
import { apiGet, apiPost } from '@/lib/api'
import TripRoutePlannerMap from '@/components/map/TripRoutePlannerMap'

// Pre-configured vehicle battery and consumption models
const VEHICLE_PRESETS = [
  { model: 'Tata Nexon EV (40.5 kWh)', capacity: 40.5, consumption: 140, maxKw: 30 },
  { model: 'MG ZS EV (50.3 kWh)', capacity: 50.3, consumption: 150, maxKw: 50 },
  { model: 'BYD Atto 3 (60.5 kWh)', capacity: 60.5, consumption: 155, maxKw: 80 },
  { model: 'Mahindra XUV400 (39.4 kWh)', capacity: 39.4, consumption: 145, maxKw: 50 },
  { model: 'Custom Vehicle', capacity: 45.0, consumption: 145, maxKw: 50 },
]

// Popular South Indian EV hubs with geographical coordinates
const POPULAR_CITIES = [
  { name: 'Chennai', lat: 13.0827, lng: 80.2707 },
  { name: 'Bengaluru', lat: 12.9716, lng: 77.5946 },
  { name: 'Madurai', lat: 9.9252, lng: 78.1198 },
  { name: 'Coimbatore', lat: 11.0168, lng: 76.9558 },
  { name: 'Trichy', lat: 10.7905, lng: 78.7047 },
  { name: 'Salem', lat: 11.6643, lng: 78.1460 },
  { name: 'Pondicherry', lat: 11.9416, lng: 79.8083 },
  { name: 'Vellore', lat: 12.9165, lng: 79.1325 },
  { name: 'Hosur', lat: 12.7409, lng: 77.8253 },
  { name: 'Krishnagiri', lat: 12.5186, lng: 78.2137 },
  { name: 'Villupuram', lat: 11.9401, lng: 79.4861 },
  { name: 'Tindivanam', lat: 12.2330, lng: 79.6508 },
  { name: 'Erode', lat: 11.3410, lng: 77.7172 },
  { name: 'Kochi', lat: 9.9312, lng: 76.2673 },
  { name: 'Hyderabad', lat: 17.3850, lng: 78.4867 },
  { name: 'Kanyakumari', lat: 8.0883, lng: 77.5385 },
]

// Estimate road distance directly from coordinates using Haversine * 1.25 circuity multiplier
function calculateCoordinateDistanceKm(c1, c2) {
  if (!c1 || !c2 || !c1.lat || !c2.lat) return 348
  const R = 6371
  const dLat = ((c2.lat - c1.lat) * Math.PI) / 180
  const dLon = ((c2.lng - c1.lng) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((c1.lat * Math.PI) / 180) *
      Math.cos((c2.lat * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return Math.max(25, Math.round(R * c * 1.25)) // 1.25x road circuity factor
}

// Fallback corridors if backend is warming up
const DEFAULT_CORRIDORS = [
  {
    id: 'chennai-bengaluru',
    title: 'Chennai to Bengaluru (NH 48)',
    origin: 'Chennai',
    destination: 'Bengaluru',
    highwayCode: 'NH 48',
    totalDistanceKm: 348.0,
    totalDurationMinutes: 360,
    recommendedStopsCount: 2,
    elevationGainMeters: 920,
    waypoints: [
      {
        id: 'wp-cb-0',
        name: 'Chennai Starting Hub (Koyambedu / Poonamallee)',
        distanceKmFromStart: 0.0,
        distanceFromPrevKm: 0.0,
        latitude: 13.0694,
        longitude: 80.1948,
        amenities: 'Start Hub & Departure Point',
      },
      {
        id: 'wp-cb-1',
        name: 'Sriperumbudur Industrial Plaza',
        distanceKmFromStart: 45.0,
        distanceFromPrevKm: 45.0,
        latitude: 12.9675,
        longitude: 79.9436,
        powerOutputKw: 22.0,
        connectorType: 'TYPE_2',
        pricePerKwh: 14.5,
        chargerId: 'chg-1',
        amenities: 'Cafes, Restrooms, EV Fast Stalls',
      },
      {
        id: 'wp-cb-2',
        name: 'Ranipet Highway Plaza Hub',
        distanceKmFromStart: 110.0,
        distanceFromPrevKm: 65.0,
        latitude: 12.9246,
        longitude: 79.3339,
        powerOutputKw: 50.0,
        connectorType: 'CCS_2',
        pricePerKwh: 18.5,
        chargerId: 'chg-2',
        amenities: 'Highway Food Court, Washrooms & Fuel',
      },
      {
        id: 'wp-cb-3',
        name: 'Vellore Golden Temple Gateway',
        distanceKmFromStart: 140.0,
        distanceFromPrevKm: 30.0,
        latitude: 12.9165,
        longitude: 79.1325,
        powerOutputKw: 22.0,
        connectorType: 'TYPE_2',
        pricePerKwh: 15.0,
        chargerId: 'chg-3',
        amenities: 'Temple Visitor Hub & Coffee Stalls',
      },
      {
        id: 'wp-cb-4',
        name: 'Vaniyambadi Express Supercharger',
        distanceKmFromStart: 195.0,
        distanceFromPrevKm: 55.0,
        latitude: 12.6825,
        longitude: 78.6210,
        powerOutputKw: 60.0,
        connectorType: 'CCS_2',
        pricePerKwh: 19.0,
        chargerId: 'chg-4',
        amenities: 'Ambur Biryani Dining & Clean Lounges',
      },
      {
        id: 'wp-cb-5',
        name: 'Krishnagiri Highway Oasis',
        distanceKmFromStart: 260.0,
        distanceFromPrevKm: 65.0,
        latitude: 12.5186,
        longitude: 78.2137,
        powerOutputKw: 60.0,
        connectorType: 'CCS_2',
        pricePerKwh: 19.5,
        chargerId: 'chg-5',
        amenities: '24/7 Restaurant, Clean Washrooms',
      },
      {
        id: 'wp-cb-6',
        name: 'Hosur Border Express Hub',
        distanceKmFromStart: 315.0,
        distanceFromPrevKm: 55.0,
        latitude: 12.7409,
        longitude: 77.8253,
        powerOutputKw: 50.0,
        connectorType: 'CCS_2',
        pricePerKwh: 18.0,
        chargerId: 'chg-6',
        amenities: 'Commercial Complex & Metro Access',
      },
      {
        id: 'wp-cb-7',
        name: 'Bengaluru Silk Board / Electronic City',
        distanceKmFromStart: 348.0,
        distanceFromPrevKm: 33.0,
        latitude: 12.9172,
        longitude: 77.6228,
        amenities: 'Final Destination Hub',
      },
    ],
  },
  {
    id: 'chennai-pondicherry',
    title: 'Chennai to Pondicherry (Scenic ECR / NH 32)',
    origin: 'Chennai',
    destination: 'Pondicherry',
    highwayCode: 'ECR / NH 32',
    totalDistanceKm: 155.0,
    totalDurationMinutes: 180,
    recommendedStopsCount: 1,
    elevationGainMeters: 15,
    waypoints: [
      {
        id: 'wp-cp-0',
        name: 'Chennai ECR Akkarai Tollgate',
        distanceKmFromStart: 0.0,
        distanceFromPrevKm: 0.0,
        latitude: 12.8732,
        longitude: 80.2452,
        amenities: 'ECR Gateway & Fuel Station',
      },
      {
        id: 'wp-cp-1',
        name: 'Mahabalipuram Heritage Plaza',
        distanceKmFromStart: 55.0,
        distanceFromPrevKm: 55.0,
        powerOutputKw: 30.0,
        connectorType: 'CCS_2',
        pricePerKwh: 16.5,
        chargerId: 'chg-1',
        amenities: 'Seaside Cafes, Heritage Monuments',
      },
      {
        id: 'wp-cp-2',
        name: 'Marakkanam Salt Pans Rest Hub',
        distanceKmFromStart: 105.0,
        distanceFromPrevKm: 50.0,
        powerOutputKw: 22.0,
        connectorType: 'TYPE_2',
        pricePerKwh: 14.5,
        chargerId: 'chg-2',
        amenities: 'Scenic Diner & Coconut Groves',
      },
      {
        id: 'wp-cp-3',
        name: 'Pondicherry White Town Promenade',
        distanceKmFromStart: 155.0,
        distanceFromPrevKm: 50.0,
        latitude: 11.9338,
        longitude: 79.8354,
        amenities: 'Beachfront Promenade & Boutique Stalls',
      },
    ],
  },
  {
    id: 'chennai-coimbatore',
    title: 'Chennai to Coimbatore (NH 544 via Salem)',
    origin: 'Chennai',
    destination: 'Coimbatore',
    highwayCode: 'NH 544',
    totalDistanceKm: 505.0,
    totalDurationMinutes: 510,
    recommendedStopsCount: 3,
    elevationGainMeters: 411,
    waypoints: [
      {
        id: 'wp-cc-0',
        name: 'Chennai Porur Bypass Gateway',
        distanceKmFromStart: 0.0,
        distanceFromPrevKm: 0.0,
        latitude: 13.0382,
        longitude: 80.1565,
        amenities: 'Highway Interchange & Fuel',
      },
      {
        id: 'wp-cc-1',
        name: 'Tindivanam Highway Express Hub',
        distanceKmFromStart: 125.0,
        distanceFromPrevKm: 125.0,
        latitude: 12.2330,
        longitude: 79.6508,
        powerOutputKw: 50.0,
        connectorType: 'CCS_2',
        pricePerKwh: 18.0,
        chargerId: 'chg-1',
        amenities: 'Highway Motel & Food Court',
      },
      {
        id: 'wp-cc-2',
        name: 'Villupuram Bypass Supercharger',
        distanceKmFromStart: 165.0,
        distanceFromPrevKm: 40.0,
        latitude: 11.9401,
        longitude: 79.4861,
        powerOutputKw: 60.0,
        connectorType: 'CCS_2',
        pricePerKwh: 18.5,
        chargerId: 'chg-2',
        amenities: '24/7 Dining, Tea Stalls & Fuel',
      },
      {
        id: 'wp-cc-3',
        name: 'Ulundurpet Toll Plaza',
        distanceKmFromStart: 205.0,
        distanceFromPrevKm: 40.0,
        latitude: 11.6917,
        longitude: 79.2905,
        powerOutputKw: 50.0,
        connectorType: 'CCS_2',
        pricePerKwh: 18.0,
        chargerId: 'chg-3',
        amenities: 'Veg Restaurant & Restrooms',
      },
      {
        id: 'wp-cc-4',
        name: 'Salem Bypass Ultra Fast Station',
        distanceKmFromStart: 345.0,
        distanceFromPrevKm: 140.0,
        latitude: 11.6643,
        longitude: 78.1460,
        powerOutputKw: 60.0,
        connectorType: 'CCS_2',
        pricePerKwh: 19.5,
        chargerId: 'chg-4',
        amenities: 'Multiplex, Restrooms & Fast Food',
      },
      {
        id: 'wp-cc-5',
        name: 'Erode Perundurai Hub',
        distanceKmFromStart: 430.0,
        distanceFromPrevKm: 85.0,
        latitude: 11.2758,
        longitude: 77.5831,
        powerOutputKw: 50.0,
        connectorType: 'CCS_2',
        pricePerKwh: 18.5,
        chargerId: 'chg-5',
        amenities: 'Coffee Day & Highway Lounge',
      },
      {
        id: 'wp-cc-6',
        name: 'Coimbatore Avinashi Gateway',
        distanceKmFromStart: 505.0,
        distanceFromPrevKm: 75.0,
        latitude: 11.0168,
        longitude: 76.9558,
        amenities: 'Destination Hub & Airport Link',
      },
    ],
  },
]

export default function TripPlannerView() {
  const router = useRouter()

  // Origin & Destination State with exact coordinates
  const [originCoords, setOriginCoords] = useState({
    lat: 13.0827,
    lng: 80.2707,
    name: 'Chennai',
  })
  const [destinationCoords, setDestinationCoords] = useState({
    lat: 12.9716,
    lng: 77.5946,
    name: 'Bengaluru',
  })

  const [customOrigin, setCustomOrigin] = useState('Chennai')
  const [customDestination, setCustomDestination] = useState('Bengaluru')
  const [customDistanceKm, setCustomDistanceKm] = useState(348)

  const [corridors, setCorridors] = useState(DEFAULT_CORRIDORS)
  const [selectedCorridorId, setSelectedCorridorId] = useState('chennai-bengaluru')

  // Vehicle & Battery Parameters
  const [selectedVehicle, setSelectedVehicle] = useState(VEHICLE_PRESETS[0].model)
  const [batteryCapacity, setBatteryCapacity] = useState(VEHICLE_PRESETS[0].capacity)
  const [consumptionWhPerKm, setConsumptionWhPerKm] = useState(VEHICLE_PRESETS[0].consumption)
  const [startSoc, setStartSoc] = useState(85)
  const [minSafetySoc, setMinSafetySoc] = useState(15)

  // Live API Response State
  const [apiPlan, setApiPlan] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isLiveApi, setIsLiveApi] = useState(false)

  // 1. Fetch Corridors from Backend API on mount
  useEffect(() => {
    let isMounted = true
    async function loadCorridors() {
      try {
        const res = await apiGet('/trips/corridors')
        const data = res?.data || res
        if (isMounted && Array.isArray(data) && data.length > 0) {
          setCorridors(data)
          setIsLiveApi(true)
        }
      } catch (err) {
        console.warn('Backend corridors fallback to local presets:', err.message)
      }
    }
    loadCorridors()
    return () => {
      isMounted = false
    }
  }, [])

  // ── MAP CLICK CALLBACKS: DIRECT SOURCE / DESTINATION SELECTION ON MAP ──
  const handleMapOriginSelect = ({ lat, lng, name }) => {
    setSelectedCorridorId('custom')
    const updated = { lat, lng, name }
    setOriginCoords(updated)
    setCustomOrigin(name)
    const dist = calculateCoordinateDistanceKm(updated, destinationCoords)
    setCustomDistanceKm(dist)
  }

  const handleMapDestinationSelect = ({ lat, lng, name }) => {
    setSelectedCorridorId('custom')
    const updated = { lat, lng, name }
    setDestinationCoords(updated)
    setCustomDestination(name)
    const dist = calculateCoordinateDistanceKm(originCoords, updated)
    setCustomDistanceKm(dist)
  }

  // ── TEXT INPUT WITH COORDINATE SYNC ──────────────────────────────────
  const handleOriginTextChange = (val) => {
    setSelectedCorridorId('custom')
    setCustomOrigin(val)
    const match = POPULAR_CITIES.find((c) => val.toLowerCase().includes(c.name.toLowerCase()))
    if (match) {
      const updated = { lat: match.lat, lng: match.lng, name: match.name }
      setOriginCoords(updated)
      const dist = calculateCoordinateDistanceKm(updated, destinationCoords)
      setCustomDistanceKm(dist)
    }
  }

  const handleDestinationTextChange = (val) => {
    setSelectedCorridorId('custom')
    setCustomDestination(val)
    const match = POPULAR_CITIES.find((c) => val.toLowerCase().includes(c.name.toLowerCase()))
    if (match) {
      const updated = { lat: match.lat, lng: match.lng, name: match.name }
      setDestinationCoords(updated)
      const dist = calculateCoordinateDistanceKm(originCoords, updated)
      setCustomDistanceKm(dist)
    }
  }

  // ── 1-CLICK SWAP ROUTE (ORIGIN ⇄ DESTINATION) ──────────────────────
  const handleSwapRoute = () => {
    const prevOrig = customOrigin
    const prevDest = customDestination
    const prevOrigCoord = originCoords
    const prevDestCoord = destinationCoords

    setSelectedCorridorId('custom')
    setCustomOrigin(prevDest)
    setCustomDestination(prevOrig)
    setOriginCoords(prevDestCoord)
    setDestinationCoords(prevOrigCoord)
  }

  // ── 1-CLICK PRESET HIGHWAY CORRIDOR SELECTOR ────────────────────────
  const handleSelectCorridor = (corridorId) => {
    setSelectedCorridorId(corridorId)
    const c = corridors.find((item) => item.id === corridorId) || corridors[0]
    if (c && c.waypoints && c.waypoints.length > 0) {
      const firstWp = c.waypoints[0]
      const lastWp = c.waypoints[c.waypoints.length - 1]

      const newOrig = {
        lat: firstWp.latitude || 13.0827,
        lng: firstWp.longitude || 80.2707,
        name: c.origin,
      }
      const newDest = {
        lat: lastWp.latitude || 12.9716,
        lng: lastWp.longitude || 77.5946,
        name: c.destination,
      }

      setOriginCoords(newOrig)
      setDestinationCoords(newDest)
      setCustomOrigin(c.origin)
      setCustomDestination(c.destination)
      setCustomDistanceKm(c.totalDistanceKm)
    }
  }

  // Handle vehicle preset change
  const handleVehicleChange = (modelName) => {
    setSelectedVehicle(modelName)
    const preset = VEHICLE_PRESETS.find((v) => v.model === modelName)
    if (preset) {
      setBatteryCapacity(preset.capacity)
      setConsumptionWhPerKm(preset.consumption)
    }
  }

  // ── ACTIVE ROUTE COMPUTATION: PRESETS + DYNAMIC CUSTOM INTERPOLATION ─
  const activeRoute = useMemo(() => {
    // 1. Check if user selected one of the predefined corridors
    const preset = corridors.find(
      (c) =>
        c.id === selectedCorridorId ||
        (c.origin.toLowerCase() === customOrigin.toLowerCase() &&
          c.destination.toLowerCase() === customDestination.toLowerCase())
    )

    if (preset && preset.waypoints && preset.waypoints.length > 0) {
      return preset
    }

    // 2. Check if reverse of predefined corridor
    const reversePreset = corridors.find(
      (c) =>
        c.origin.toLowerCase() === customDestination.toLowerCase() &&
        c.destination.toLowerCase() === customOrigin.toLowerCase()
    )

    if (reversePreset && reversePreset.waypoints && reversePreset.waypoints.length > 0) {
      const totalDist = reversePreset.totalDistanceKm
      const revWps = []
      for (let i = reversePreset.waypoints.length - 1; i >= 0; i--) {
        const orig = reversePreset.waypoints[i]
        const distFromStart = Math.round((totalDist - orig.distanceKmFromStart) * 10) / 10
        const distFromPrev =
          revWps.length === 0
            ? 0.0
            : Math.round((distFromStart - revWps[revWps.length - 1].distanceKmFromStart) * 10) / 10

        revWps.push({
          ...orig,
          id: `rev-${orig.id}`,
          distanceKmFromStart: distFromStart,
          distanceFromPrevKm: distFromPrev,
        })
      }
      return {
        ...reversePreset,
        id: `rev-${reversePreset.id}`,
        title: `${reversePreset.destination} to ${reversePreset.origin} (${reversePreset.highwayCode})`,
        origin: reversePreset.destination,
        destination: reversePreset.origin,
        waypoints: revWps,
      }
    }

    // 3. Custom Route: Interpolate waypoints along the route with nearby hub detection
    const dist = Number(customDistanceKm) || 348
    const stopsCount = Math.max(1, Math.round(dist / 80))
    const totalDuration = Math.round((dist / 60) * 60)

    const latStep = (destinationCoords.lat - originCoords.lat) / (stopsCount + 1)
    const lngStep = (destinationCoords.lng - originCoords.lng) / (stopsCount + 1)

    const waypoints = [
      {
        id: `wp-cust-${customOrigin.toLowerCase().replace(/[^a-z0-9]/g, '')}-start`,
        name: `${customOrigin} (Departure Hub)`,
        distanceKmFromStart: 0.0,
        distanceFromPrevKm: 0.0,
        latitude: originCoords.lat,
        longitude: originCoords.lng,
        amenities: 'Departure Hub & Navigation Start',
      },
    ]

    let prevDist = 0.0
    for (let i = 1; i <= stopsCount; i++) {
      const currentDist = Math.round(((dist / (stopsCount + 1)) * i) * 10) / 10
      const hop = Math.round((currentDist - prevDist) * 10) / 10
      prevDist = currentDist

      const wpLat = parseFloat((originCoords.lat + latStep * i).toFixed(5))
      const wpLng = parseFloat((originCoords.lng + lngStep * i).toFixed(5))

      // Check if nearby a known EV city
      const nearby = POPULAR_CITIES.find((c) => {
        const dLat = (c.lat - wpLat) * 111
        const dLng = (c.lng - wpLng) * 111 * Math.cos((wpLat * Math.PI) / 180)
        return Math.sqrt(dLat * dLat + dLng * dLng) <= 35
      })

      const wpTitle =
        nearby && nearby.name !== customOrigin && nearby.name !== customDestination
          ? `${nearby.name} Highway Supercharger Hub`
          : `${customOrigin} – ${customDestination} Plaza ${i} (${Math.round(currentDist)} km)`

      waypoints.push({
        id: `wp-cust-${i}-${Math.round(currentDist)}`,
        name: wpTitle,
        distanceKmFromStart: currentDist,
        distanceFromPrevKm: hop,
        latitude: wpLat,
        longitude: wpLng,
        powerOutputKw: i % 2 === 0 ? 60.0 : 50.0,
        connectorType: 'CCS_2',
        pricePerKwh: 18.5,
        chargerId: `chg-${i}`,
        amenities:
          i % 2 === 0
            ? 'Highway Food Court, Restrooms, High-Speed CCS-2 Stalls'
            : 'EV Supercharger Plaza, Cafes & Clean Restrooms',
      })
    }

    const finalHop = Math.round((dist - prevDist) * 10) / 10
    waypoints.push({
      id: `wp-cust-${customDestination.toLowerCase().replace(/[^a-z0-9]/g, '')}-dest`,
      name: `${customDestination} (Destination Hub)`,
      distanceKmFromStart: dist,
      distanceFromPrevKm: finalHop,
      latitude: destinationCoords.lat,
      longitude: destinationCoords.lng,
      amenities: 'Destination Hub & City Network Charging',
    })

    return {
      id: `custom-${customOrigin.toLowerCase().replace(/[^a-z0-9]/g, '')}-to-${customDestination.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
      title: `${customOrigin} to ${customDestination}`,
      origin: customOrigin,
      destination: customDestination,
      highwayCode: 'HIGHWAY EXPRESS',
      totalDistanceKm: dist,
      totalDurationMinutes: totalDuration,
      recommendedStopsCount: stopsCount,
      elevationGainMeters: 210,
      waypoints,
    }
  }, [
    selectedCorridorId,
    customOrigin,
    customDestination,
    customDistanceKm,
    originCoords,
    destinationCoords,
    corridors,
  ])

  // Single-charge range estimate
  const estimatedInitialRangeKm = useMemo(() => {
    const usableKwh = (startSoc / 100) * batteryCapacity
    return Math.round((usableKwh * 1000) / consumptionWhPerKm)
  }, [startSoc, batteryCapacity, consumptionWhPerKm])

  // ── INSTANT SYNCHRONOUS PLAN COMPUTATION (0ms UI REACTIVITY) ────────
  const localPlan = useMemo(() => {
    if (!activeRoute) return null

    let currentSoc = startSoc
    let totalChargingMinutes = 0
    let totalChargingCost = 0
    let totalEnergyConsumedKwh = 0
    let isFeasible = true
    let plannedStopsCount = 0

    const waypoints = activeRoute.waypoints.map((orig, i) => {
      const wp = { ...orig }
      if (i === 0) {
        wp.arrivalSocPercent = Math.round(startSoc * 10) / 10
        wp.targetDepartureSocPercent = Math.round(startSoc * 10) / 10
        wp.isChargingStop = false
        wp.recommendedChargeMinutes = 0
        return wp
      }

      const hopDist = wp.distanceFromPrevKm || 0
      const energyUsed = (hopDist * consumptionWhPerKm) / 1000.0
      totalEnergyConsumedKwh += energyUsed

      const socDrop = (energyUsed / batteryCapacity) * 100.0
      let arrivalSoc = currentSoc - socDrop
      if (arrivalSoc <= 0) {
        arrivalSoc = 0
        isFeasible = false
      }

      wp.arrivalSocPercent = Math.round(arrivalSoc * 10) / 10

      const isLast = i === activeRoute.waypoints.length - 1
      if (isLast) {
        wp.isChargingStop = false
        wp.targetDepartureSocPercent = wp.arrivalSocPercent
        wp.recommendedChargeMinutes = 0
        currentSoc = arrivalSoc
        if (arrivalSoc < minSafetySoc) isFeasible = false
      } else {
        const nextWp = activeRoute.waypoints[i + 1]
        const nextDist = nextWp ? nextWp.distanceFromPrevKm || 0 : 0
        const nextEnergy = (nextDist * consumptionWhPerKm) / 1000.0
        const nextSocDrop = (nextEnergy / batteryCapacity) * 100.0

        const mustCharge =
          arrivalSoc - nextSocDrop < minSafetySoc || arrivalSoc < minSafetySoc + 5.0

        if (mustCharge && (wp.powerOutputKw || 0) > 0) {
          const targetSoc = Math.min(85.0, Math.max(80.0, arrivalSoc + 25.0))
          const energyToCharge = Math.max(0.0, ((targetSoc - arrivalSoc) / 100.0) * batteryCapacity)
          const powerKw = wp.powerOutputKw || 50.0
          const chargeMinutes = Math.max(15, Math.round((energyToCharge / powerKw) * 60.0 * 1.12))
          const price = Number(wp.pricePerKwh || 18.5)
          const cost = energyToCharge * price

          wp.isChargingStop = true
          wp.targetDepartureSocPercent = Math.round(targetSoc * 10) / 10
          wp.recommendedChargeMinutes = chargeMinutes

          currentSoc = targetSoc
          totalChargingMinutes += chargeMinutes
          totalChargingCost += cost
          plannedStopsCount++
        } else {
          wp.isChargingStop = false
          wp.targetDepartureSocPercent = wp.arrivalSocPercent
          wp.recommendedChargeMinutes = 0
          currentSoc = arrivalSoc
        }
      }

      return wp
    })

    const drivingMinutes = Math.round((activeRoute.totalDistanceKm / 60.0) * 60.0)
    const finalArrivalSoc = waypoints[waypoints.length - 1].arrivalSocPercent

    let advice
    if (!isFeasible) {
      advice = `Warning: Starting SoC of ${startSoc}% is low for this route. Consider starting at 90%+ or reserving an early waypoint stop.`
    } else if (plannedStopsCount === 0) {
      advice = `Direct route feasible! Your EV range (${estimatedInitialRangeKm} km) covers the ${activeRoute.totalDistanceKm} km trip with ${Math.round(finalArrivalSoc)}% safe arrival buffer.`
    } else {
      advice = `Optimal route: ${plannedStopsCount} fast-charging stop(s) scheduled. Reaching ${activeRoute.destination} with a comfortable ${Math.round(finalArrivalSoc)}% safety reserve.`
    }

    return {
      corridorId: activeRoute.id,
      corridorTitle: activeRoute.title,
      origin: activeRoute.origin,
      destination: activeRoute.destination,
      totalDistanceKm: activeRoute.totalDistanceKm,
      estimatedTravelTimeMinutes: drivingMinutes + totalChargingMinutes,
      totalChargingTimeMinutes: totalChargingMinutes,
      initialSocPercent: startSoc,
      finalArrivalSocPercent: finalArrivalSoc,
      totalEnergyConsumedKwh: Math.round(totalEnergyConsumedKwh * 10) / 10,
      estimatedChargingCost: totalChargingCost.toFixed(2),
      isFeasibleWithoutStranding: isFeasible,
      advice,
      itinerary: waypoints,
    }
  }, [
    activeRoute,
    startSoc,
    batteryCapacity,
    consumptionWhPerKm,
    minSafetySoc,
    estimatedInitialRangeKm,
  ])

  // ── EFFECTIVE TRIP PLAN: ALWAYS SYNCHRONOUS AND UP-TO-DATE ─────────
  const currentPlan = useMemo(() => {
    if (
      apiPlan &&
      (apiPlan.corridorId === activeRoute.id ||
        (apiPlan.origin === activeRoute.origin && apiPlan.destination === activeRoute.destination))
    ) {
      return apiPlan
    }
    return localPlan
  }, [apiPlan, activeRoute, localPlan])

  // ── DEBOUNCED BACKEND API SYNC ─────────────────────────────────────
  useEffect(() => {
    let isCancelled = false

    const timer = setTimeout(async () => {
      try {
        setIsLoading(true)
        const payload = {
          corridorId: selectedCorridorId,
          customOrigin: customOrigin || originCoords.name,
          customDestination: customDestination || destinationCoords.name,
          customDistanceKm: Number(customDistanceKm),
          originLatitude: originCoords.lat,
          originLongitude: originCoords.lng,
          destinationLatitude: destinationCoords.lat,
          destinationLongitude: destinationCoords.lng,
          vehicleModel: selectedVehicle,
          batteryCapacityKwh: Number(batteryCapacity),
          startSocPercent: Number(startSoc),
          consumptionWhPerKm: Number(consumptionWhPerKm),
          minSafetySocPercent: Number(minSafetySoc),
        }

        const res = await apiPost('/trips/plan', payload)
        const data = res?.data || res
        if (!isCancelled && data && data.itinerary) {
          setApiPlan(data)
          setIsLiveApi(true)
        }
      } catch (err) {
        // Local simulation is already seamlessly active
      } finally {
        if (!isCancelled) setIsLoading(false)
      }
    }, 250)

    return () => {
      isCancelled = true
      clearTimeout(timer)
    }
  }, [
    selectedCorridorId,
    customOrigin,
    customDestination,
    customDistanceKm,
    originCoords,
    destinationCoords,
    selectedVehicle,
    batteryCapacity,
    startSoc,
    consumptionWhPerKm,
    minSafetySoc,
  ])

  const formatDuration = (mins) => {
    if (!mins) return '0m'
    const h = Math.floor(mins / 60)
    const m = mins % 60
    return h > 0 ? `${h}h ${m}m` : `${m}m`
  }

  const getSocBadgeStyle = (soc) => {
    if (soc >= 25) {
      return { bg: '#EAF7EE', color: '#2E7D4F', border: '1px solid #B8E4C6' }
    }
    if (soc >= 15) {
      return { bg: '#FEF3C7', color: '#B45309', border: '1px solid #FCD34D' }
    }
    return { bg: '#FEE2E2', color: '#DC2626', border: '1px solid #FCA5A5' }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px', width: '100%', maxWidth: '100%' }}>
      {/* ── 1. HEADER BANNER ───────────────────────────────────────────── */}
      <div
        style={{
          background: 'linear-gradient(135deg, #1E3D2F 0%, #2E7D4F 100%)',
          borderRadius: '16px',
          padding: '24px 28px',
          color: '#FFFFFF',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
          boxShadow: '0 8px 24px rgba(46,125,79,0.2)',
        }}
      >
        <div style={{ maxWidth: '640px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <Compass size={18} style={{ color: '#A7F3D0' }} />
            <span
              style={{
                fontSize: '11px',
                fontWeight: 700,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: '#A7F3D0',
              }}
            >
              Step 6 of 7 · Highway Corridor Navigator & Interactive Map
            </span>
          </div>
          <h2 style={{ fontSize: '24px', fontWeight: 800, margin: '0 0 6px 0', letterSpacing: '-0.02em' }}>
            Interactive Route Planner: Select Source & Destination on Map
          </h2>
          <p style={{ margin: 0, fontSize: '13px', color: '#E2E8F0', lineHeight: 1.5 }}>
            Click anywhere on the interactive map below to place your <strong>Source (Origin)</strong> and <strong>Destination</strong>.
            Drag pins, view live battery simulation, and book intermediate charging stops with 1 click.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              background: 'rgba(255,255,255,0.15)',
              padding: '8px 14px',
              borderRadius: '10px',
              backdropFilter: 'blur(8px)',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '12px',
              fontWeight: 600,
            }}
          >
            <ShieldCheck size={14} style={{ color: '#A7F3D0' }} />
            <span>15% Safety Buffer</span>
          </div>
          {isLiveApi && (
            <span
              style={{
                background: '#A7F3D0',
                color: '#064E3B',
                fontSize: '11px',
                fontWeight: 700,
                padding: '4px 8px',
                borderRadius: '6px',
              }}
            >
              Live Backend API
            </span>
          )}
        </div>
      </div>

      {/* ── 2. DUAL SOURCE & DESTINATION CONTROL STRIP ────────────────── */}
      <div
        style={{
          background: '#FFFFFF',
          borderRadius: '16px',
          padding: '20px 24px',
          border: '1px solid #E4DED5',
          boxShadow: '0 2px 10px rgba(0,0,0,0.03)',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr auto 1fr auto',
            alignItems: 'center',
            gap: '16px',
          }}
        >
          {/* Card A: Source / Origin */}
          <div
            style={{
              background: '#F4FAF6',
              border: '2px solid #2E7D4F',
              borderRadius: '12px',
              padding: '12px 16px',
              position: 'relative',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 800,
                  color: '#2E7D4F',
                  textTransform: 'uppercase',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <MapPin size={13} /> 1. Source (Origin)
              </span>
              <span
                style={{
                  fontSize: '10px',
                  fontWeight: 600,
                  color: '#2E7D4F',
                  background: '#E2F3E7',
                  padding: '2px 6px',
                  borderRadius: '4px',
                }}
              >
                {originCoords.lat.toFixed(2)}° N, {originCoords.lng.toFixed(2)}° E
              </span>
            </div>
            <input
              type="text"
              value={customOrigin}
              onChange={(e) => handleOriginTextChange(e.target.value)}
              placeholder="Click map or type city..."
              style={{
                width: '100%',
                border: 'none',
                background: 'transparent',
                fontSize: '16px',
                fontWeight: 800,
                color: '#1E1915',
                outline: 'none',
                padding: '2px 0',
              }}
            />
          </div>

          {/* Swap Button & Distance Pill */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
            <button
              type="button"
              onClick={handleSwapRoute}
              title="Swap Origin and Destination"
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '50%',
                background: '#FAF8F5',
                border: '2px solid #E4DED5',
                color: '#2E7D4F',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                transition: 'all 0.15s ease',
              }}
            >
              <ArrowUpDown size={18} />
            </button>
            <span style={{ fontSize: '10px', fontWeight: 700, color: '#6F665D' }}>
              Swap
            </span>
          </div>

          {/* Card B: Destination */}
          <div
            style={{
              background: '#FFFBEB',
              border: '2px solid #B45309',
              borderRadius: '12px',
              padding: '12px 16px',
              position: 'relative',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 800,
                  color: '#B45309',
                  textTransform: 'uppercase',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <MapPin size={13} /> 2. Destination
              </span>
              <span
                style={{
                  fontSize: '10px',
                  fontWeight: 600,
                  color: '#B45309',
                  background: '#FEF3C7',
                  padding: '2px 6px',
                  borderRadius: '4px',
                }}
              >
                {destinationCoords.lat.toFixed(2)}° N, {destinationCoords.lng.toFixed(2)}° E
              </span>
            </div>
            <input
              type="text"
              value={customDestination}
              onChange={(e) => handleDestinationTextChange(e.target.value)}
              placeholder="Click map or type city..."
              style={{
                width: '100%',
                border: 'none',
                background: 'transparent',
                fontSize: '16px',
                fontWeight: 800,
                color: '#1E1915',
                outline: 'none',
                padding: '2px 0',
              }}
            />
          </div>

          {/* Calculated Distance Pill */}
          <div
            style={{
              background: '#FAF8F5',
              border: '1px solid #E4DED5',
              borderRadius: '12px',
              padding: '12px 16px',
              textAlign: 'center',
              minWidth: '130px',
            }}
          >
            <div style={{ fontSize: '11px', fontWeight: 600, color: '#6F665D', marginBottom: '2px' }}>
              Est. Road Distance
            </div>
            <div style={{ fontSize: '18px', fontWeight: 800, color: '#1E1915' }}>
              {customDistanceKm} km
            </div>
            <div style={{ fontSize: '11px', color: '#2E7D4F', fontWeight: 700 }}>
              ~{formatDuration(activeRoute.totalDurationMinutes)} drive
            </div>
          </div>
        </div>

        {/* Popular Corridors Quick-Select Row */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', paddingTop: '4px' }}>
          <span style={{ fontSize: '11px', fontWeight: 700, color: '#6F665D' }}>
            Popular Corridor Presets:
          </span>
          {corridors.map((c) => {
            const isMatch =
              selectedCorridorId === c.id ||
              (customOrigin.toLowerCase() === c.origin.toLowerCase() &&
                customDestination.toLowerCase() === c.destination.toLowerCase())

            return (
              <button
                key={c.id}
                type="button"
                onClick={() => handleSelectCorridor(c.id)}
                style={{
                  background: isMatch ? '#EAF7EE' : '#FAF8F5',
                  border: isMatch ? '1.5px solid #2E7D4F' : '1px solid #E4DED5',
                  color: isMatch ? '#2E7D4F' : '#1E1915',
                  padding: '5px 12px',
                  borderRadius: '8px',
                  fontSize: '11px',
                  fontWeight: isMatch ? 800 : 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  transition: 'all 0.15s ease',
                  boxShadow: isMatch ? '0 2px 6px rgba(46,125,79,0.15)' : 'none',
                }}
              >
                <span>⚡ {c.title}</span>
                <span style={{ color: '#8C827A', fontSize: '10px' }}>({c.totalDistanceKm} km)</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* ── 3. INTERACTIVE ROUTE MAP (CORE FEATURE) ────────────────────── */}
      <TripRoutePlannerMap
        originCoords={originCoords}
        destinationCoords={destinationCoords}
        waypoints={currentPlan?.itinerary || activeRoute.waypoints}
        onOriginSelect={handleMapOriginSelect}
        onDestinationSelect={handleMapDestinationSelect}
        onSwapRoute={handleSwapRoute}
        height="440px"
      />

      {/* ── 4. VEHICLE & BATTERY STATE CONFIGURATION ──────────────────── */}
      <div
        style={{
          background: '#FFFFFF',
          borderRadius: '16px',
          padding: '20px 24px',
          border: '1px solid #E4DED5',
          boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Car size={16} style={{ color: '#2E7D4F' }} />
            <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 800, color: '#1E1915' }}>
              EV Model & Battery Departure State
            </h3>
          </div>
          <span style={{ fontSize: '12px', color: '#2E7D4F', fontWeight: 700 }}>
            Estimated Usable Range: ~{estimatedInitialRangeKm} km
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
          {/* Vehicle Model Preset */}
          <div>
            <label
              style={{
                display: 'block',
                fontSize: '12px',
                fontWeight: 600,
                color: '#6F665D',
                marginBottom: '6px',
              }}
            >
              Vehicle Preset
            </label>
            <select
              value={selectedVehicle}
              onChange={(e) => handleVehicleChange(e.target.value)}
              style={{
                width: '100%',
                padding: '10px 12px',
                borderRadius: '8px',
                border: '1px solid #E4DED5',
                background: '#FAF8F5',
                fontSize: '13px',
                fontWeight: 700,
                color: '#1E1915',
                outline: 'none',
              }}
            >
              {VEHICLE_PRESETS.map((v) => (
                <option key={v.model} value={v.model}>
                  {v.model}
                </option>
              ))}
            </select>
          </div>

          {/* Starting SoC Slider */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <label style={{ fontSize: '12px', fontWeight: 600, color: '#6F665D' }}>
                Starting Battery SoC
              </label>
              <span
                style={{
                  fontSize: '13px',
                  fontWeight: 800,
                  color: startSoc >= 50 ? '#2E7D4F' : startSoc >= 30 ? '#B45309' : '#DC2626',
                  background: startSoc >= 50 ? '#EAF7EE' : '#FEF3C7',
                  padding: '2px 8px',
                  borderRadius: '6px',
                }}
              >
                {startSoc}%
              </span>
            </div>
            <input
              type="range"
              min="30"
              max="100"
              step="5"
              value={startSoc}
              onChange={(e) => setStartSoc(Number(e.target.value))}
              style={{
                width: '100%',
                accentColor: '#2E7D4F',
                cursor: 'pointer',
              }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#A09689' }}>
              <span>30% (Low)</span>
              <span>80% (Recommended)</span>
              <span>100% (Full)</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── 5. ROUTE FEASIBILITY & SUMMARY HIGHLIGHTS ─────────────────── */}
      {currentPlan && (
        <div
          style={{
            background: '#FFFFFF',
            borderRadius: '16px',
            padding: '20px 24px',
            border: '1px solid #E4DED5',
            boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          {/* Advice Banner */}
          <div
            style={{
              padding: '14px 18px',
              borderRadius: '12px',
              background: currentPlan.isFeasibleWithoutStranding ? '#EAF7EE' : '#FEF3C7',
              border: currentPlan.isFeasibleWithoutStranding ? '1px solid #B8E4C6' : '1px solid #FCD34D',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '12px',
            }}
          >
            {currentPlan.isFeasibleWithoutStranding ? (
              <CheckCircle2 size={20} style={{ color: '#2E7D4F', flexShrink: 0, marginTop: '2px' }} />
            ) : (
              <AlertTriangle size={20} style={{ color: '#B45309', flexShrink: 0, marginTop: '2px' }} />
            )}
            <div>
              <div
                style={{
                  fontSize: '14px',
                  fontWeight: 800,
                  color: currentPlan.isFeasibleWithoutStranding ? '#1E5336' : '#92400E',
                  marginBottom: '2px',
                }}
              >
                {currentPlan.isFeasibleWithoutStranding
                  ? 'Route Fully Feasible with Safe Reserves'
                  : 'Caution: Low Reserve Buffer'}
              </div>
              <div
                style={{
                  fontSize: '12px',
                  color: currentPlan.isFeasibleWithoutStranding ? '#2E7D4F' : '#B45309',
                  lineHeight: 1.4,
                }}
              >
                {currentPlan.advice}
              </div>
            </div>
          </div>

          {/* Metrics Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
              gap: '12px',
            }}
          >
            <div style={{ background: '#FAF8F5', borderRadius: '10px', padding: '12px 14px' }}>
              <div style={{ fontSize: '11px', color: '#6F665D', fontWeight: 600, marginBottom: '4px' }}>
                Total Highway Distance
              </div>
              <div style={{ fontSize: '18px', fontWeight: 800, color: '#1E1915' }}>
                {currentPlan.totalDistanceKm} km
              </div>
            </div>

            <div style={{ background: '#FAF8F5', borderRadius: '10px', padding: '12px 14px' }}>
              <div style={{ fontSize: '11px', color: '#6F665D', fontWeight: 600, marginBottom: '4px' }}>
                Total Travel Time
              </div>
              <div style={{ fontSize: '18px', fontWeight: 800, color: '#1E1915' }}>
                {formatDuration(currentPlan.estimatedTravelTimeMinutes)}
              </div>
            </div>

            <div style={{ background: '#FAF8F5', borderRadius: '10px', padding: '12px 14px' }}>
              <div style={{ fontSize: '11px', color: '#6F665D', fontWeight: 600, marginBottom: '4px' }}>
                Charging Stops
              </div>
              <div style={{ fontSize: '18px', fontWeight: 800, color: '#2E7D4F' }}>
                {currentPlan.totalChargingTimeMinutes > 0
                  ? `${formatDuration(currentPlan.totalChargingTimeMinutes)}`
                  : '0 min'}
              </div>
            </div>

            <div style={{ background: '#FAF8F5', borderRadius: '10px', padding: '12px 14px' }}>
              <div style={{ fontSize: '11px', color: '#6F665D', fontWeight: 600, marginBottom: '4px' }}>
                Destination Arrival SoC
              </div>
              <div
                style={{
                  fontSize: '18px',
                  fontWeight: 800,
                  color: currentPlan.finalArrivalSocPercent >= 20 ? '#2E7D4F' : '#B45309',
                }}
              >
                {currentPlan.finalArrivalSocPercent}%
              </div>
            </div>

            <div style={{ background: '#FAF8F5', borderRadius: '10px', padding: '12px 14px' }}>
              <div style={{ fontSize: '11px', color: '#6F665D', fontWeight: 600, marginBottom: '4px' }}>
                Est. Charging Cost
              </div>
              <div style={{ fontSize: '18px', fontWeight: 800, color: '#1E1915' }}>
                ₹{currentPlan.estimatedChargingCost}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── 6. TURN-BY-TURN WAYPOINT TIMELINE (GUARANTEED REAL-TIME UPDATE) ── */}
      {currentPlan && currentPlan.itinerary && (
        <div
          style={{
            background: '#FFFFFF',
            borderRadius: '16px',
            padding: '24px',
            border: '1px solid #E4DED5',
            boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Compass size={18} style={{ color: '#2E7D4F' }} />
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: '#1E1915' }}>
                Route Itinerary & Fast Charging Stalls
              </h3>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  color: '#2E7D4F',
                  background: '#EAF7EE',
                  padding: '3px 8px',
                  borderRadius: '6px',
                }}
              >
                {currentPlan.origin} ➔ {currentPlan.destination}
              </span>
              <span style={{ fontSize: '12px', color: '#6F665D', fontWeight: 600 }}>
                {currentPlan.itinerary.length} Route Nodes
              </span>
            </div>
          </div>

          <div style={{ position: 'relative', paddingLeft: '16px' }}>
            {/* Continuous line */}
            <div
              style={{
                position: 'absolute',
                top: '16px',
                bottom: '16px',
                left: '26px',
                width: '2px',
                background: '#E4DED5',
                zIndex: 0,
              }}
            />

            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {currentPlan.itinerary.map((wp, index) => {
                const isFirst = index === 0
                const isLast = index === currentPlan.itinerary.length - 1
                const isChargingStop = Boolean(wp.isChargingStop)
                const socStyle = getSocBadgeStyle(wp.arrivalSocPercent)
                const uniqueKey = `${currentPlan.origin}-${currentPlan.destination}-${wp.id || index}-${wp.distanceKmFromStart}`

                return (
                  <div
                    key={uniqueKey}
                    style={{
                      position: 'relative',
                      display: 'flex',
                      gap: '16px',
                      zIndex: 1,
                    }}
                  >
                    {/* Node Dot */}
                    <div
                      style={{
                        width: '24px',
                        height: '24px',
                        borderRadius: '50%',
                        background: isFirst
                          ? '#1E1915'
                          : isLast
                          ? '#B45309'
                          : isChargingStop
                          ? '#2E7D4F'
                          : '#FFFFFF',
                        border: isChargingStop || isLast || isFirst ? '2px solid #FFFFFF' : '2px solid #B4ABA0',
                        boxShadow: '0 0 0 2px #E4DED5',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#FFFFFF',
                        flexShrink: 0,
                        marginTop: '12px',
                      }}
                    >
                      {isChargingStop ? (
                        <Zap size={12} style={{ color: '#FFFFFF' }} />
                      ) : isLast ? (
                        <CheckCircle2 size={12} style={{ color: '#FFFFFF' }} />
                      ) : (
                        <span style={{ fontSize: '10px', fontWeight: 800, color: isFirst ? '#FFF' : '#6F665D' }}>
                          {index + 1}
                        </span>
                      )}
                    </div>

                    {/* Card */}
                    <div
                      style={{
                        flex: 1,
                        background: isChargingStop ? '#FAFDFC' : '#FFFFFF',
                        border: isChargingStop ? '2px solid #2E7D4F' : '1px solid #E4DED5',
                        borderRadius: '12px',
                        padding: '16px 18px',
                        boxShadow: isChargingStop ? '0 4px 16px rgba(46,125,79,0.1)' : '0 2px 6px rgba(0,0,0,0.02)',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          gap: '10px',
                          marginBottom: '8px',
                        }}
                      >
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                            <span style={{ fontSize: '15px', fontWeight: 700, color: '#1E1915' }}>
                              {wp.name}
                            </span>
                            {isFirst && (
                              <span
                                style={{
                                  fontSize: '10px',
                                  fontWeight: 700,
                                  background: '#1E1915',
                                  color: '#FFFFFF',
                                  padding: '2px 6px',
                                  borderRadius: '4px',
                                  textTransform: 'uppercase',
                                }}
                              >
                                Source Hub
                              </span>
                            )}
                            {isLast && (
                              <span
                                style={{
                                  fontSize: '10px',
                                  fontWeight: 700,
                                  background: '#B45309',
                                  color: '#FFFFFF',
                                  padding: '2px 6px',
                                  borderRadius: '4px',
                                  textTransform: 'uppercase',
                                }}
                              >
                                Destination
                              </span>
                            )}
                            {isChargingStop && (
                              <span
                                style={{
                                  fontSize: '10px',
                                  fontWeight: 800,
                                  background: '#EAF7EE',
                                  color: '#2E7D4F',
                                  border: '1px solid #B8E4C6',
                                  padding: '2px 6px',
                                  borderRadius: '4px',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '3px',
                                }}
                              >
                                <Zap size={10} /> Fast Charge Stop
                              </span>
                            )}
                          </div>

                          <div style={{ fontSize: '12px', color: '#6F665D', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span>{wp.distanceKmFromStart} km from origin</span>
                            {wp.distanceFromPrevKm > 0 && <span>(+{wp.distanceFromPrevKm} km hop)</span>}
                          </div>
                        </div>

                        {/* Arrival SoC Badge */}
                        <div
                          style={{
                            background: socStyle.bg,
                            color: socStyle.color,
                            border: socStyle.border,
                            borderRadius: '8px',
                            padding: '4px 10px',
                            fontSize: '12px',
                            fontWeight: 700,
                            display: 'flex',
                            alignItems: 'center',
                            gap: '5px',
                          }}
                        >
                          <Battery size={13} />
                          <span>Arrival: {wp.arrivalSocPercent}% SoC</span>
                        </div>
                      </div>

                      {wp.amenities && (
                        <div style={{ fontSize: '12px', color: '#6F665D', marginBottom: '8px' }}>
                          <span style={{ fontWeight: 600 }}>Amenities: </span>
                          <span>{wp.amenities}</span>
                        </div>
                      )}

                      {/* Scheduled Charging Stop Box with 1-Click "Reserve Waypoint" */}
                      {isChargingStop && (
                        <div
                          style={{
                            marginTop: '12px',
                            padding: '12px 14px',
                            background: '#F0F9F3',
                            borderRadius: '10px',
                            border: '1px solid #C8ECD4',
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '12px',
                          }}
                        >
                          <div>
                            <div style={{ fontSize: '13px', fontWeight: 700, color: '#1E5336', display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <BatteryCharging size={16} />
                              <span>
                                Charge +{Math.round(wp.targetDepartureSocPercent - wp.arrivalSocPercent)}% SoC ({wp.arrivalSocPercent}% → {wp.targetDepartureSocPercent}%)
                              </span>
                            </div>
                            <div style={{ fontSize: '12px', color: '#2E7D4F', marginTop: '2px' }}>
                              {wp.recommendedChargeMinutes} mins duration · {wp.powerOutputKw} kW {wp.connectorType} · ₹{wp.pricePerKwh}/kWh
                            </div>
                          </div>

                          {/* 1-Click "Reserve Waypoint Slot" */}
                          <button
                            type="button"
                            onClick={() => {
                              const targetId = wp.chargerId || 'chg-1'
                              router.push(`/driver/book?chargerId=${encodeURIComponent(targetId)}&title=${encodeURIComponent(wp.name)}`)
                            }}
                            style={{
                              background: '#2E7D4F',
                              color: '#FFFFFF',
                              border: 'none',
                              borderRadius: '8px',
                              padding: '8px 16px',
                              fontSize: '12px',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              boxShadow: '0 2px 8px rgba(46,125,79,0.25)',
                              transition: 'all 0.15s ease',
                            }}
                          >
                            <span>Reserve Waypoint Slot</span>
                            <ArrowRight size={13} />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* ── 7. DRIVER SEQUENTIAL WORKFLOW FOOTER ───────────────────────── */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          marginTop: '10px',
        }}
      >
        <button
          type="button"
          onClick={() => router.push('/driver/payment')}
          style={{
            background: '#FFFFFF',
            border: '1px solid #E4DED5',
            borderRadius: '10px',
            padding: '12px 20px',
            fontSize: '13px',
            fontWeight: 700,
            color: '#6F665D',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            transition: 'all 0.15s ease',
          }}
        >
          <ArrowLeft size={15} />
          <span>← Step 5: UPI Payment</span>
        </button>

        <button
          type="button"
          onClick={() => router.push('/driver/impact')}
          style={{
            background: '#2E7D4F',
            border: 'none',
            borderRadius: '10px',
            padding: '12px 24px',
            fontSize: '13px',
            fontWeight: 700,
            color: '#FFFFFF',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            boxShadow: '0 4px 14px rgba(46,125,79,0.25)',
            transition: 'all 0.15s ease',
          }}
        >
          <span>Proceed to Step 7: Impact & Reviews</span>
          <ArrowRight size={15} />
        </button>
      </div>
    </div>
  )
}
