'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Bell, ChevronDown, UserRound } from 'lucide-react'
import { STATUS_META } from './dashboardData'

const NAV_LINKS = [
  { href: '/host', label: 'Overview' },
  { href: '/host/bookings', label: 'Sessions' },
  { href: '/host/chargers', label: 'Chargers' },
  { href: '/host/earnings', label: 'Earnings' },
  { href: '/host/chargers/setup', label: 'Setup & Quiet Hours' },
  { href: '/host/profile', label: 'Settings' },
]

const MENU_LINKS = [
  { href: '/host/checkin', label: 'Driver check-in' },
  { href: '/host/reviews', label: 'Reviews' },
  { href: '/host/disputes', label: 'Disputes' },
  { href: '/host/verification', label: 'Verification' },
  { href: '/host/chargers/new', label: 'Add charger' },
  { href: '/help', label: 'Help Center' },
]

const KYC_LABEL = {
  APPROVED: 'Verified Host',
  PENDING: 'KYC In Review',
  REJECTED: 'KYC Rejected',
  NOT_SUBMITTED: 'KYC Required',
}

const menuItem =
  'block w-full rounded-[8px] px-3 py-2 text-left text-[13px] text-[#141D23] no-underline hover:bg-[#ECF5FE]'

export function HostHeader({
  user,
  onLogout,
  kycStatus,
  chargers = [],
  charger,
  onSelectCharger,
  alerts,
  activeHref = '/host',
}) {
  const [openMenu, setOpenMenu] = useState(null) // 'charger' | 'alerts' | 'profile'
  const toggle = (name) => setOpenMenu((current) => (current === name ? null : name))
  const status = STATUS_META[charger?.status]

  return (
    <header className="sticky top-0 z-30 bg-white/80 shadow-[0_1px_8px_rgba(0,0,0,0.04)] backdrop-blur-[24px]">
      {openMenu && (
        <button
          type="button"
          aria-label="Close menu"
          onClick={() => setOpenMenu(null)}
          className="fixed inset-0 h-screen w-screen cursor-default"
        />
      )}
      <div className="relative mx-auto flex min-h-16 w-full max-w-[1280px] flex-wrap items-center gap-x-8 px-4">
        <Link href="/host" className="flex h-16 items-center gap-2.5 text-[#141D23] no-underline">
          <span className="text-[22px] font-semibold tracking-[-0.3px] text-black">ChargeBuddy</span>
          <span className="rounded-full bg-[#5CFD80] px-2.5 py-1 text-[12px] font-medium text-[#00732C]">
            Host Portal
          </span>
        </Link>

        <nav aria-label="Host" className="order-last flex w-full gap-1 overflow-x-auto pb-2 md:order-none md:w-auto md:pb-0">
          {NAV_LINKS.map((link) => {
            const active = link.href === activeHref
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className={`rounded-[8px] px-2.5 py-1.5 text-[14px] whitespace-nowrap no-underline ${
                  active ? 'bg-[#E0E9F2] font-semibold text-[#141D23]' : 'text-[#47464A] hover:bg-[#ECF5FE]'
                }`}
              >
                {link.label}
              </Link>
            )
          })}
        </nav>

        <div className="ml-auto flex items-center gap-3">
          {charger && (
            <div className="relative">
              <button
                type="button"
                onClick={() => toggle('charger')}
                aria-expanded={openMenu === 'charger'}
                title={charger.title}
                className="flex h-6 items-center gap-2 rounded-full bg-[#ECF5FE] px-2.5 text-[12px] text-[#141D23] shadow-[0_1px_4px_rgba(0,0,0,0.04)]"
              >
                <span className={`size-2 rounded-full ${status?.dot || 'bg-[#47464A]'}`} />
                <span>Charger: {charger.status}</span>
                {chargers.length > 1 && <ChevronDown size={12} aria-hidden="true" />}
              </button>
              {openMenu === 'charger' && (
                <div className="absolute top-9 right-0 w-64 rounded-[12px] bg-white p-2 shadow-[0_8px_32px_rgba(15,15,17,0.12)]">
                  {chargers.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        onSelectCharger(c.id)
                        setOpenMenu(null)
                      }}
                      className={`${menuItem} ${c.id === charger.id ? 'bg-[#ECF5FE]' : ''}`}
                    >
                      <span className="block truncate font-semibold">{c.title}</span>
                      <span className="text-[12px] text-[#47464A]">
                        {c.powerOutputKw} kW · {c.status}
                      </span>
                    </button>
                  ))}
                  <Link href="/host/chargers/new" className={`${menuItem} font-semibold text-[#006E2A]`}>
                    + Add charger
                  </Link>
                </div>
              )}
            </div>
          )}

          {alerts && (
          <div className="relative">
            <button
              type="button"
              onClick={() => toggle('alerts')}
              aria-expanded={openMenu === 'alerts'}
              aria-label={`Notifications (${alerts.length})`}
              className="relative flex size-8 items-center justify-center rounded-full text-[#47464A] hover:bg-[#ECF5FE]"
            >
              <Bell size={18} aria-hidden="true" />
              {alerts.length > 0 && <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-[#006E2A]" />}
            </button>
            {openMenu === 'alerts' && (
              <div className="absolute top-11 right-0 w-72 rounded-[12px] bg-white p-2 shadow-[0_8px_32px_rgba(15,15,17,0.12)]">
                {alerts.length === 0 ? (
                  <p className="px-3 py-2 text-[13px] text-[#47464A]">No driver arrivals waiting.</p>
                ) : (
                  alerts.map((alert) => (
                    <Link key={alert.id} href={`/host/bookings/${alert.id}`} className={menuItem}>
                      <span className="block font-semibold">{alert.title}</span>
                      <span className="text-[12px] text-[#47464A]">{alert.detail}</span>
                    </Link>
                  ))
                )}
              </div>
            )}
          </div>
          )}

          <div className="relative">
            <button
              type="button"
              onClick={() => toggle('profile')}
              aria-expanded={openMenu === 'profile'}
              aria-label="User menu"
              className="flex size-8 items-center justify-center rounded-full bg-black text-white"
            >
              <UserRound size={16} aria-hidden="true" />
            </button>
            {openMenu === 'profile' && (
              <div className="absolute top-11 right-0 w-56 rounded-[12px] bg-white p-2 shadow-[0_8px_32px_rgba(15,15,17,0.12)]">
                <div className="border-0 border-b border-solid border-[#E6EFF8] px-3 py-2">
                  <p className="truncate text-[13px] font-semibold">{user?.fullName || user?.name || 'Host'}</p>
                  <p className="truncate text-[12px] text-[#47464A]">{user?.email}</p>
                  <p className="mt-1 text-[12px] font-semibold text-[#006E2A]">{KYC_LABEL[kycStatus] || kycStatus || ''}</p>
                </div>
                {MENU_LINKS.map((link) => (
                  <Link key={link.href} href={link.href} className={menuItem}>
                    {link.label}
                  </Link>
                ))}
                <button type="button" onClick={onLogout} className={`${menuItem} text-[#BA1A1A]`}>
                  Log out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}

export function HostFooter() {
  return (
    <footer className="mt-auto bg-white shadow-[0_-1px_6px_rgba(0,0,0,0.02)]">
      <div className="mx-auto flex min-h-16 w-full max-w-[1280px] flex-wrap items-center justify-between gap-2 px-4 text-[14px] text-[#47464A]">
        <p>© {new Date().getFullYear()} ChargeBuddy Ecosystem. All rights reserved.</p>
        <div className="flex gap-5">
          {/* Terms and Privacy pages do not exist yet. */}
          <span>Terms</span>
          <span>Privacy</span>
          <Link href="/help" className="text-[#47464A] no-underline hover:text-[#141D23]">
            Support
          </Link>
        </div>
      </div>
    </footer>
  )
}
