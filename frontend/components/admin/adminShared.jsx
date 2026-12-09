'use client'

import { useState, useEffect } from 'react'
import { AlertCircle, CheckCircle2, ChevronLeft, ChevronRight, Inbox, Loader2, RefreshCw, X } from 'lucide-react'

export const DEFAULT_PAGE_SIZE = 20

export function useDebouncedValue(value, delayMs = 280) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delayMs)
    return () => clearTimeout(id)
  }, [value, delayMs])
  return debounced
}

export const CONNECTOR_LABELS = {
  TYPE_2: 'Type 2 AC',
  CCS_2: 'CCS2 DC',
  CHADEMO: 'CHAdeMO',
  BHARAT_AC001: 'Bharat AC001',
  THREE_PIN: '3-Pin Socket',
}

export function formatRupees(value) {
  if (value == null || Number.isNaN(Number(value))) return '₹0.00'
  return `₹${Number(value).toLocaleString('en-IN', {
    minimumFractionDigits: Number.isInteger(Number(value)) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`
}

export function formatDateTime(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return String(iso)
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatShortDate(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return String(iso)
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function AdminPageHeader({ eyebrow, title, subtitle, badge, actions }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && (
          <div className="inline-flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-[#00C853]" aria-hidden="true" />
            <p className="m-0 text-[11px] font-bold tracking-[0.08em] text-[#006E2A] uppercase">
              {eyebrow}
            </p>
          </div>
        )}
        <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
          <h1 className="m-0 text-[24px] leading-tight font-bold tracking-[-0.03em] text-[#141D23] sm:text-[30px]">
            {title}
          </h1>
          {badge}
        </div>
        {subtitle && (
          <p className="mt-1.5 mb-0 max-w-2xl text-[13px] leading-relaxed text-[#47464A] sm:text-[14px]">
            {subtitle}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2.5">{actions}</div>
      )}
    </div>
  )
}

export function AdminCard({ children, className = '', glow = false, onClick }) {
  return (
    <div
      onClick={onClick}
      className={`relative overflow-hidden rounded-[16px] border border-[#E6EFF8] bg-white shadow-[0_1px_3px_rgba(15,15,17,0.04),0_8px_24px_rgba(15,15,17,0.03)] ${
        onClick
          ? 'group cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:border-[#00C853]/45 hover:shadow-[0_12px_30px_rgba(0,110,42,0.09)]'
          : ''
      } ${className}`}
    >
      {glow && (
        <div className="pointer-events-none absolute -top-20 -right-20 size-52 rounded-full bg-[#5CFD80]/20 blur-[64px]" />
      )}
      <div className="relative">{children}</div>
    </div>
  )
}

export function AdminSkyPanel({ children, className = '' }) {
  return (
    <div
      className={`rounded-[16px] border border-[#DBE4ED]/90 bg-gradient-to-br from-[#ECF5FE] via-[#F2F8FF] to-[#F8FBFF] shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] ${className}`}
    >
      {children}
    </div>
  )
}

const PILL_STYLES = {
  green: { wrap: 'bg-[#E8F8EE] text-[#006E2A] ring-1 ring-[#00C853]/20', dot: 'bg-[#00C853]' },
  amber: { wrap: 'bg-[#FEF3C7] text-[#92400E] ring-1 ring-[#F59E0B]/20', dot: 'bg-[#F59E0B]' },
  red: { wrap: 'bg-[#FFDAD6]/65 text-[#BA1A1A] ring-1 ring-[#BA1A1A]/15', dot: 'bg-[#BA1A1A]' },
  sky: { wrap: 'bg-[#ECF5FE] text-[#141D23] ring-1 ring-[#DBE4ED]', dot: 'bg-[#141D23]' },
  slate: { wrap: 'bg-[#F1F5F9] text-[#47464A] ring-1 ring-[#E2E8F0]', dot: 'bg-[#64748B]' },
}

export function resolveStatusTone(status) {
  const s = String(status || '').toUpperCase()
  if (['APPROVED', 'AVAILABLE', 'ACTIVE', 'COMPLETED', 'CAPTURED', 'RESOLVED', 'PAID', 'VERIFIED', 'LOW'].includes(s)) {
    return 'green'
  }
  if (['PENDING', 'UNDER_REVIEW', 'UNDER REVIEW', 'BUSY', 'IN_PROGRESS', 'STARTED', 'AUTHORIZED', 'INFO_REQUESTED', 'MODERATE', 'RESCHEDULED'].includes(s)) {
    return 'amber'
  }
  if (['REJECTED', 'FAILED', 'CANCELLED', 'SUSPENDED', 'OFFLINE', 'MAINTENANCE', 'OPEN', 'BLOCKED', 'HIGH', 'CRITICAL'].includes(s)) {
    return 'red'
  }
  if (['ADMIN', 'HOST', 'DRIVER', 'CONFIRMED'].includes(s)) {
    return 'sky'
  }
  return 'slate'
}

