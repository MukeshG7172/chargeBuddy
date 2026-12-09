'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  FileCheck,
  Users,
  Zap,
  CalendarCheck,
  AlertOctagon,
  CreditCard,
  BarChart3,
  Settings,
  CircleHelp,
  History,
  LogOut,
  Menu,
  X,
  PlugZap,
  Bell,
  ChevronDown,
  ShieldCheck,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { apiGet } from '@/lib/api'
import { fontVars } from '@/components/common/fonts'
import { AuditBadgeToast } from '@/components/admin/adminShared'

export const ADMIN_SIDEBAR_ITEMS = [
  { key: 'overview', label: 'Overview', path: '/admin', icon: LayoutDashboard, group: 'Command' },
  { key: 'analytics', label: 'Analytics', path: '/admin/analytics', icon: BarChart3, group: 'Command' },
  { key: 'verifications', label: 'Verifications', path: '/admin/verifications', icon: FileCheck, badgeKey: 'pendingVerifications', group: 'Operations' },
  { key: 'users', label: 'Users', path: '/admin/users', icon: Users, group: 'Operations' },
  { key: 'chargers', label: 'Chargers', path: '/admin/chargers', icon: Zap, group: 'Operations' },
  { key: 'bookings', label: 'Bookings', path: '/admin/bookings', icon: CalendarCheck, group: 'Operations' },
  { key: 'disputes', label: 'Disputes', path: '/admin/disputes', icon: AlertOctagon, badgeKey: 'openDisputes', isDanger: true, group: 'Operations' },
  { key: 'payments', label: 'Payments', path: '/admin/payments', icon: CreditCard, badgeKey: 'failedPayments', isDanger: true, group: 'Finance & System' },
  { key: 'settings', label: 'Settings', path: '/admin/settings', icon: Settings, group: 'Finance & System' },
  { key: 'audit', label: 'Audit log', path: '/admin/audit', icon: History, group: 'Finance & System' },
]

const SIDEBAR_GROUPS = ['Command', 'Operations', 'Finance & System']

