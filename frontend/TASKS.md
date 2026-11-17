# ⚡ ChargeBuddy — Frontend Engineering Task Board

> **Target Audience:** Frontend Team (Sharan Prashan, Kishore D, Uganthan M, Mukesh G)  
> **Current Sprint:** **Sprint 1 — Authentication & Session Integration**  
> **Stack Rule:** **100% Pure JavaScript (`.js` / `.jsx`) only — NO TypeScript.**

---

## 📌 1. Environment & Setup

The backend authentication service is fully live, tested, and running on your local machine with **Supabase Cloud PostgreSQL** and **Redis (port 6380)**.

### How to Run Locally

| Service | Directory | Command | Default URL |
| :--- | :--- | :--- | :--- |
| **Frontend** | `/frontend` | `pnpm dev` *(or `npm run dev`)* | `http://localhost:3000` |
| **Backend** | `/backend` | `JAVA_HOME=/usr/lib/jvm/java-21-openjdk mvn spring-boot:run` | `http://localhost:8080` |

### Pre-seeded Accounts (Ready in Supabase)

All accounts can log in using either their **Password** or **Quick PIN**:

| Role | Email | Password | Quick PIN | Target Route |
| :--- | :--- | :--- | :--- | :--- |
| **EV Driver** | `driver@chargebuddy.in` | `password123` | `482917` | `/driver` |
| **Fleet Manager** | `fleet@ups-chennai.com` | `password123` | `992041` | `/fleet` |
| **Charger Host** | `host@chargebuddy.in` | `password123` | `482917` | `/host` |
| **Administrator** | `admin@chargebuddy.in` | `password123` | `482917` | `/admin` |

---

## 🚀 Sprint 1: Real Authentication & Session Management

### Objective
Replace the mock timer and dummy session in [`views/LoginView.jsx`](views/LoginView.jsx) with live JWT authentication backed by Spring Boot and Redis token blacklisting.

---

### Step 1: Create Centralized API Client (`frontend/lib/api.js`)

Create a helper function to handle `fetch` requests with automatic JWT `Bearer` token injection and 401 handling:

```javascript
// frontend/lib/api.js
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api/v1'

export async function apiRequest(endpoint, options = {}) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('chargebuddy_token') : null

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  })

  // Handle unauthorized or expired session
  if (response.status === 401) {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('chargebuddy_token')
      localStorage.removeItem('chargebuddy_user')
      if (window.location.pathname !== '/login' && window.location.pathname !== '/') {
        window.location.href = '/login'
      }
    }
    throw new Error('Session expired or unauthorized')
  }

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    const errorMsg = data?.message || data?.error || `Request failed with status ${response.status}`
    throw new Error(errorMsg)
  }

  return data
}
```

---

### Step 2: Create Auth Context & Hook (`frontend/context/AuthContext.jsx`)

Manage user state across the entire Next.js app:

```javascript
// frontend/context/AuthContext.jsx
'use client'

import { createContext, useContext, useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { apiRequest } from '@/lib/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const router = useRouter()
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(null)
  const [loading, setLoading] = useState(true)

  // Load existing session on initial mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const storedToken = localStorage.getItem('chargebuddy_token')
      const storedUser = localStorage.getItem('chargebuddy_user')

      if (storedToken && storedUser) {
        setToken(storedToken)
        setUser(JSON.parse(storedUser))
      }
    }
    setLoading(false)
  }, [])

  // Login handler (accepts password OR 6-digit Quick PIN)
  const login = async (email, passwordOrPin) => {
    const res = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password: passwordOrPin }),
    })

    const sessionUser = {
      id: res.id,
      email: res.email,
      fullName: res.fullName,
      role: res.role, // e.g. "ROLE_DRIVER", "ROLE_FLEET_MANAGER", "ROLE_HOST"
    }

    localStorage.setItem('chargebuddy_token', res.token)
    localStorage.setItem('chargebuddy_user', JSON.stringify(sessionUser))

    setToken(res.token)
    setUser(sessionUser)

    // Redirect based on backend role
    if (res.role === 'ROLE_DRIVER') router.push('/driver')
    else if (res.role === 'ROLE_FLEET_MANAGER') router.push('/fleet')
    else if (res.role === 'ROLE_HOST') router.push('/driver') // or /host
    else router.push('/driver')

    return res
  }

  // Logout handler (revokes token in Redis blacklist)
  const logout = async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' })
    } catch (err) {
      console.warn('Logout API warning:', err)
    } finally {
      localStorage.removeItem('chargebuddy_token')
      localStorage.removeItem('chargebuddy_user')
      setUser(null)
      setToken(null)
      router.push('/login')
    }
  }

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, isAuthenticated: !!token }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
```

