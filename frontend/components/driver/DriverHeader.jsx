'use client'

import { useState } from 'react'
import Link from 'next/link'
import { PlugZap, UserRound } from 'lucide-react'

const NAV_LINKS = [
  { href: '/driver', label: 'Explore Map' },
  { href: '/driver/bookings', label: 'My Bookings' },
  { href: '/driver/trip-planner', label: 'Trip Planner' },
  { href: '/driver/impact', label: 'Impact' },
]

export default function DriverHeader({ user, onLogout, active = '/driver' }) {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <header className="relative z-20 flex h-16 shrink-0 items-center justify-between bg-[#F6FAFF]/80 px-4 shadow-[0_1px_8px_rgba(0,0,0,0.04)] backdrop-blur-[24px] md:px-12">
      <Link href="/driver" className="flex items-center gap-3 text-[#141D23] no-underline">
        <PlugZap size={24} className="text-[#006E2A]" aria-hidden="true" />
        <span className="text-[17px] font-semibold">ChargeBuddy</span>
      </Link>

      <nav aria-label="Driver" className="hidden items-center gap-6 md:flex">
        {NAV_LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            aria-current={link.href === active ? 'page' : undefined}
            className={`rounded-[8px] px-2 py-1 text-[14px] no-underline ${
              link.href === active ? 'bg-[#1B1B1D] text-white' : 'text-[#47464A] hover:text-[#141D23]'
            }`}
          >
            {link.label}
          </Link>
        ))}
      </nav>

      <div className="relative">
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          aria-expanded={menuOpen}
          aria-label="User menu"
          className="flex size-8 items-center justify-center rounded-full bg-black text-white"
        >
          <UserRound size={16} aria-hidden="true" />
        </button>

        {menuOpen && (
          <div className="absolute top-11 right-0 flex w-56 flex-col rounded-[12px] bg-white p-2 shadow-[0_8px_32px_rgba(15,15,17,0.12)]">
            <div className="border-0 border-b border-solid border-[#E6EFF8] px-3 py-2">
              <p className="truncate text-[13px] font-semibold text-[#141D23]">{user?.fullName || 'Driver'}</p>
              <p className="truncate text-[12px] text-[#47464A]">{user?.email}</p>
            </div>
            {NAV_LINKS.slice(1).map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-[8px] px-3 py-2 text-[13px] text-[#141D23] no-underline hover:bg-[#ECF5FE] md:hidden"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/help"
              className="rounded-[8px] px-3 py-2 text-[13px] text-[#141D23] no-underline hover:bg-[#ECF5FE]"
            >
              Help
            </Link>
            <button
              type="button"
              onClick={onLogout}
              className="rounded-[8px] px-3 py-2 text-left text-[13px] text-[#BA1A1A] hover:bg-[#FFDAD6]/40"
            >
              Log out
            </button>
          </div>
        )}
      </div>
    </header>
  )
}
