'use client'

import { useState, useMemo, useEffect } from 'react'
import dynamic from 'next/dynamic'
import { useRouter } from 'next/navigation'
import {
  Search,
  Zap,
  SlidersHorizontal,
  ChevronDown,
  LogOut,
  HelpCircle,
  X,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react'
import { mockChargers, getMergedChargers } from '@/data/mockChargers'
import { useAuth } from '@/context/AuthContext'
import { apiGet } from '@/lib/api'
import VerificationModal from '@/components/auth/VerificationModal'

function mapBackendCharger(dto) {
  const isCCS2 = dto.connectorType === 'CCS_2'
  const isType2 = dto.connectorType === 'TYPE_2'
  const typeLabel = isCCS2 ? 'CCS2 Fast DC' : isType2 ? 'Type 2 AC' : (dto.connectorType || 'Type 2 AC')
  const priceVal = dto.pricePerKwh != null
    ? `₹${Number(dto.pricePerKwh).toFixed(2)}`
    : dto.pricePerHour != null
    ? `₹${Number(dto.pricePerHour).toFixed(2)}`
    : '₹12.50'
  const distVal = dto.distanceKm != null ? `${Number(dto.distanceKm).toFixed(1)} km` : '1.2 km'
  const isAvail = dto.status === 'AVAILABLE'

  return {
    id: dto.id,
    name: dto.title || 'Private EV Charger',
    place: dto.address || 'Chennai, Tamil Nadu',
    type: typeLabel,
    power: `${dto.powerOutputKw || 7.4} kW`,
    price: priceVal,
    status: isAvail ? 'Available' : 'Busy',
    color: isAvail ? 'green' : 'brown',
    time: isAvail ? 'Available now · 45m to 80%' : 'In use · Available in 18 min',
    rating: '4.8',
    distance: distVal,
    lat: dto.latitude || 13.0850,
    lng: dto.longitude || 80.2101,
    verifiedHost: true,
    raw: dto,
  }
}

const DynamicOpenStreetMap = dynamic(() => import('@/components/map/OpenStreetMap'), {
  ssr: false,
  loading: () => (
    <div
      style={{
        height: '100%',
        minHeight: '620px',
        background: '#e8e4dc',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#6b625c',
        fontSize: '13px',
        fontWeight: 'bold',
      }}
    >
      Loading OpenStreetMap Interactive Grid…
    </div>
  ),
})

export default function DriverView() {
  const router = useRouter()
  const { user, logout, getInitials } = useAuth()
  const [searchQuery, setSearchQuery] = useState('Anna Nagar, Chennai')
  const [activeQuickFilter, setActiveQuickFilter] = useState('available')
  const [chargersList, setChargersList] = useState(mockChargers)
  const [selectedChargerId, setSelectedChargerId] = useState('c1')
  const [sortBy, setSortBy] = useState('distance')
  const [showLanguageToggle, setShowLanguageToggle] = useState(false)
  const [showProfileMenu, setShowProfileMenu] = useState(false)
  const [loadingChargers, setLoadingChargers] = useState(false)
  const [showVerifyModal, setShowVerifyModal] = useState(false)

  // Fetch live chargers from backend API with fallback to local chargers
  useEffect(() => {
    let isMounted = true
    if (typeof window !== 'undefined') {
      try {
        const local = getMergedChargers()
        if (local && local.length > 0) setChargersList(local)
      } catch {}
    }
    async function loadLiveChargers() {
      try {
        setLoadingChargers(true)
        const res = await apiGet('/chargers/nearby?lat=13.0850&lng=80.2101&radiusKm=25')
        if (isMounted && res && res.data && Array.isArray(res.data) && res.data.length > 0) {
          const mapped = res.data.map(mapBackendCharger)
          setChargersList(mapped)
          if (mapped[0]) {
            setSelectedChargerId(mapped[0].id)
          }
        }
      } catch (err) {
        console.warn('Backend chargers endpoint unreachable, using local fallback:', err.message)
      } finally {
        if (isMounted) setLoadingChargers(false)
      }
    }
    loadLiveChargers()
    return () => { isMounted = false }
  }, [])

  // Filter logic
  const filteredChargers = useMemo(() => {
    let list = chargersList.filter((ch) => {
      // Search text
      if (searchQuery && searchQuery.trim() !== 'Anna Nagar, Chennai') {
        const query = searchQuery.toLowerCase()
        const matches =
          ch.name.toLowerCase().includes(query) ||
          ch.place.toLowerCase().includes(query) ||
          ch.type.toLowerCase().includes(query)
        if (!matches) return false
      }

      // Quick filter
      if (activeQuickFilter === 'available') return ch.status === 'Available'
      if (activeQuickFilter === 'type2') return ch.type.toLowerCase().includes('type 2')
      if (activeQuickFilter === 'under15') {
        const priceNum = parseFloat(String(ch.price).replace(/[^0-9.]/g, ''))
        return !isNaN(priceNum) && priceNum <= 15
      }
      return true
    })

    // Sorting
    list.sort((a, b) => {
      if (sortBy === 'price') {
        const pa = parseFloat(String(a.price).replace(/[^0-9.]/g, '')) || 0
        const pb = parseFloat(String(b.price).replace(/[^0-9.]/g, '')) || 0
        return pa - pb
      }
      const da = parseFloat(String(a.distance).replace(/[^0-9.]/g, '')) || 0
      const db = parseFloat(String(b.distance).replace(/[^0-9.]/g, '')) || 0
      return da - db
    })

    return list
  }, [chargersList, searchQuery, activeQuickFilter, sortBy])

  const handleQuickFilterToggle = (filterKey) => {
    setActiveQuickFilter((prev) => (prev === filterKey ? 'all' : filterKey))
  }

  const navigateTo = (path) => {
    router.push(path)
  }

  return (
    <div className="cb-driver-app-container">
      {/* ── 1. TOP NAVBAR (MATCHING REFERENCE DESIGN) ────────────── */}
      <header className="cb-driver-topbar">
        <div className="cb-topbar-left">
          {/* Logo */}
          <div
            className="cb-brand-link"
            onClick={() => navigateTo('/driver')}
            role="button"
            tabIndex={0}
          >
            <span className="cb-brand-badge">
              <Zap size={16} fill="#351c15" color="#351c15" />
            </span>
            <span className="cb-brand-title">ChargeBuddy</span>
          </div>

          {/* Navigation Links */}
          <nav className="cb-topbar-nav" aria-label="Driver Navigation">
            <button
              type="button"
              className="cb-nav-item is-active"
              onClick={() => navigateTo('/driver')}
            >
              Find chargers
            </button>
            <button
              type="button"
              className="cb-nav-item"
              onClick={() => navigateTo('/driver/trip-planner')}
            >
              Trips
            </button>
            <button
              type="button"
              className="cb-nav-item"
              onClick={() => navigateTo('/booking')}
            >
              Bookings
            </button>
            <button
              type="button"
              className="cb-nav-item"
              onClick={() => navigateTo('/driver/impact')}
            >
              Impact
            </button>
          </nav>
        </div>

        {/* Right Actions */}
        <div className="cb-topbar-right">
          {/* Language Switcher */}
          <button
            type="button"
            className="cb-lang-btn"
            onClick={() => setShowLanguageToggle(!showLanguageToggle)}
            title="Switch language"
          >
            EN | தமிழ்
          </button>

          {/* Help */}
          <button
            type="button"
            className="cb-help-btn"
            onClick={() => navigateTo('/help')}
          >
            Help
          </button>

          {/* Profile Circle Avatar */}
          <div className="cb-avatar-wrapper">
            <button
              type="button"
              className="cb-user-avatar"
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              title={`User menu (${user?.fullName || 'Ravi Kumar'})`}
            >
              {user?.fullName ? getInitials(user.fullName) : 'RK'}
            </button>

            {/* Profile / Role Switch Dropdown */}
            {showProfileMenu && (
              <div className="cb-avatar-dropdown">
                <div className="cb-dropdown-header">
                  <strong>{user?.fullName || 'Ravi Kumar'}</strong>
                  <small>{user?.email || 'driver@chargebuddy.in'}</small>
                  {user?.role && <span className="cb-user-role-badge">{user.role}</span>}
                </div>
                <div className="cb-dropdown-divider" />
                <button
                  type="button"
                  className="cb-dropdown-item"
                  onClick={() => navigateTo('/host')}
                >
                  Switch to Host Portal
                </button>
                <button
                  type="button"
                  className="cb-dropdown-item"
                  onClick={() => navigateTo('/fleet')}
                >
                  Switch to Fleet Manager
                </button>
                <button
                  type="button"
                  className="cb-dropdown-item"
                  onClick={() => navigateTo('/admin')}
                >
                  Switch to Admin Console
                </button>
                <div className="cb-dropdown-divider" />
                <button
                  type="button"
                  className="cb-dropdown-item text-danger"
                  onClick={() => {
                    logout()
                    navigateTo('/login')
                  }}
                >
                  <LogOut size={13} />
                  <span>Log out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Verification Alert Banner */}
      {user && user.isVerified === false && (
        <div
          style={{
            background: '#fffbeb',
            borderBottom: '1px solid #fde68a',
            padding: '10px 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <AlertTriangle size={18} color="#d97706" style={{ flexShrink: 0 }} />
            <span style={{ fontSize: '13px', color: '#92400e' }}>
              <strong>Account Verification Required:</strong> Please verify your Email and Mobile Phone Number to unlock booking charging stations.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowVerifyModal(true)}
            style={{
              background: '#ffb500',
              color: '#241a00',
              border: 'none',
              padding: '6px 14px',
              borderRadius: '8px',
              fontSize: '12px',
              fontWeight: '700',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            Verify Account Now
          </button>
        </div>
      )}

      {/* ── 2. MAIN SPLIT LAYOUT ─────────────────────────────────── */}
      <div className="cb-driver-main-split">
        {/* Left Explorer Sidebar */}
        <aside className="cb-driver-sidebar">
          {/* Search Box */}
          <div className="cb-search-input-box">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search area, road, or charger…"
              className="cb-search-field"
            />
            {searchQuery && (
              <button
                type="button"
                className="cb-clear-input-btn"
                onClick={() => setSearchQuery('')}
                title="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* 4 Quick Filter Buttons (2x2 Grid) */}
          <div className="cb-quick-filters-grid">
            <button
              type="button"
              className={`cb-filter-box-btn ${activeQuickFilter === 'available' ? 'is-active' : ''}`}
              onClick={() => handleQuickFilterToggle('available')}
            >
              <span className="cb-btn-title">Available now</span>
            </button>
            <button
              type="button"
              className={`cb-filter-box-btn ${activeQuickFilter === 'type2' ? 'is-active' : ''}`}
              onClick={() => handleQuickFilterToggle('type2')}
            >
              <span className="cb-btn-title">Type 2</span>
            </button>
            <button
              type="button"
              className={`cb-filter-box-btn ${activeQuickFilter === 'under15' ? 'is-active' : ''}`}
              onClick={() => handleQuickFilterToggle('under15')}
            >
              <span className="cb-btn-title">Under ₹15</span>
            </button>
            <button
              type="button"
              className={`cb-filter-box-btn ${activeQuickFilter === 'all' ? 'is-active' : ''}`}
              onClick={() => handleQuickFilterToggle('all')}
            >
              <span className="cb-btn-title">More filters</span>
            </button>
          </div>

          {/* Count and Sort Bar */}
          <div className="cb-feed-header-bar">
            <span className="cb-results-count">
              {filteredChargers.length} charger{filteredChargers.length === 1 ? '' : 's'} nearby
              {loadingChargers ? ' · Syncing…' : ''}
            </span>
            <button
              type="button"
              className="cb-sort-btn"
              onClick={() => setSortBy((prev) => (prev === 'distance' ? 'price' : 'distance'))}
            >
              <span>{sortBy === 'price' ? 'Lowest tariff' : 'Nearest first'}</span>
              <ChevronDown size={13} />
            </button>
          </div>

          {/* Chargers List Feed */}
          <div className="cb-charger-cards-feed">
            {filteredChargers.map((charger) => {
              const isSelected = charger.id === selectedChargerId
              const isBusy = charger.status === 'Busy'

              return (
                <div
                  key={charger.id}
                  className={`cb-charger-card ${isSelected ? 'is-selected' : ''}`}
                  onClick={() => setSelectedChargerId(charger.id)}
                >
                  {/* Title & Distance */}
                  <div className="cb-card-header-row">
                    <h3 className="cb-card-title">{charger.name}</h3>
                    <span className="cb-card-distance">{charger.distance}</span>
                  </div>

                  {/* Subtitle (Location, Power, Socket Type) */}
                  <div className="cb-card-subtitle">
                    {charger.place.split(',')[0]} · {charger.power} · {charger.type.replace(' AC', '').replace(' Fast DC', '')}
                    {charger.verifiedHost && ' · Verified'}
                  </div>

                  {/* Status & Price Row */}
                  <div className="cb-card-status-price-row">
                    <div className="cb-card-status">
                      <span className={`cb-status-dot ${isBusy ? 'orange' : 'green'}`} />
                      <span className={isBusy ? 'text-busy' : 'text-available'}>
                        {isBusy
                          ? 'In use, free in 18 min'
                          : charger.id === 'c2'
                          ? 'Free until 9:00 PM'
                          : 'Available now'}
                      </span>
                    </div>
                    <div className="cb-card-tariff">
                      <strong>{charger.price}</strong>
                      <span className="cb-tariff-unit">/kWh</span>
                    </div>
                  </div>

                  {/* If Selected: EV Telemetry Estimate & Action Buttons */}
                  {isSelected && (
                    <div className="cb-selected-card-details">
                      {/* Telemetry Estimation Line */}
                      <div className="cb-telemetry-estimate-bar">
                        Your Nexon EV, 20% to 80%: about 2 h 45 min, ₹226
                      </div>

                      {/* Action Buttons */}
                      <div className="cb-card-actions-row">
                        <button
                          type="button"
                          className="cb-btn-book-slot"
                          onClick={(e) => {
                            e.stopPropagation()
                            if (user && user.isVerified === false) {
                              setShowVerifyModal(true)
                              return
                            }
                            navigateTo(`/driver/book?chargerId=${charger.id}`)
                          }}
                        >
                          Book a slot
                        </button>
                        <button
                          type="button"
                          className="cb-btn-details"
                          onClick={(e) => {
                            e.stopPropagation()
                            navigateTo(`/driver/charger-details?chargerId=${charger.id}`)
                          }}
                        >
                          Details
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </aside>

        {/* Right Map Pane (Hosting OpenStreetMap) */}
        <section className="cb-driver-map-pane" aria-label="OpenStreetMap Interactive View">
          <DynamicOpenStreetMap
            fleet={false}
            chargers={filteredChargers}
            selectedId={selectedChargerId}
            onSelectCharger={(id) => setSelectedChargerId(id)}
          />
        </section>
      </div>

      <VerificationModal
        isOpen={showVerifyModal}
        onClose={() => setShowVerifyModal(false)}
      />
    </div>
  )
}