Wrap `frontend/app/layout.jsx` with `<AuthProvider>`:
```javascript
import { AuthProvider } from '@/context/AuthContext'

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  )
}
```

---

### Step 3: Connect `LoginView.jsx` to Real API

In [`frontend/views/LoginView.jsx`](views/LoginView.jsx):
1. Import `useAuth`:
   ```javascript
   import { useAuth } from '@/context/AuthContext'
   ```
2. Replace the simulated `setTimeout` in `handleLogin`:
   ```javascript
   const { login } = useAuth()
   const [errorMessage, setErrorMessage] = useState('')

   const handleLogin = async (e) => {
     e.preventDefault()
     setErrorMessage('')
     setIsSubmitting(true)

     try {
       await login(email, password)
     } catch (err) {
       setErrorMessage(err.message || 'Invalid credentials or PIN')
     } finally {
       setIsSubmitting(false)
     }
   }
   ```
3. Render an error banner above the submit button if `errorMessage` is set:
   ```jsx
   {errorMessage && (
     <div className="p-3 mb-3 text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg">
       {errorMessage}
     </div>
   )}
   ```

---

## 📡 Live Backend Auth API Reference

### 1. Login (`POST /api/v1/auth/login`)
Public endpoint. Authenticates via standard password **OR** 6-digit Quick PIN.

* **Request Body:**
  ```json
  {
    "email": "driver@chargebuddy.in",
    "password": "password123"
  }
  ```
  *(or `"password": "482917"` for Quick PIN)*

* **Success Response (`200 OK`):**
  ```json
  {
    "token": "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJkODQ3...",
    "type": "Bearer",
    "id": "d84714ab-37fa-4b82-aa2c-208b5e60803d",
    "email": "driver@chargebuddy.in",
    "fullName": "Driver Rajesh",
    "role": "ROLE_DRIVER"
  }
  ```

---

### 2. Current User Profile (`GET /api/v1/auth/me`)
Requires `Authorization: Bearer <token>` header. Cached in Redis for lightning-fast response.

* **Success Response (`200 OK`):**
  ```json
  {
    "id": "d84714ab-37fa-4b82-aa2c-208b5e60803d",
    "email": "driver@chargebuddy.in",
    "fullName": "Driver Rajesh",
    "role": "ROLE_DRIVER",
    "phone": "+91 98401 23456",
    "profileImageUrl": null,
    "quickPinEnabled": true
  }
  ```

---

### 3. Logout (`POST /api/v1/auth/logout`)
Requires `Authorization: Bearer <token>` header. Revokes the JWT token in Redis until expiration.

* **Success Response (`200 OK`):**
  ```json
  {
    "message": "User logged out successfully. Token invalidated."
  }
  ```

---

### 4. Register (`POST /api/v1/auth/register`)
Public endpoint. Creates user profile, hashed password, and optionally their initial EV.

* **Request Body:**
  ```json
  {
    "email": "newdriver@example.com",
    "password": "securepassword",
    "fullName": "Arun Kumar",
    "phone": "+91 98765 43210",
    "role": "DRIVER",
    "vehicleModel": "Tata Nexon EV",
    "batteryCapacityKwh": 40.5,
    "connectorType": "CCS_2"
  }
  ```

---

