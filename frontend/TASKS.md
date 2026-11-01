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
    "connectorType": "CCS2"
  }
  ```

---

## ⏳ Upcoming Sprints (Updated as Backend Modules are Built)

* 🟡 **Sprint 2: Charger Discovery & Live Map** *(Backend in progress)* — Nearby chargers via Haversine distance, connector type filters, and interactive Leaflet map pins.
* ⚪ **Sprint 3: Concurrency-Safe Booking Engine** — Pessimistic lock reservation, 6-digit handshake OTP pass, and ticket cancellation.
* ⚪ **Sprint 4: Commercial Fleet Logistics** — Real-time delivery EV monitoring, battery SoC alerts, and depot rerouting.
* ⚪ **Sprint 5: Host Portal** — Charger listing management, earnings dashboard, and driver OTP check-in.
* ⚪ **Sprint 6: Highway Trip Route Planner** — Multi-stop corridor routing and "I need X% by Time T" deadline calculator.
