'use client'

import { MapPin, Navigation, CalendarDays, UserRound } from 'lucide-react'
import { useRouter, usePathname } from 'next/navigation'

export default function BottomNav({ active = 'Home' }) {
  const router = useRouter()
  const pathname = usePathname()

  return (
    <nav className="bottom-nav">
      <a
        className={active === 'Home' || pathname === '/driver' ? 'selected' : ''}
        onClick={() => router.push('/driver')}
        role="button"
        tabIndex={0}
      >
        <MapPin size={17} />
        Home
      </a>
      <a
        className={active === 'Trips' || pathname.startsWith('/driver/nav') ? 'selected' : ''}
        onClick={() => router.push('/driver/navigation')}
        role="button"
        tabIndex={0}
      >
        <Navigation size={17} />
        Trips
      </a>
      <a
        className={active === 'Bookings' || pathname.startsWith('/booking') ? 'selected' : ''}
        onClick={() => router.push('/booking')}
        role="button"
        tabIndex={0}
      >
        <CalendarDays size={17} />
        Bookings
      </a>
      <a
        className={active === 'Profile' || pathname.startsWith('/profile') ? 'selected' : ''}
        onClick={() => router.push('/profile')}
        role="button"
        tabIndex={0}
      >
        <UserRound size={17} />
        Profile
      </a>
    </nav>
  )
}