## ⚡ Sprint 2: Real Charger Discovery, Geo-Map & Host Management

> **Status:** ✅ **COMPLETED ON BACKEND & FULLY TESTED** — Ready for Frontend Wiring!

### Objective
Replace static mock chargers in [`views/DriverView.jsx`](views/DriverView.jsx) and [`components/map/OpenStreetMap.jsx`](components/map/OpenStreetMap.jsx) with live geo-spatial queries calculated via the Haversine formula and cached in Redis.

---

### Step 1: Connect `DriverView.jsx` to `/api/v1/chargers/nearby`

In [`frontend/views/DriverView.jsx`](views/DriverView.jsx):
1. Remove `import { mockChargers } from '@/data/mockChargers'`.
2. Fetch live chargers using `apiRequest`:
   ```javascript
   import { useState, useEffect } from 'react'
   import { apiRequest } from '@/lib/api'

   export default function DriverView() {
     const [chargers, setChargers] = useState([])
     const [loading, setLoading] = useState(true)
     const [selectedFilter, setSelectedFilter] = useState('ALL') // 'AVAILABLE', 'CCS_2', 'TYPE_2'

     useEffect(() => {
       fetchNearbyChargers()
     }, [selectedFilter])

     const fetchNearbyChargers = async () => {
       try {
         setLoading(true)
         // Default center: Chennai (13.0827, 80.2707), radius: 25 km
         let query = '/chargers/nearby?lat=13.0827&lng=80.2707&radiusKm=25'
         if (selectedFilter === 'CCS_2' || selectedFilter === 'TYPE_2') {
           query += `&connectorType=${selectedFilter}`
         }

         const res = await apiRequest(query)
         let data = res.data || []
         if (selectedFilter === 'AVAILABLE') {
           data = data.filter((c) => c.status === 'AVAILABLE')
         }
         setChargers(data)
       } catch (err) {
         console.error('Failed to fetch nearby chargers:', err)
       } finally {
         setLoading(false)
       }
     }
     ...
   ```
3. Map over `chargers` dynamically:
   ```jsx
   {chargers.map((charger) => (
     <ChargerCard key={charger.id} charger={charger} />
   ))}
   ```

---

### Step 2: Pass Live Pins to `OpenStreetMap.jsx`

In [`frontend/components/map/OpenStreetMap.jsx`](components/map/OpenStreetMap.jsx):
1. Accept `chargers` as a prop: `<DynamicOpenStreetMap chargers={chargers} />`.
2. Render Leaflet markers with coordinates `[charger.latitude, charger.longitude]`.
3. In the popup, show:
   * **Title**: `charger.title`
   * **Power**: `charger.powerOutputKw + " kW"`
   * **Pricing**: `charger.pricePerKwh ? "₹" + charger.pricePerKwh + "/kWh" : "₹" + charger.pricePerHour + "/hr"`
   * **Distance**: `charger.distanceKm + " km away"`
   * **"Book Slot" Button**: navigates to booking or opens booking modal.

---

### Step 3: Host Charger Management (Host Portal)

For users logged in as `ROLE_HOST`:
1. **Host Dashboard Overview**:
   * Call `GET /api/v1/chargers/host-dashboard` to get `totalChargers`, `activeChargers`, `totalBookings`, and `totalEarnings`.
2. **My Listings**:
   * Call `GET /api/v1/chargers/my-listings` to list all host's chargers with real-time status.
3. **Register New Charger**:
   * `POST /api/v1/chargers`
   * Body payload:
     ```json
     {
       "title": "Adyar Solar Home Hub",
       "address": "24 2nd Main Road, Adyar, Chennai",
       "latitude": 13.0067,
       "longitude": 80.2570,
       "connectorType": "CCS_2",
       "powerOutputKw": 22.0,
       "pricePerKwh": 15.50,
       "pricingModel": "PER_KWH",
       "accessInstructions": "Gate code 4455, parking slot #2",
       "slots": [
         { "dayOfWeek": 1, "startTime": "08:00", "endTime": "22:00" }
       ],
       "quietHours": [
         { "dayOfWeek": 1, "quietStart": "14:00", "quietEnd": "16:00", "reason": "Host family rest" }
       ]
     }
     ```
