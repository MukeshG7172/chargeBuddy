'use client'

import { useRouter } from 'next/navigation'
import { Bell, Search } from 'lucide-react'
import Brand from '@/components/common/Brand'
import { fleetTabs } from '@/data/navItems'

export default function FleetHeader({ activeTab = '/fleet' }) {
  const router = useRouter()

  return (
    <header className="fleet-header">
      <Brand />
      <div className="fleet-tabs">
        {fleetTabs.map((tab) => (
          <button
            key={tab.path}
            className={activeTab === tab.path ? 'active' : ''}
            onClick={() => router.push(tab.path)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div className="fleet-tools">
        <div className="search-pill">
          <Search size={15} />
          Search van, driver or route
        </div>
        <span>EN | த</span>
        <button
          className="top-icon"
          onClick={() => router.push('/help')}
          aria-label="Open notifications"
          style={{ border: 0, background: 'none', color: '#fff', cursor: 'pointer' }}
        >
          <Bell size={18} />
        </button>
        <button
          className="avatar avatar-button"
          onClick={() => router.push('/profile')}
          aria-label="Open profile"
        >
          RK
        </button>
      </div>
    </header>
  )
}