export function StatusPill({ status, label, tone }) {
  const resolved = tone || resolveStatusTone(status)
  const st = PILL_STYLES[resolved] || PILL_STYLES.slate
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold whitespace-nowrap ${st.wrap}`}
    >
      <span className={`size-2 rounded-full ${st.dot}`} />
      <span>{label || status}</span>
    </span>
  )
}

export function LoadingState({ label = 'Loading live platform data…' }) {
  return (
    <AdminCard className="p-8">
      <div className="flex flex-col items-center justify-center gap-3 py-4 text-center">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-[#E8F8EE] text-[#006E2A] ring-1 ring-[#00C853]/25">
          <Loader2 size={24} className="animate-spin" />
        </div>
        <p className="m-0 text-[13px] font-semibold text-[#141D23]">{label}</p>
        <div className="mt-2 grid w-full max-w-md grid-cols-3 gap-2.5">
          <div className="h-2.5 animate-pulse rounded-full bg-[#ECF5FE]" />
          <div className="h-2.5 animate-pulse rounded-full bg-[#E8F8EE]" />
          <div className="h-2.5 animate-pulse rounded-full bg-[#ECF5FE]" />
        </div>
      </div>
    </AdminCard>
  )
}

export function ErrorState({ message = 'Unable to load data from server.', onRetry }) {
  return (
    <AdminCard className="p-8 text-center">
      <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-[#FFDAD6]/60 text-[#BA1A1A]">
        <AlertCircle size={24} />
      </div>
      <h3 className="mt-3 mb-1 text-[16px] font-semibold text-[#141D23]">
        Failed to sync with backend
      </h3>
      <p className="mx-auto mt-0 mb-4 max-w-md text-[13px] text-[#47464A]">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-[#1B1B1D] px-4 text-[13px] font-semibold text-white hover:bg-[#141D23]"
        >
          <RefreshCw size={14} />
          <span>Retry</span>
        </button>
      )}
    </AdminCard>
  )
}

export function EmptyState({ icon: Icon = Inbox, title = 'No records found', subtitle = 'Nothing matches the current filters.' }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="flex size-12 items-center justify-center rounded-full bg-[#ECF5FE] text-[#006E2A]">
        <Icon size={22} />
      </div>
      <h3 className="mt-3 mb-1 text-[15px] font-semibold text-[#141D23]">{title}</h3>
      <p className="m-0 max-w-sm text-[13px] text-[#47464A]">{subtitle}</p>
    </div>
  )
}

const MODAL_WIDTHS = {
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
}

export function ModalShell({ open, title, subtitle, onClose, children, footer, size = 'md' }) {
  if (!open) return null
  const widthClass = MODAL_WIDTHS[size] || MODAL_WIDTHS.md
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F0F11]/55 p-3 backdrop-blur-xs sm:p-4">
      <div className={`w-full ${widthClass} overflow-hidden rounded-[20px] border border-[#E6EFF8] bg-white shadow-[0_24px_60px_rgba(15,15,17,0.24)]`}>
        <div className="flex items-start justify-between gap-3 border-b border-[#E6EFF8] bg-[#F6FAFF]/70 px-5 py-4">
          <div>
            <h3 className="m-0 text-[17px] font-bold tracking-[-0.02em] text-[#141D23]">{title}</h3>
            {subtitle && <p className="mt-1 mb-0 text-[12px] text-[#47464A]">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex size-8 items-center justify-center rounded-full border border-[#DBE4ED] bg-white text-[#47464A] transition-colors hover:bg-[#ECF5FE] hover:text-[#141D23]"
          >
            <X size={16} />
          </button>
        </div>
        <div className="max-h-[70vh] overflow-y-auto px-5 py-4">{children}</div>
        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#E6EFF8] bg-[#F6FAFF]/50 px-5 py-3.5">
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}

export function AuditBadgeToast({ toast, onDismiss }) {
  if (!toast) return null
  const isError = toast.type === 'error'
  return (
    <div
      role="status"
      className="fixed right-4 bottom-4 left-4 z-50 flex items-start gap-3 rounded-2xl border border-white/10 bg-[#0F0F11] p-4 text-white shadow-[0_18px_44px_rgba(15,15,17,0.32)] sm:right-6 sm:bottom-6 sm:left-auto sm:max-w-md"
    >
      <div className={`mt-0.5 shrink-0 ${isError ? 'text-[#FCA5A5]' : 'text-[#5CFD80]'}`}>
        {isError ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="m-0 text-[13px] font-semibold text-white">{toast.message}</p>
        {toast.auditId && (
          <p className="mt-1 mb-0 font-mono text-[11px] text-[#CBD5E1]">
            Audit Logged: {toast.auditId}
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="shrink-0 rounded-full p-1 text-[#CBD5E1] transition-colors hover:bg-white/10 hover:text-white"
      >
        <X size={15} />
      </button>
    </div>
  )
}

function buildPageNumbers(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1)
  }
  const pages = [1]
  const start = Math.max(2, currentPage - 1)
  const end = Math.min(totalPages - 1, currentPage + 1)
  if (start > 2) pages.push('ellipsis-left')
  for (let p = start; p <= end; p++) pages.push(p)
  if (end < totalPages - 1) pages.push('ellipsis-right')
  pages.push(totalPages)
  return pages
}

export function Pagination({ pagination, onPageChange, loading = false, itemLabel = 'records' }) {
  if (!pagination || pagination.totalRecords === 0) return null

  const {
    currentPage = 1,
    limit = DEFAULT_PAGE_SIZE,
    totalRecords = 0,
    totalPages = 1,
    hasNextPage = false,
    hasPrevPage = false,
  } = pagination

  const startIdx = (currentPage - 1) * limit + 1
  const endIdx = Math.min(currentPage * limit, totalRecords)
  const pageTokens = buildPageNumbers(currentPage, totalPages)

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-col items-center justify-between gap-3 rounded-[14px] border border-[#E6EFF8] bg-white px-4 py-3 shadow-[0_4px_16px_rgba(15,15,17,0.03)] sm:flex-row"
    >
      <p className="m-0 text-[12px] font-medium text-[#47464A] tabular-nums">
        Showing <span className="font-bold text-[#141D23]">{startIdx}–{endIdx}</span> of{' '}
        <span className="font-bold text-[#141D23]">{totalRecords}</span> {itemLabel}
      </p>

      <div className="flex flex-wrap items-center justify-center gap-1.5">
        <button
          type="button"
          disabled={!hasPrevPage || loading}
          onClick={() => onPageChange(currentPage - 1)}
          aria-label="Previous page"
          className="inline-flex h-9 items-center gap-1 rounded-[9px] border border-[#DBE4ED] bg-white px-3 text-[12px] font-semibold text-[#141D23] transition-colors hover:bg-[#ECF5FE] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <ChevronLeft size={15} />
          <span>Prev</span>
        </button>

        {/* Numbered buttons (hidden on very tiny screens if many, compact text shown instead) */}
        <div className="hidden items-center gap-1 sm:flex">
          {pageTokens.map((token) =>
            typeof token === 'string' ? (
              <span key={token} className="px-1.5 text-[12px] font-semibold text-[#47464A]">
                …
              </span>
            ) : (
              <button
                key={token}
                type="button"
                disabled={loading}
                aria-current={token === currentPage ? 'page' : undefined}
                onClick={() => token !== currentPage && onPageChange(token)}
                className={`flex h-9 min-w-[36px] items-center justify-center rounded-[9px] border px-2.5 text-[12px] font-semibold tabular-nums transition-colors ${
                  token === currentPage
                    ? 'border-[#1B1B1D] bg-[#1B1B1D] text-white'
                    : 'border-[#DBE4ED] bg-white text-[#141D23] hover:bg-[#ECF5FE]'
                }`}
              >
                {token}
              </button>
            )
          )}
        </div>

        <span className="px-2 text-[12px] font-semibold text-[#141D23] tabular-nums sm:hidden">
          {currentPage} / {totalPages}
        </span>

        <button
          type="button"
          disabled={!hasNextPage || loading}
          onClick={() => onPageChange(currentPage + 1)}
          aria-label="Next page"
          className="inline-flex h-9 items-center gap-1 rounded-[9px] border border-[#DBE4ED] bg-white px-3 text-[12px] font-semibold text-[#141D23] transition-colors hover:bg-[#ECF5FE] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <span>Next</span>
          <ChevronRight size={15} />
        </button>
      </div>
    </nav>
  )
}