4. **Update Availability Slots & Quiet Hours**:
   * `PUT /api/v1/chargers/{id}/availability`
   * Body payload: `{ "slots": [...], "quietHours": [...] }`

---

## 📡 Live Backend Chargers API Reference

| Method | Endpoint | Auth Required | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/v1/chargers/nearby` | ❌ No (Public) | Geo-search using SQL Haversine. Params: `lat`, `lng`, `radiusKm`, `connectorType`, `minPowerKw`, `maxPrice`. Cached in Redis (5 min TTL). |
| `GET` | `/api/v1/chargers/{id}` | ❌ No (Public) | Single charger details, operating slots, quiet hours, and optional `distanceKm` if `userLat` & `userLng` passed. |
| `POST` | `/api/v1/chargers` | ✅ Host / Admin | Register new charger listing. Automatically evicts stale Redis geo-cache. |
| `PUT` | `/api/v1/chargers/{id}/availability` | ✅ Host / Admin | Update operating windows and quiet hours. |
| `GET` | `/api/v1/chargers/my-listings` | ✅ Host / Admin | Get all chargers owned by authenticated host. |
| `GET` | `/api/v1/chargers/host-dashboard` | ✅ Host / Admin | Summary metrics (total chargers, active, total bookings, earnings). |

---

## ⚡ Sprint 3: Concurrency-Safe Booking Engine & 6-Digit Handshake Pass

> **Status:** ✅ **COMPLETED END-TO-END** — Live Booking Flow & Host Handshake PIN Verification Active!

### Summary of What Was Delivered
1. **Interactive Driver Booking Flow (`DriverBookingFlow.jsx`):**
   * Live charger lookup with switcher dropdown.
   * Target date selector (Today, Tomorrow, Custom date).
   * Arrival time slot and duration picker (30m to 4h).
   * Quiet hours conflict warning and operating schedule validation.
   * Dynamic energy (kWh) and tariff cost calculator.
   * Double-booking detection backed by backend pessimistic write lock.
2. **Live Digital Ticket Pass (`TicketView.jsx`):**
   * Displays the actual 6-digit handshake PIN with 1-click copy.
   * Dynamic QR code generated with the booking ID & OTP.
   * Live status tracking (`CONFIRMED`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`).
   * One-click reservation cancellation with reason modal.
3. **Host Handshake PIN Check-In Verification:**
   * **Host Overview (`HostOverviewPage.jsx`):** Connected the 6-digit PIN input panel to `POST /api/v1/bookings/verify-otp`. Unlocks the charger relay and starts the session.
   * **Host Booking Details (`HostBookingDetailPage.jsx`):** Real-time PIN handshake verification.
   * **Host Bookings List (`HostBookingsPage.jsx`):** Connected to `GET /api/v1/bookings/host-bookings`.

---

## ⚡ Sprint 4: Live Charging Session & Telemetry Metering

> **Status:** ✅ **COMPLETED END-TO-END** — Live Telemetry Engine, SoC Radial Visualizer & Relay Controls Active!

