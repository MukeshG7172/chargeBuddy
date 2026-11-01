'use client'

import { useState, useMemo } from 'react'
import dynamic from 'next/dynamic'
import { useRouter } from 'next/navigation'
import {
  Search,
  Zap,
  MapPin,
  Clock,
  Star,
  ShieldCheck,
  CheckCircle2,
  SlidersHorizontal,
  Navigation,
  ArrowRight,
  BatteryCharging,
  Layers,
  Sparkles,
  ChevronRight,
  Radio,
  Filter,
  Check,
  X,
} from 'lucide-react'
import { mockChargers } from '@/data/mockChargers'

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
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedFilter, setSelectedFilter] = useState('all')
  const [selectedChargerId, setSelectedChargerId] = useState(mockChargers[0].id)
  const [sortBy, setSortBy] = useState('distance')

  // Filter and search logic
  const filteredChargers = useMemo(() => {
    let result = mockChargers.filter((ch) => {
      // Search matching
      const matchesSearch =
        ch.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        ch.place.toLowerCase().includes(searchQuery.toLowerCase()) ||
        ch.type.toLowerCase().includes(searchQuery.toLowerCase()) ||
        ch.power.toLowerCase().includes(searchQuery.toLowerCase())

      if (!matchesSearch) return false

      // Category filter matching
      if (selectedFilter === 'available') return ch.status === 'Available'
      if (selectedFilter === 'fast') return parseFloat(ch.power) >= 7.4
      if (selectedFilter === 'dc') return ch.type.toLowerCase().includes('dc')
      if (selectedFilter === 'type2') return ch.type.toLowerCase().includes('type 2')
      if (selectedFilter === 'verified') return ch.verifiedHost === true

      return true
    })

    // Sorting
    result.sort((a, b) => {
      if (sortBy === 'price') {
        const pA = parseFloat(a.price.replace('₹', ''))
        const pB = parseFloat(b.price.replace('₹', ''))
        return pA - pB
      }
      if (sortBy === 'power') {
        const powA = parseFloat(a.power)
        const powB = parseFloat(b.power)
        return powB - powA
      }
      // default distance
      const distA = parseFloat(a.distance) || 0
      const distB = parseFloat(b.distance) || 0
      return distA - distB
    })

    return result
  }, [searchQuery, selectedFilter, sortBy])

  const selectedCharger =
    mockChargers.find((c) => c.id === selectedChargerId) || mockChargers[0]

  return (
    <div className="driver-web-container">
      {/* 1. Header Toolbar Strip */}
      <div className="driver-web-header">
        <div className="header-titles">
          <div className="flex-align gap-2">
            <span className="hero-eyebrow driver">GRID MAP SEARCH</span>
            <span className="live-status-chip">
              <span className="live-status-dot" />
              12 Online in Chennai
            </span>
          </div>
          <h1>Explore Community EV Chargers</h1>
          <p>
            Find, filter, and instantly reserve verified residential wallboxes and commercial hubs
            across Chennai with real-time grid pricing.
          </p>
        </div>

        {/* Live Grid Status Card */}
        <div className="tneb-grid-card">
          <div className="tneb-grid-header">
            <Radio size={14} className="text-green animate-pulse" />
            <strong>Chennai TNEB Grid: Normal</strong>
          </div>
          <p className="tneb-grid-desc">Solar Surplus Active · Off-Peak Discount -15% Applied</p>
        </div>
      </div>

      {/* 2. Search & Filter Bar */}
      <div className="driver-filter-toolbar">
        {/* Search input */}
        <div className="driver-search-box">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            placeholder="Search by area, road, or socket type (e.g. Anna Nagar, Type 2, Fast DC)…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              className="clear-search-btn"
              onClick={() => setSearchQuery('')}
              type="button"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Filter Pills */}
        <div className="driver-filter-pills">
          <button
            className={`filter-pill ${selectedFilter === 'all' ? 'active' : ''}`}
            onClick={() => setSelectedFilter('all')}
            type="button"
          >
            All Chargers
          </button>
          <button
            className={`filter-pill ${selectedFilter === 'available' ? 'active' : ''}`}
            onClick={() => setSelectedFilter('available')}
            type="button"
          >
            <span className="dot green" />
            Available Now
          </button>
          <button
            className={`filter-pill ${selectedFilter === 'fast' ? 'active' : ''}`}
            onClick={() => setSelectedFilter('fast')}
            type="button"
          >
            <Zap size={12} />
            Fast AC (≥ 7.4 kW)
          </button>
          <button
            className={`filter-pill ${selectedFilter === 'dc' ? 'active' : ''}`}
            onClick={() => setSelectedFilter('dc')}
            type="button"
          >
            Fast DC (≥ 50 kW)
          </button>
          <button
            className={`filter-pill ${selectedFilter === 'verified' ? 'active' : ''}`}
            onClick={() => setSelectedFilter('verified')}
            type="button"
          >
            <ShieldCheck size={12} />
            Verified Hosts
          </button>
        </div>

        {/* Sort selector */}
        <div className="driver-sort-box">
          <SlidersHorizontal size={14} />
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="distance">Sort: Nearest First</option>
            <option value="price">Sort: Lowest Tariff</option>
            <option value="power">Sort: Highest Power</option>
          </select>
        </div>
      </div>

      {/* 3. Main Split-Screen Dashboard */}
      <div className="driver-split-layout">
        {/* Left Column: Charger Directory List */}
        <aside className="driver-explorer-col">
          <div className="explorer-list-header">
            <h3>Nearest Chargers</h3>
            <span className="count-badge">{filteredChargers.length} results</span>
          </div>

          <div className="chargers-scroll-feed">
            {filteredChargers.length === 0 ? (
              <div className="no-results-box">
                <p>No chargers matching &quot;{searchQuery}&quot;</p>
                <button
                  className="btn-small-gold"
                  onClick={() => {
                    setSearchQuery('')
                    setSelectedFilter('all')
                  }}
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              filteredChargers.map((ch) => {
                const isSelected = ch.id === selectedChargerId
                const isAvailable = ch.status === 'Available'

                return (
                  <div
                    key={ch.id}
                    className={`driver-card-web ${isSelected ? 'selected' : ''}`}
                    onClick={() => setSelectedChargerId(ch.id)}
                  >
                    <div className="card-top-row">
                      <div className="title-area">
                        <h4>{ch.name}</h4>
                        <p className="card-place">
                          <MapPin size={12} />
                          <span>{ch.place}</span>
                        </p>
                      </div>
                      <div className="card-meta-right">
                        <span className="distance-chip">{ch.distance}</span>
                        <span className="rating-chip">★ {ch.rating}</span>
                      </div>
                    </div>

                    <div className="card-spec-tags">
                      <span className="spec-badge power">
                        <Zap size={11} />
                        {ch.power}
                      </span>
                      <span className="spec-badge type">{ch.type}</span>
                      {ch.verifiedHost && (
                        <span className="spec-badge verified">
                          <ShieldCheck size={11} />
                          Verified Host
                        </span>
                      )}
                    </div>

                    <div className="card-status-pricing-row">
                      <div className="price-block">
                        <strong className="tariff-rate">{ch.price}</strong>
                        <span className="tariff-unit">/ kWh</span>
                      </div>
                      <span
                        className={`status-chip ${isAvailable ? 'available' : 'busy'}`}
                      >
                        <span className={`status-dot ${isAvailable ? 'green' : 'amber'}`} />
                        {ch.time}
                      </span>
                    </div>

                    <div className="card-quick-actions">
                      <button
                        className="btn-card-book"
                        onClick={(e) => {
                          e.stopPropagation()
                          router.push('/driver/charger-details')
                        }}
                      >
                        <span>Instant Book</span>
                        <ArrowRight size={13} />
                      </button>
                      <button
                        className="btn-card-details"
                        onClick={(e) => {
                          e.stopPropagation()
                          router.push('/driver/charger-details')
                        }}
                      >
                        Details
                      </button>
                      <button
                        className="btn-card-nav"
                        title="Start navigation"
                        onClick={(e) => {
                          e.stopPropagation()
                          router.push('/driver/trip-planner')
                        }}
                      >
                        <Navigation size={13} />
                      </button>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </aside>

        {/* Right Column: Interactive Map Canvas */}
        <main className="driver-map-col">
          <div className="map-canvas-container">
            <DynamicOpenStreetMap fleet={false} />

            {/* Floating Selected Charger Quick Preview Bar */}
            {selectedCharger && (
              <div className="map-floating-preview-card">
                <div className="preview-left">
                  <div className="preview-icon">
                    <Zap size={18} />
                  </div>
                  <div>
                    <strong>{selectedCharger.name}</strong>
                    <p className="preview-sub">
                      {selectedCharger.type} · {selectedCharger.power} · {selectedCharger.distance}
                    </p>
                  </div>
                </div>

                <div className="preview-right">
                  <div className="preview-price-box">
                    <strong>{selectedCharger.price}</strong>
                    <small>/kWh</small>
                  </div>
                  <button
                    className="btn-preview-reserve"
                    onClick={() => router.push('/driver/charger-details')}
                  >
                    <span>Instant Book</span>
                    <ArrowRight size={13} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}
