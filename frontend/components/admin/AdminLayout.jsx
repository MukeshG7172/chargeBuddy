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
  UserRound,
  LogOut,
  Menu,
  X,
  PlugZap,
  Bell,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { apiGet } from '@/lib/api'
import { AuditBadgeToast } from '@/components/admin/adminShared'

export const ADMIN_SIDEBAR_ITEMS = [
  { key: 'overview', label: 'Overview', path: '/admin', icon: LayoutDashboard },
  { key: 'verifications', label: 'Verifications', path: '/admin/verifications', icon: FileCheck, badgeKey: 'pendingVerifications' },
  { key: 'users', label: 'Users', path: '/admin/users', icon: Users },
  { key: 'chargers', label: 'Chargers', path: '/admin/chargers', icon: Zap },
  { key: 'bookings', label: 'Bookings', path: '/admin/bookings', icon: CalendarCheck },
  { key: 'disputes', label: 'Disputes', path: '/admin/disputes', icon: AlertOctagon, badgeKey: 'openDisputes', isDanger: true },
  { key: 'payments', label: 'Payments', path: '/admin/payments', icon: CreditCard, badgeKey: 'failedPayments', isDanger: true },
  { key: 'analytics', label: 'Analytics', path: '/admin/analytics', icon: BarChart3 },
  { key: 'settings', label: 'Settings', path: '/admin/settings', icon: Settings },
  { key: 'audit', label: 'Audit log', path: '/admin/audit', icon: History },
]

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
  }, [fetchQueues, pathname])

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

  const renderSidebarLinks = () => (
    <nav aria-label="Admin navigation" className="flex flex-col gap-1">
      {ADMIN_SIDEBAR_ITEMS.map((item) => {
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
            className={`flex h-10 w-full items-center justify-between rounded-[10px] border-0 px-3 text-left text-[13px] transition-colors ${
              isCurrent
                ? 'bg-[#1B1B1D] font-semibold text-white shadow-[0_4px_12px_rgba(15,15,17,0.12)]'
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
                    ? 'bg-[#00C853] text-[#141D23]'
                    : 'bg-[#E8F8EE] text-[#006E2A]'
                }`}
              >
                {badgeCount}
              </span>
            )}
          </button>
        )
      })}
    </nav>
  )

  return (
    <div className="admin-ui flex min-h-screen flex-col bg-[#F6FAFF] text-[#141D23]">
      {/* Sticky Figma Topbar */}
      <header className="sticky top-0 z-40 flex h-16 shrink-0 items-center justify-between border-b border-[#E6EFF8] bg-[#F6FAFF]/90 px-4 shadow-[0_1px_8px_rgba(0,0,0,0.04)] backdrop-blur-[24px] sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open admin menu"
            className="flex size-9 items-center justify-center rounded-[10px] border border-[#DBE4ED] bg-white text-[#141D23] hover:bg-[#ECF5FE] lg:hidden"
          >
            <Menu size={18} />
          </button>

          <button
            type="button"
            onClick={() => router.push('/admin')}
            className="flex items-center gap-2.5 border-0 bg-transparent p-0 text-left"
          >
            <PlugZap size={24} className="text-[#006E2A]" aria-hidden="true" />
            <span className="text-[17px] font-semibold tracking-[-0.02em] text-[#141D23]">
              ChargeBuddy
            </span>
          </button>

          <span className="hidden items-center gap-1.5 rounded-full bg-[#ECF5FE] px-3 py-1 text-[12px] font-semibold text-[#006E2A] sm:inline-flex">
            <span className="size-2 rounded-full bg-[#00C853]" />
            Admin Console
          </span>
        </div>

        <div className="flex items-center gap-3">
          {/* Live queue pill */}
          <button
            type="button"
            onClick={() =>
              router.push(
                queues.openDisputes > 0
                  ? '/admin/disputes'
                  : queues.pendingVerifications > 0
                  ? '/admin/verifications'
                  : '/admin/audit'
              )
            }
            title="View active operational queues"
            className="relative flex size-9 items-center justify-center rounded-full border border-[#DBE4ED] bg-white text-[#141D23] transition-colors hover:bg-[#ECF5FE]"
          >
            <Bell size={16} />
            {totalAlerts > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex size-4 items-center justify-center rounded-full bg-[#00C853] text-[10px] font-bold text-[#141D23]">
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
              className="flex items-center gap-2 rounded-full border-0 bg-transparent p-0"
            >
              <span className="flex size-8 items-center justify-center rounded-full bg-black text-white">
                <UserRound size={16} aria-hidden="true" />
              </span>
              <span className="hidden text-[13px] font-semibold text-[#141D23] md:inline">
                {user?.fullName || 'Admin'}
              </span>
            </button>

            {userMenuOpen && (
              <div className="absolute top-11 right-0 z-50 flex w-60 flex-col rounded-[14px] border border-[#E6EFF8] bg-white p-2 shadow-[0_12px_32px_rgba(15,15,17,0.14)]">
                <div className="border-b border-[#E6EFF8] px-3 py-2.5">
                  <p className="m-0 truncate text-[13px] font-semibold text-[#141D23]">
                    {user?.fullName || 'Administrator'}
                  </p>
                  <p className="mt-0.5 mb-0 truncate text-[12px] text-[#47464A]">
                    {user?.email || 'admin@chargebuddy.in'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => router.push('/admin/settings')}
                  className="mt-1 flex w-full items-center gap-2 rounded-[8px] border-0 bg-transparent px-3 py-2 text-left text-[13px] text-[#141D23] hover:bg-[#ECF5FE]"
                >
                  <Settings size={15} className="text-[#47464A]" />
                  <span>System Settings</span>
                </button>
                <button
                  type="button"
                  onClick={() => router.push('/help')}
                  className="flex w-full items-center gap-2 rounded-[8px] border-0 bg-transparent px-3 py-2 text-left text-[13px] text-[#141D23] hover:bg-[#ECF5FE]"
                >
                  <CircleHelp size={15} className="text-[#47464A]" />
                  <span>Help Center</span>
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2 rounded-[8px] border-0 bg-transparent px-3 py-2 text-left text-[13px] font-medium text-[#BA1A1A] hover:bg-[#FFDAD6]/40"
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
        <aside className="hidden w-64 shrink-0 border-r border-[#E6EFF8] bg-white/80 px-3 py-5 lg:block">
          <div className="sticky top-20 flex flex-col gap-5">
            <div className="rounded-[12px] bg-[#ECF5FE] px-3.5 py-3">
              <p className="m-0 text-[10px] font-semibold tracking-[0.06em] text-[#47464A] uppercase">
                Network Governance
              </p>
              <p className="mt-1 mb-0 flex items-center gap-1.5 text-[12px] font-semibold text-[#006E2A]">
                <span className="size-2 rounded-full bg-[#00C853]" />
                Audit Trail Active
              </p>
            </div>
            {renderSidebarLinks()}
          </div>
        </aside>

        {/* Mobile / Tablet Slide-Over Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-[#141D23]/45 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col bg-white p-4 shadow-2xl">
              <div className="mb-4 flex items-center justify-between border-b border-[#E6EFF8] pb-3">
                <div className="flex items-center gap-2">
                  <PlugZap size={20} className="text-[#006E2A]" />
                  <span className="text-[16px] font-bold text-[#141D23]">Admin Menu</span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close admin menu"
                  className="flex size-8 items-center justify-center rounded-[8px] border border-[#DBE4ED] bg-white text-[#47464A]"
                >
                  <X size={16} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto">{renderSidebarLinks()}</div>
              <button
                type="button"
                onClick={handleLogout}
                className="mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-[10px] border border-[#BA1A1A]/20 bg-[#FFDAD6]/40 text-[13px] font-semibold text-[#BA1A1A]"
              >
                <LogOut size={15} />
                <span>Sign out</span>
              </button>
            </aside>
          </div>
        )}

        {/* Active Workspace Content */}
        <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 sm:py-7 lg:px-10">
          {children}
        </main>
      </div>

      <AuditBadgeToast
        toast={toast}
        onDismiss={() => {
          if (setToast) setToast(null)
        }}
      />
    </div>
  )
}