### Summary of What Was Delivered
1. **Spring Boot Telemetry & Session Management Engine:**
   * [`ChargingSession.java`](../backend/src/main/java/com/chargeshare/session/entity/ChargingSession.java): Configured JPA entity with `@PrePersist` and `@PreUpdate` timestamps, defaults for delivered kWh, initial SoC (22-24%), and `SessionStatus` (`STARTED`, `PAUSED`, `TERMINATED`).
   * [`SessionRepository.java`](../backend/src/main/java/com/chargeshare/session/repository/SessionRepository.java): Query methods for driver, host, and active session lookups with ordering by start time.
   * [`SessionService.java`](../backend/src/main/java/com/chargeshare/session/service/SessionService.java):
     * Real-time telemetry calculations: delivered energy ($\text{kWh}$), CC-CV charging curve tapering above 80% SoC, grid voltage & amperage, battery thermal dissipation, and dynamic tariff cost.
     * `startSessionForBooking(booking)`: Automatically links and engages relay upon 6-digit handshake OTP verification.
     * `stopSession(principal, id)`: Disengages relay, records final kWh delivered, computes final billing amount, and transitions booking to `COMPLETED`.
     * `pauseSession` and `resumeSession`: Relay toggles.
   * [`SessionController.java`](../backend/src/main/java/com/chargeshare/session/controller/SessionController.java):
     * `GET /api/v1/sessions/active` (supports optional `?bookingId=...`)
     * `GET /api/v1/sessions/{id}`
     * `POST /api/v1/sessions/start/{bookingId}`
     * `POST /api/v1/sessions/{id}/stop`
     * `POST /api/v1/sessions/{id}/pause`
     * `POST /api/v1/sessions/{id}/resume`
2. **Interactive Driver Telemetry Dashboard (`LiveSessionDashboard.jsx`):**
   * SVG Radial Battery Gauge with glowing emerald gradient, live SoC percentage, and 80% fast-charge target marker.
   * Real-time 4-card telemetry grid: Delivered Energy ($\text{kWh}$), Active Power ($\text{kW}$), Accrued Bill ($\text{₹}$), and Elapsed Duration ($\text{HH:MM:SS}$).
   * Secondary indicators: Grid Voltage ($230\text{V} / 400\text{V}$), Current Draw ($\text{A}$), Pack Temperature ($32^\circ\text{C}$), and Transparent Tariff.
   * Pause / Resume relay control.
   * "Stop Session & Settle" modal with breakdown, leading directly to Step 5 (UPI Payment).
   * Host and station access card with phone call link and 6-digit handshake PIN.
3. **Sequential Driver Flow Integration:**
   * Step 3 ([`TicketView.jsx`](views/TicketView.jsx)): "Open Live Telemetry" navigates to `/driver/live-session?bookingId=...`.
   * Step 4 ([`DriverSectionView.jsx`](views/DriverSectionView.jsx)): Wires `<LiveSessionDashboard />`.
   * Step 5 ([`DriverSectionView.jsx`](views/DriverSectionView.jsx)): Dynamically receives final session kWh and amount in the UPI payment screen.
4. **Host Portal Stop Session Integration:**
   * Connected the "Stop Session" button in [`HostBookingDetailPage.jsx`](components/host/HostBookingDetailPage.jsx) to `POST /api/v1/sessions/{id}/stop`.

---

## ⚡ Sprint 5: Razorpay UPI Payment Flow & Host Wallet Settlement

> **Status:** ✅ **COMPLETED END-TO-END** — NPCI BharatQR Engine, 95% Host Payout & Verified Invoicing Active!

### Summary of What Was Delivered
1. **Payment & Settlement Backend Architecture:**
   * [`PaymentRecord.java`](../backend/src/main/java/com/chargeshare/payment/entity/PaymentRecord.java): Audited entity with `@PrePersist` and `@PreUpdate`, precision `Decimal(10,2)` amounts, `PaymentMethod` (`UPI_QR`, `NETBANKING`, `WALLET`), and `PaymentStatus` (`CREATED`, `AUTHORIZED`, `CAPTURED`, `FAILED`).
   * [`PaymentRepository.java`](../backend/src/main/java/com/chargeshare/payment/repository/PaymentRepository.java): Query lookups by session, booking, host ID, and order reference.
   * [`PaymentService.java`](../backend/src/main/java/com/chargeshare/payment/service/PaymentService.java):
     * Standard NPCI UPI URI generator (`upi://pay?pa=...&pn=...&mc=5541&tid=...&am=...&cu=INR`).
     * Real-time calculation of energy cost, platform service fee ($5\%$), and GST ($18\%$ on service fee).
     * Instant Host Wallet Credit: Automatically adds 95% net energy sales directly to `user.walletBalance`.
     * Booking & Session Completion: Updates booking status to `COMPLETED` and locks the transaction ledger.
     * Host Wallet & Settlement Summary: Aggregates lifetime earnings and transaction ledger for host payout management.
   * [`PaymentController.java`](../backend/src/main/java/com/chargeshare/payment/controller/PaymentController.java):
     * `POST /api/v1/payments/initiate` — Generates order & UPI BharatQR payload.
     * `POST /api/v1/payments/verify` — Captures payment, closes session, and credits host wallet.
     * `GET /api/v1/payments/session/{sessionId}` — Tax receipt / invoice lookup.
     * `GET /api/v1/payments/wallet` — Host wallet balance & settlements history.
