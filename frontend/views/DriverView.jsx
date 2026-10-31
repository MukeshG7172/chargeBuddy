'use client'

import dynamic from 'next/dynamic'
import { useRouter } from 'next/navigation'
import { Bell, Filter } from 'lucide-react'
import Brand from '@/components/common/Brand'
import Pill from '@/components/common/Pill'
import ChargerCard from '@/components/driver/ChargerCard'
import BottomNav from '@/components/driver/BottomNav'
import { mockChargers } from '@/data/mockChargers'

const DynamicOpenStreetMap = dynamic(() => import('@/components/map/OpenStreetMap'), {
  ssr: false,
  loading: () => (
    <div
      style={{
        height: '100%',
        minHeight: '380px',
        background: '#e8e4dc',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#6b625c',
        fontSize: '11px',
        fontWeight: 'bold',
      }}
    >
      Loading OpenStreetMap…
    </div>
  ),
})

export default function DriverView() {
  const router = useRouter()

  return (
    <section className="mobile-layout">
      <header className="mobile-header">
        <Brand />
        <div className="header-actions">
          <span>
            EN <small>த</small>
          </span>
          <button
            className="top-icon"
            onClick={() => router.push('/help')}
            aria-label="Open notifications"
            style={{ border: 0, background: 'none', color: '#fff', cursor: 'pointer' }}
          >
            <Bell size={18} />
          </button>
        </div>
      </header>

      <div className="mobile-map">
        <DynamicOpenStreetMap fleet={false} />
      </div>

      <div className="mobile-sheet">
        <div className="grabber" />
        <div className="sheet-heading">
          <div>
            <h2>
              12 chargers <span>near you</span>
            </h2>
            <p>Updated just now · Chennai</p>
          </div>
          <button
            className="icon-button"
            onClick={() => router.push('/driver?filter=available')}
            aria-label="Filter chargers"
          >
            <Filter size={17} />
          </button>
        </div>

        <div className="pill-row">
          <Pill active>Available now</Pill>
          <Pill>Connector</Pill>
          <Pill>Price</Pill>
        </div>

        {mockChargers.map((charger) => (
          <ChargerCard key={charger.name} charger={charger} />
        ))}
      </div>

      <BottomNav active="Home" />
    </section>
  )
}