function getInitials(name) {
  const parts = String(name || 'Admin').trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'AD'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export default function AdminLayout({
  children,
  activeSection = 'overview',
  toast,
  setToast,
}) {
  const router = useRouter()
  const pathname = usePathname() || '/admin'
  const { user, logout } = useAuth()

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [queues, setQueues] = useState({
    pendingVerifications: 0,
    openDisputes: 0,
    failedPayments: 0,
  })

  const fetchQueues = useCallback(async () => {
    try {
      const res = await apiGet('/admin/overview?period=7_DAYS')
      if (res?.data?.queues) {
        setQueues(res.data.queues)
      }
    } catch {
      // Keep quiet on background badge refresh
    }
  }, [])

  useEffect(() => {
    fetchQueues()
  }, [fetchQueues, pathname, toast])

  useEffect(() => {
    setMobileMenuOpen(false)
    setUserMenuOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => {
      if (setToast) setToast(null)
    }, 5500)
    return () => clearTimeout(timer)
  }, [toast, setToast])

  const handleLogout = async () => {
    if (logout) await logout()
    router.push('/login')
  }

  const totalAlerts =
    (queues.pendingVerifications || 0) +
    (queues.openDisputes || 0) +
    (queues.failedPayments || 0)

  const urgentRoute =
    queues.openDisputes > 0
      ? '/admin/disputes'
      : queues.pendingVerifications > 0
      ? '/admin/verifications'
      : queues.failedPayments > 0
      ? '/admin/payments'
      : '/admin/audit'

  const renderSidebarLinks = () => (
    <nav aria-label="Admin navigation" className="flex flex-col gap-5">
      {SIDEBAR_GROUPS.map((group) => {
        const items = ADMIN_SIDEBAR_ITEMS.filter((item) => item.group === group)
        return (
          <div key={group} className="flex flex-col gap-1">
            <p className="m-0 px-3 pb-1 text-[10px] font-bold tracking-[0.08em] text-[#64748B] uppercase">
              {group}
            </p>
            {items.map((item) => {
              const isCurrent =
                item.path === '/admin'
                  ? pathname === '/admin'
                  : pathname === item.path || pathname.startsWith(item.path + '/')
              const badgeCount = item.badgeKey ? queues[item.badgeKey] || 0 : 0
              const Icon = item.icon

              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => router.push(item.path)}
                  className={`flex h-10 w-full items-center justify-between rounded-[12px] border-0 px-3 text-left text-[13px] transition-all duration-150 ${
                    isCurrent
                      ? 'bg-[#0F0F11] font-semibold text-white shadow-[0_6px_16px_rgba(15,15,17,0.14)]'
                      : 'bg-transparent font-medium text-[#47464A] hover:bg-[#ECF5FE] hover:text-[#141D23]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon
                      size={16}
                      className={isCurrent ? 'text-[#5CFD80]' : 'text-[#47464A]'}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.label}</span>
                  </span>

                  {badgeCount > 0 && (
                    <span
                      className={`ml-2 inline-flex min-w-[20px] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${
                        item.isDanger
                          ? isCurrent
                            ? 'bg-[#BA1A1A] text-white'
                            : 'bg-[#FFDAD6] text-[#BA1A1A]'
                          : isCurrent
                          ? 'bg-[#5CFD80] text-[#00732C]'
                          : 'bg-[#E8F8EE] text-[#006E2A]'
                      }`}
                    >
                      {badgeCount}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        )
      })}
    </nav>
  )

  return (
    <div className={`admin-ui flex min-h-screen flex-col bg-[#F6FAFF] text-[#141D23] ${fontVars}`}>
      {userMenuOpen && (
        <button
          type="button"
          aria-label="Close profile menu"
          onClick={() => setUserMenuOpen(false)}
          className="fixed inset-0 z-30 h-screen w-screen cursor-default border-0 bg-transparent"
        />
      )}

      {/* Frosted Sticky ChargeBuddy Header */}
      <header className="sticky top-0 z-40 flex h-16 shrink-0 items-center justify-between border-b border-[#E6EFF8] bg-white/85 px-4 shadow-[0_1px_8px_rgba(0,0,0,0.04)] backdrop-blur-[24px] sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open admin menu"
            className="flex size-9 items-center justify-center rounded-full border border-[#DBE4ED] bg-white text-[#141D23] transition-colors hover:bg-[#ECF5FE] lg:hidden"
          >
            <Menu size={18} />
          </button>

          <button
            type="button"
            onClick={() => router.push('/admin')}
            className="flex items-center gap-2.5 border-0 bg-transparent p-0 text-left"
          >
            <span className="flex size-8 items-center justify-center rounded-[10px] bg-[#0F0F11] text-[#5CFD80] shadow-[0_4px_10px_rgba(15,15,17,0.14)]">
              <PlugZap size={17} aria-hidden="true" />
            </span>
            <span className="text-[19px] font-bold tracking-[-0.03em] text-[#0F0F11]">
              ChargeBuddy
            </span>
          </button>

          <span className="hidden items-center gap-1.5 rounded-full bg-[#5CFD80] px-2.5 py-1 text-[11px] font-bold tracking-[-0.01em] text-[#00732C] sm:inline-flex">
            <ShieldCheck size={13} aria-hidden="true" />
            Admin Console
          </span>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3">
          {/* Quick Queue Status Pill */}
          <button
            type="button"
            onClick={() => router.push(urgentRoute)}
            className={`hidden items-center gap-2 rounded-full border px-3 py-1.5 text-[12px] font-semibold transition-colors md:inline-flex ${
              totalAlerts > 0
                ? 'border-[#F59E0B]/35 bg-[#FEF3C7]/60 text-[#92400E] hover:bg-[#FEF3C7]'
                : 'border-[#DBE4ED] bg-[#ECF5FE]/80 text-[#006E2A] hover:bg-[#E8F8EE]'
            }`}
          >
            <span
              className={`size-2 rounded-full ${
                totalAlerts > 0 ? 'animate-pulse bg-[#F59E0B]' : 'bg-[#00C853]'
              }`}
            />
            <span>
              {totalAlerts > 0
                ? `${totalAlerts} queue item${totalAlerts === 1 ? '' : 's'} need review`
                : 'All queues healthy'}
            </span>
          </button>

          {/* Live queue bell */}
          <button
            type="button"
            onClick={() => router.push(urgentRoute)}
            title="View active operational queues"
            className="relative flex size-9 items-center justify-center rounded-full border border-[#DBE4ED] bg-white text-[#141D23] transition-colors hover:bg-[#ECF5FE]"
          >
            <Bell size={16} />
            {totalAlerts > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex size-4 items-center justify-center rounded-full bg-[#00C853] text-[10px] font-bold text-[#0F0F11] ring-2 ring-white">
                {totalAlerts > 9 ? '9+' : totalAlerts}
              </span>
            )}
          </button>

          {/* Profile Menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setUserMenuOpen((v) => !v)}
              aria-expanded={userMenuOpen}
              aria-label="Administrator menu"
              className="flex items-center gap-2 rounded-full border border-[#E6EFF8] bg-[#F6FAFF] py-1 pr-2.5 pl-1 transition-colors hover:border-[#DBE4ED] hover:bg-[#ECF5FE]"
            >
              <span className="flex size-7 items-center justify-center rounded-full bg-[#0F0F11] text-[11px] font-bold text-[#5CFD80]">
                {getInitials(user?.fullName)}
              </span>
              <span className="hidden text-[13px] font-semibold text-[#141D23] sm:inline">
                {user?.fullName || 'Admin'}
              </span>
              <ChevronDown size={14} className="text-[#47464A]" aria-hidden="true" />
            </button>

            {userMenuOpen && (
              <div className="absolute top-11 right-0 z-50 flex w-64 flex-col rounded-[16px] border border-[#E6EFF8] bg-white p-2 shadow-[0_14px_36px_rgba(15,15,17,0.14)]">
                <div className="border-b border-[#E6EFF8] px-3 py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="m-0 truncate text-[13px] font-bold text-[#141D23]">
                      {user?.fullName || 'Administrator'}
                    </p>
                    <span className="rounded-full bg-[#E8F8EE] px-2 py-0.5 text-[10px] font-bold text-[#006E2A]">
                      ADMIN
                    </span>
                  </div>
                  <p className="mt-0.5 mb-0 truncate text-[12px] text-[#47464A]">
                    {user?.email || 'admin@chargebuddy.in'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => router.push('/admin')}
                  className="mt-1 flex w-full items-center gap-2.5 rounded-[10px] border-0 bg-transparent px-3 py-2 text-left text-[13px] font-medium text-[#141D23] hover:bg-[#ECF5FE]"
                >
                  <LayoutDashboard size={15} className="text-[#006E2A]" />
                  <span>Command Overview</span>
                </button>
                <button
                  type="button"
                  onClick={() => router.push('/admin/settings')}
                  className="flex w-full items-center gap-2.5 rounded-[10px] border-0 bg-transparent px-3 py-2 text-left text-[13px] font-medium text-[#141D23] hover:bg-[#ECF5FE]"
                >
                  <Settings size={15} className="text-[#47464A]" />
                  <span>System Settings</span>
                </button>
                <button
                  type="button"
                  onClick={() => router.push('/help')}
                  className="flex w-full items-center gap-2.5 rounded-[10px] border-0 bg-transparent px-3 py-2 text-left text-[13px] font-medium text-[#141D23] hover:bg-[#ECF5FE]"
                >
                  <CircleHelp size={15} className="text-[#47464A]" />
                  <span>Help Center</span>
                </button>
                <div className="my-1 border-t border-[#E6EFF8]" />
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2.5 rounded-[10px] border-0 bg-transparent px-3 py-2 text-left text-[13px] font-semibold text-[#BA1A1A] hover:bg-[#FFDAD6]/45"
                >
                  <LogOut size={15} />
                  <span>Log out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Responsive Shell: Desktop Sticky Sidebar + Content */}
      <div className="mx-auto flex w-full max-w-[1440px] flex-1">
        {/* Desktop Sidebar */}
        <aside className="hidden w-68 shrink-0 border-r border-[#E6EFF8] bg-white/80 px-3.5 py-5 backdrop-blur-xs lg:block">
          <div className="sticky top-20 flex flex-col gap-5">
            <div className="rounded-[14px] border border-[#DBE4ED]/80 bg-gradient-to-br from-[#E8F8EE]/80 via-[#ECF5FE] to-white p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold tracking-[0.08em] text-[#47464A] uppercase">
                  Governance Pulse
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#006E2A] shadow-2xs">
                  <span className="size-1.5 rounded-full bg-[#00C853]" />
                  Live
                </span>
              </div>
              <div className="mt-2.5 grid grid-cols-3 gap-1.5 text-center">
                <button
                  type="button"
                  onClick={() => router.push('/admin/verifications')}
                  className="rounded-[10px] border border-[#E6EFF8] bg-white px-1.5 py-1.5 transition-colors hover:border-[#00C853]/40"
                >
                  <span className="block text-[14px] font-bold text-[#141D23] tabular-nums">
                    {queues.pendingVerifications ?? 0}
                  </span>
                  <span className="block text-[10px] font-medium text-[#47464A]">KYC</span>
                </button>
                <button
                  type="button"
                  onClick={() => router.push('/admin/disputes')}
                  className="rounded-[10px] border border-[#E6EFF8] bg-white px-1.5 py-1.5 transition-colors hover:border-[#BA1A1A]/40"
                >
                  <span className={`block text-[14px] font-bold tabular-nums ${(queues.openDisputes || 0) > 0 ? 'text-[#BA1A1A]' : 'text-[#141D23]'}`}>
                    {queues.openDisputes ?? 0}
                  </span>
                  <span className="block text-[10px] font-medium text-[#47464A]">Disputes</span>
                </button>
                <button
                  type="button"
                  onClick={() => router.push('/admin/payments')}
                  className="rounded-[10px] border border-[#E6EFF8] bg-white px-1.5 py-1.5 transition-colors hover:border-[#00C853]/40"
                >
                  <span className={`block text-[14px] font-bold tabular-nums ${(queues.failedPayments || 0) > 0 ? 'text-[#BA1A1A]' : 'text-[#141D23]'}`}>
                    {queues.failedPayments ?? 0}
                  </span>
                  <span className="block text-[10px] font-medium text-[#47464A]">Alerts</span>
                </button>
              </div>
            </div>

            {renderSidebarLinks()}
          </div>
        </aside>

        {/* Mobile / Tablet Slide-Over Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-[#0F0F11]/50 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className="relative z-10 flex h-full w-76 max-w-[85vw] flex-col bg-white p-4 shadow-2xl">
              <div className="mb-4 flex items-center justify-between border-b border-[#E6EFF8] pb-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-8 items-center justify-center rounded-[10px] bg-[#0F0F11] text-[#5CFD80]">
                    <PlugZap size={16} />
                  </span>
                  <div>
                    <span className="block text-[15px] font-bold text-[#141D23]">ChargeBuddy</span>
                    <span className="block text-[11px] font-semibold text-[#006E2A]">Admin Console</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close admin menu"
                  className="flex size-8 items-center justify-center rounded-full border border-[#DBE4ED] bg-white text-[#47464A]"
                >
                  <X size={16} />
                </button>
              </div>
              <div className="admin-scroll flex-1 overflow-y-auto pr-1">{renderSidebarLinks()}</div>
              <button
                type="button"
                onClick={handleLogout}
                className="mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-full border border-[#BA1A1A]/20 bg-[#FFDAD6]/45 text-[13px] font-semibold text-[#BA1A1A]"
              >
                <LogOut size={15} />
                <span>Sign out</span>
              </button>
            </aside>
          </div>
        )}

        {/* Active Workspace Content */}
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
          {children}
        </main>
      </div>

      {/* Footer matching ChargeBuddy ecosystem */}
      <footer className="mt-auto border-t border-[#E6EFF8] bg-white/90">
        <div className="mx-auto flex min-h-14 w-full max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 text-[12px] text-[#47464A] sm:px-6 lg:px-8">
          <p className="m-0">
            © {new Date().getFullYear()} ChargeBuddy Ecosystem • Network Governance Console
          </p>
          <div className="flex items-center gap-4 font-medium">
            <button
              type="button"
              onClick={() => router.push('/admin/audit')}
              className="border-0 bg-transparent p-0 text-[12px] text-[#47464A] hover:text-[#006E2A]"
            >
              Audit Ledger
            </button>
            <button
              type="button"
              onClick={() => router.push('/admin/settings')}
              className="border-0 bg-transparent p-0 text-[12px] text-[#47464A] hover:text-[#006E2A]"
            >
              System Settings
            </button>
            <button
              type="button"
              onClick={() => router.push('/help')}
              className="border-0 bg-transparent p-0 text-[12px] text-[#47464A] hover:text-[#006E2A]"
            >
              Support
            </button>
          </div>
        </div>
      </footer>

      <AuditBadgeToast
        toast={toast}
        onDismiss={() => {
          if (setToast) setToast(null)
        }}
      />
    </div>
  )
}