2. **Interactive Driver Payment Experience (`DriverPaymentView.jsx`):**
   * High-contrast BharatQR SVG visualizer with live payment amount and station branding.
   * Beneficiary UPI ID (VPA) with 1-click clipboard copy.
   * 1-Tap UPI app intent triggers (Google Pay, PhonePe, Paytm).
   * Itemized transparent bill breakdown (Energy Consumed, Platform Fee, GST, Total Payable).
   * "I Have Completed UPI Payment" authorization trigger with loading state.
3. **Official Printable Tax Invoice & Receipt:**
   * Generated upon verification with official transaction reference (e.g. `pay_UPI_...`).
   * Itemized breakdown of kWh, host share, and taxes.
   * 1-Click "Save / Print Tax Invoice" button.
   * Direct route to Step 6: Highway Corridor Trip Route Planner (`/driver/trip-planner`).
4. **Host Portal Wallet & Earnings Integration:**
   * [`HostEarningsPage.jsx`](components/host/HostEarningsPage.jsx): Connected to `GET /api/v1/payments/wallet` to dynamically display the host's real wallet balance and settled charging sessions.

---

### Sprint 6: Highway Corridor Trip Route Planner & Waypoint Reservation Engine (COMPLETED ✅)
1. **Highway Corridor Trip Planning Backend Architecture (`com.chargeshare.trip`):**
   * [`TripWaypointDTO.java`](../backend/src/main/java/com/chargeshare/trip/dto/TripWaypointDTO.java), [`CorridorRouteDTO.java`](../backend/src/main/java/com/chargeshare/trip/dto/CorridorRouteDTO.java), [`TripPlanRequestDTO.java`](../backend/src/main/java/com/chargeshare/trip/dto/TripPlanRequestDTO.java), [`TripPlanResponseDTO.java`](../backend/src/main/java/com/chargeshare/trip/dto/TripPlanResponseDTO.java):
     * Standardized models for highway routes, intermediate fast chargers, elevation profiles, arrival SoC predictions, and exact map coordinate routing (`originLatitude`, `originLongitude`, `destinationLatitude`, `destinationLongitude`).
   * [`TripService.java`](../backend/src/main/java/com/chargeshare/trip/service/TripService.java):
     * Pre-configured major EV corridors: Chennai → Bengaluru (NH 48, 348 km, +920m elevation), Chennai → Pondicherry (Scenic ECR, 155 km), Chennai → Coimbatore (NH 544 via Salem, 505 km).
     * Mathematical consumption model: simulates battery depletion per hop ($140\text{ Wh/km}$ baseline, customizable capacity).
     * Dynamic custom origin & destination corridor builder with multi-hop waypoint interpolation and reverse corridor calculations.
     * Haversine road distance calculation with $1.25\times$ highway circuity factor and dynamic intermediate charger coordinates.
     * Dynamic lookahead stop scheduling: automatically plans fast-charging stops whenever arrival SoC drops below safety threshold (15%).
     * Fast-charge duration calculation up to 80% SoC factoring CC-CV tapering curve and charger power ratings.
   * [`TripController.java`](../backend/src/main/java/com/chargeshare/trip/controller/TripController.java):
     * `GET /api/v1/trips/corridors` — Returns available highway corridor route templates.
     * `GET /api/v1/trips/corridors/{id}` — Returns specific corridor details.
     * `POST /api/v1/trips/plan` — Dynamically simulates battery depletion and plans waypoint stops for custom vehicle, coordinates & SoC parameters.
   * [`TripServiceUnitTest.java`](../backend/src/test/java/com/chargeshare/trip/service/TripServiceUnitTest.java):
     * Unit tests verifying corridor templates, custom origin/destination routes, exact map coordinate routing, battery depletion calculations, and automatic stop scheduling (6/6 tests passing).
