'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { ArrowLeft, X } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { HostFooter, HostHeader } from '@/components/host/dashboard/HostChrome'
import { cx } from './ui'
import { fontVars } from './fonts'

export const isHostRole = (role) => String(role || '').toUpperCase().includes('HOST')

/**
 * Page frame. Hosts get the host portal header, everyone else a back link
 * to their own portal.
 */
export default function PortalShell({ activeHref = '',kycStatus, toast, onDismissToast, narrow = false, children }) {
  const { user, logout, getRoleRoute } = useAuth()
  const host = isHostRole(user?.role)

  useEffect(() => {
    if (!toast || !onDismissToast) return undefined
    const timer = setTimeout(onDismissToast, 5000)
    return () => clearTimeout(timer)
  }, [toast, onDismissToast])

  return (
    <div className={cx('driver-ui cb-ui flex min-h-screen w-full flex-col bg-white text-[#111111]', fontVars)}>
      {host ? (
        <HostHeader user={user} onLogout={logout} kycStatus={kycStatus} activeHref={activeHref} />
      ) : (
        <header className="sticky top-0 z-30 border-0 border-b border-solid border-[#E5E7EB] bg-white">
          <div className="mx-auto flex min-h-16 w-full max-w-[1280px] items-center gap-3 px-4">
            <Link href={getRoleRoute(user?.role)} className="inline-flex min-h-10 items-center gap-2 text-[14px] font-semibold text-[#111111] no-underline">
              <ArrowLeft size={18} aria-hidden="true" /> Back
            </Link>
            <span className="ml-auto text-[18px] font-bold">ChargeBuddy</span>
          </div>
        </header>
      )}

      <main className={cx('mx-auto flex w-full flex-col gap-6 px-4 py-6', narrow ? 'max-w-[880px]' : 'max-w-[1280px]')}>
        {children}
      </main>

      <HostFooter />

      {toast && (
        <div role="status" className="fixed inset-x-4 bottom-4 z-[1200] flex items-center gap-3 rounded-2xl bg-[#0F0F11] px-4 py-3 text-[13px] text-white sm:right-6 sm:bottom-6 sm:left-auto sm:max-w-[420px]">
          <span className={cx('size-2 shrink-0 rounded-full', toast.type === 'error' ? 'bg-[#E53935]' : 'bg-[#00C853]')} />
          <span className="flex-1">{toast.message}</span>
          <button type="button" aria-label="Dismiss" onClick={onDismissToast} className="text-white">
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  )
}