2. **Interactive Route Map & Map Selection Experience (`TripRoutePlannerMap.jsx`):**
   * **Direct Map Pin Selection:** Users can click anywhere on the Leaflet map to set their Source / Origin (Green Pin) and Destination (Amber Pin).
   * **Pulsing Interactive HUD Banner:** Floating on-map guidance showing "Step 1: Click map for Source" → "Step 2: Click map for Destination" → "Route Plotted".
   * **Draggable Pins & Real-Time Sync:** Dragging origin or destination pins dynamically updates coordinates, addresses, and recalculates the entire route + battery depletion on the fly.
   * **Quick EV Hubs Bar:** 1-Click shortcuts for 16 South Indian hubs (Chennai, Bengaluru, Coimbatore, Madurai, Trichy, Salem, Pondicherry, etc.) that drop pins and pan the map instantly.
   * **Interactive Fast Charging Stops (`⚡`):** Highway waypoint pins with popups showing arrival SoC, charging minutes, kW power, and pricing.
   * **GPS Current Location:** 1-Click browser geolocation detection to drop Origin at driver's live location.
3. **Trip Planner View Integration (`TripPlannerView.jsx`):**
   * **Unified Control Strip:** Green Source card, Amber Destination card, Swap button, and live distance/drive duration pill.
   * **Bidirectional Input Sync:** Typing city names or clicking quick hubs automatically updates map markers; clicking/dragging map markers updates input fields.
   * **Popular Corridors Presets:** 1-Click buttons to load NH 48, ECR, or NH 544.
   * **EV Specs & Battery Controls:** Preset vehicle models (Tata Nexon EV, MG ZS EV, BYD Atto 3, Mahindra XUV400) + Starting SoC slider (30% to 100%) with live range estimation.
   * **Real-time Dual Engine:** Instant 60fps client-side simulation + debounced Backend API sync (`POST /api/v1/trips/plan`).
   * **Key Metrics Summary Card:** Highlights Total Distance, Total Travel Time, Total Charging Minutes, Final Arrival SoC, and Estimated Charging Cost with smart highway advice.
   * **Interactive Waypoint Timeline:**
     * Origin, waypoint nodes, and destination with elevation & distance progression.
     * Dynamic Arrival SoC color badges (Green $\ge 25\%$, Amber $15\% - 24\%$, Red $< 15\%$).
     * Scheduled Fast Charging stops highlighted with charge duration, power output, and estimated cost.
     * **1-Click "Reserve Waypoint Slot"** button routing directly to `/driver/book?chargerId=${wp.chargerId}&title=...`.
4. **Driver Workflow Sequential Navigation:**
   * Fully integrated into [`DriverSectionView.jsx`](views/DriverSectionView.jsx) at `/driver/trip-planner`.
   * Action buttons connecting Step 5 UPI Payment (`/driver/payment`) with Step 7 Reviews & Impact (`/driver/impact`).

---

## ⏳ Upcoming Sprints (Next Roadmap)

* ⚪ **Sprint 7: Reviews, Ratings & Green Environmental Impact Engine** — End-to-end driver review submissions, host ratings, and green metrics calculation (kWh delivered, $CO_2$ saved, tree equivalents) at `/driver/impact`.
* ⚪ **Sprint 8: Commercial Fleet Logistics & Dispatcher Operations** — Real-time delivery fleet monitoring, low SoC alerts, and depot rerouting.
