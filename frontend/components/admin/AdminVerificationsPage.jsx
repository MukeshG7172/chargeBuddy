'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import {
  CheckCircle2,
  Clock,
  Eye,
  FileCheck,
  FileText,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
  X,
  XCircle,
  Zap,
} from 'lucide-react'
import { apiGet, apiPost } from '@/lib/api'
import {
  AdminCard,
  AdminPageHeader,
  DEFAULT_PAGE_SIZE,
  EmptyState,
  ErrorState,
  LoadingState,
  Pagination,
  StatusPill,
  formatShortDate,
  useDebouncedValue,
} from '@/components/admin/adminShared'
import {
  HostVerificationModal,
  VerificationDecisionModal,
  formatVerificationStatusLabel,
} from '@/components/admin/HostVerificationModals'

const TABS = [
  { key: 'PENDING', label: 'Pending Verification' },
  { key: 'APPROVED', label: 'Approved Hosts' },
  { key: 'REJECTED', label: 'Rejected' },
  { key: 'ALL', label: 'All Applications' },
]

export default function AdminVerificationsPage({ onShowToast }) {
  const router = useRouter()
  const [tab, setTab] = useState('PENDING')
  const [searchQuery, setSearchQuery] = useState('')
  const debouncedSearch = useDebouncedValue(searchQuery, 280)
  const [page, setPage] = useState(1)

  const [records, setRecords] = useState([])
  const [pagination, setPagination] = useState(null)
  const [counts, setCounts] = useState({ PENDING: 0, APPROVED: 0, REJECTED: 0, ALL: 0 })
  const [summaryCounts, setSummaryCounts] = useState({ PENDING: 0, APPROVED: 0, REJECTED: 0, ALL: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Inline Inspect / Documents Modal
  const [inspectModal, setInspectModal] = useState({ open: false, mode: 'details', record: null })
  const [inspectDetail, setInspectDetail] = useState(null)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [revealedIds, setRevealedIds] = useState({})
  const [revealingId, setRevealingId] = useState(false)

  // Approve / Reject / Request Info Confirmation Dialog
  const [decisionState, setDecisionState] = useState({ open: false, mode: null, application: null })
  const [submittingDecision, setSubmittingDecision] = useState(false)

  const handleTabChange = (nextTab) => {
    setTab(nextTab)
    setPage(1)
  }

  useEffect(() => {
    setPage(1)
  }, [debouncedSearch])

  const loadVerifications = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const qs = new URLSearchParams({
        status: tab,
        page: String(page),
        limit: String(DEFAULT_PAGE_SIZE),
      })
      if (debouncedSearch.trim()) qs.set('search', debouncedSearch.trim())
      const res = await apiGet(`/admin/verifications?${qs.toString()}`)
      setRecords(Array.isArray(res?.data) ? res.data : [])
      setPagination(res?.pagination || null)
      if (res?.meta?.counts) setCounts(res.meta.counts)
      if (res?.meta?.summaryCounts) setSummaryCounts(res.meta.summaryCounts)
      else if (res?.meta?.counts) setSummaryCounts(res.meta.counts)
    } catch (err) {
      setError(err.message || 'Unable to load host verification requests')
    } finally {
      setLoading(false)
    }
  }, [tab, debouncedSearch, page])

  useEffect(() => {
    loadVerifications()
  }, [loadVerifications])

  const openInspectModal = async (record, mode = 'details') => {
    setInspectModal({ open: true, mode, record })
    setInspectDetail(null)
    setLoadingDetail(true)
    try {
      const res = await apiGet(`/admin/verifications/${record.id}`)
      setInspectDetail(res?.data || res)
    } catch {
      // Fall back to row payload if detail fetch encounters a transient error
      setInspectDetail(null)
    } finally {
      setLoadingDetail(false)
    }
  }

  const handleRevealId = async () => {
    const target = inspectDetail || inspectModal.record
    if (!target?.id) return
    setRevealingId(true)
    try {
      const res = await apiPost(`/admin/verifications/${target.id}/reveal`, {})
      setRevealedIds((prev) => ({ ...prev, [target.id]: res?.data?.revealedId || true }))
      onShowToast?.({
        type: 'success',
        message: 'Sensitive KYC identifier inspection logged',
        auditId: res?.data?.auditId,
      })
    } catch (err) {
      onShowToast?.({ type: 'error', message: err.message || 'Unable to log KYC access' })
    } finally {
      setRevealingId(false)
    }
  }

  const openDecisionDialog = (mode, application) => {
    setDecisionState({ open: true, mode, application })
  }

  const handleConfirmDecision = async ({ decision, reason, messageToHost }) => {
    const target = decisionState.application
    if (!target?.id) return
    setSubmittingDecision(true)
    try {
      const res = await apiPost(`/admin/verifications/${target.id}/decision`, {
        decision,
        reason,
        messageToHost,
      })
      const updated = res?.data || res
      setDecisionState({ open: false, mode: null, application: null })
      if (inspectModal.open && inspectModal.record?.id === target.id) {
        setInspectDetail(updated)
      }
      await loadVerifications()
      onShowToast?.({
        type: 'success',
        message:
          decision === 'APPROVE'
            ? `${target.hostName} approved as a verified ChargeBuddy host`
            : decision === 'REJECT'
            ? `${target.hostName}'s verification request was rejected`
            : `Additional KYC information requested from ${target.hostName}`,
        auditId: updated?.auditId,
      })
    } catch (err) {
      onShowToast?.({ type: 'error', message: err.message || 'Could not update verification status' })
    } finally {
      setSubmittingDecision(false)
    }
  }

  const totalApplications = Math.max(0, summaryCounts.ALL ?? 0)
  const pendingCount = Math.max(0, summaryCounts.PENDING ?? 0)
  const approvedCount = Math.max(0, summaryCounts.APPROVED ?? 0)
  const rejectedCount = Math.max(0, summaryCounts.REJECTED ?? 0)

  const pctOf = (n) => (totalApplications > 0 ? Math.min(100, Math.round((n / totalApplications) * 100)) : 0)

  const statCards = [
    {
      key: 'ALL',
      label: 'Total Applications',
      value: totalApplications,
      sub: `${approvedCount} approved · ${pendingCount} awaiting review`,
      pct: 100,
      barColor: 'bg-[#141D23]',
      iconBg: 'bg-[#ECF5FE] text-[#141D23]',
      pillText: 'All Hosts',
      pillClass: 'bg-[#ECF5FE] text-[#141D23]',
      icon: Users,
    },
    {
      key: 'PENDING',
      label: 'Pending Verification',
      value: pendingCount,
      sub: `${pctOf(pendingCount)}% of total applications`,
      pct: pctOf(pendingCount),
      barColor: 'bg-[#F59E0B]',
      iconBg: 'bg-[#FEF3C7] text-[#92400E]',
      pillText: pendingCount > 0 ? 'Needs Review' : 'Queue Clear',
      pillClass: 'bg-[#FEF3C7] text-[#92400E]',
      icon: Clock,
    },
    {
      key: 'APPROVED',
      label: 'Approved Hosts',
      value: approvedCount,
      sub: `${pctOf(approvedCount)}% verification approval rate`,
      pct: pctOf(approvedCount),
      barColor: 'bg-[#00C853]',
      iconBg: 'bg-[#E8F8EE] text-[#006E2A]',
      pillText: 'KYC Verified',
      pillClass: 'bg-[#E8F8EE] text-[#006E2A]',
      icon: CheckCircle2,
    },
    {
      key: 'REJECTED',
      label: 'Rejected Applications',
      value: rejectedCount,
      sub: `${pctOf(rejectedCount)}% rejected for compliance`,
      pct: pctOf(rejectedCount),
      barColor: 'bg-[#BA1A1A]',
      iconBg: 'bg-[#FFDAD6]/70 text-[#BA1A1A]',
      pillText: 'Rejected',
      pillClass: 'bg-[#FFDAD6]/70 text-[#BA1A1A]',
      icon: XCircle,
    },
  ]

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <AdminPageHeader
        eyebrow="HOST KYC COMPLIANCE"
        title="Host Verification"
        subtitle="Review and manage charger host verification requests."
        badge={<StatusPill status="PENDING" label={`${pendingCount} Pending Requests`} />}
        actions={
          <button
            type="button"
            onClick={loadVerifications}
            aria-label="Refresh verification requests"
            className="flex h-10 items-center gap-1.5 rounded-full border border-[#DBE4ED] bg-white px-4 text-[12px] font-semibold text-[#141D23] shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-colors hover:bg-[#ECF5FE]"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin text-[#006E2A]' : ''} />
            <span>Refresh</span>
          </button>
        }
      />

      {/* Verification Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon
          const active = tab === card.key
          return (
            <AdminCard
              key={card.key}
              onClick={() => handleTabChange(card.key)}
              className={`cursor-pointer p-5 transition-all ${
                active
                  ? 'border-[#0F0F11]/30 ring-2 ring-[#0F0F11]/15'
                  : 'hover:border-[#CBD5E1]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-semibold text-[#47464A]">{card.label}</span>
                <div className={`flex size-9 items-center justify-center rounded-[11px] ${card.iconBg}`}>
                  <Icon size={17} />
                </div>
              </div>
              <div className="mt-3 flex items-baseline justify-between gap-2">
                <p className="m-0 text-[32px] leading-tight font-bold tracking-tight text-[#141D23] tabular-nums">
                  {card.value}
                </p>
                <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${card.pillClass}`}>
                  {card.pillText}
                </span>
              </div>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#ECF5FE]">
                <div
                  className={`h-full rounded-full transition-all ${card.barColor}`}
                  style={{ width: `${card.pct}%` }}
                />
              </div>
              <p className="mt-2.5 mb-0 text-[12px] font-medium text-[#47464A]">{card.sub}</p>
            </AdminCard>
          )
        })}
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {TABS.map((t) => {
            const isCurrent = tab === t.key
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => handleTabChange(t.key)}
                className={`inline-flex h-10 items-center gap-2 rounded-full border px-4 text-[13px] font-semibold transition-all ${
                  isCurrent
                    ? 'border-[#0F0F11] bg-[#0F0F11] text-white shadow-[0_4px_12px_rgba(15,15,17,0.12)]'
                    : 'border-[#DBE4ED] bg-white text-[#47464A] hover:bg-[#ECF5FE] hover:text-[#141D23]'
                }`}
              >
                <span>{t.label}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] tabular-nums ${
                    isCurrent ? 'bg-white/20 text-white' : 'bg-[#ECF5FE] text-[#141D23]'
                  }`}
                >
                  {counts[t.key] ?? 0}
                </span>
              </button>
            )
          })}
        </div>

        <AdminCard className="p-3.5">
          <div className="relative">
            <Search size={16} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#47464A]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by host name, email address, phone number, charger location, or verification ID…"
              className="box-border h-10 w-full rounded-[10px] border border-[#DBE4ED] bg-[#F6FAFF] pr-10 pl-10 text-[13px] text-[#141D23] outline-none focus:border-[#006E2A]"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery('')}
                className="absolute top-1/2 right-2.5 flex size-6 -translate-y-1/2 items-center justify-center rounded-full border-0 bg-[#E6EFF8] text-[#47464A] hover:bg-[#DBE4ED] hover:text-[#141D23]"
              >
                <X size={13} />
              </button>
            )}
          </div>
        </AdminCard>
      </div>

      {/* Host Verification Requests List / Table */}
      {loading && records.length === 0 ? (
        <LoadingState label="Loading host verification requests…" />
      ) : error && records.length === 0 ? (
        <ErrorState message={error} onRetry={loadVerifications} />
      ) : records.length === 0 ? (
        <AdminCard>
          <EmptyState
            icon={FileCheck}
            title="No verification requests found"
            subtitle={
              debouncedSearch.trim()
                ? `No host applications match "${debouncedSearch.trim()}" under ${tab === 'ALL' ? 'all statuses' : tab.toLowerCase()}.`
                : `No ${tab === 'ALL' ? '' : tab.toLowerCase() + ' '}host verification requests in queue.`
            }
          />
        </AdminCard>
      ) : (
        <div className={`flex flex-col gap-4 transition-opacity ${loading ? 'opacity-60' : 'opacity-100'}`}>
          {/* Mobile & Tablet Card Layout */}
          <div className="grid grid-cols-1 gap-3.5 xl:hidden">
            {records.map((v) => {
              const effStatus = String(v.status || 'PENDING').toUpperCase()
              const locationText = v.chargerLocation || v.address || 'Residential address on file'
              return (
                <AdminCard key={v.id} className="p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="m-0 text-[15px] font-bold text-[#141D23]">{v.hostName}</p>
                        <span className="rounded-md bg-[#ECF5FE] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#47464A]">
                          {v.id}
                        </span>
                      </div>
                      <p className="mt-1 mb-0 flex items-center gap-1.5 text-[12px] break-all text-[#47464A]">
                        <Mail size={12} className="shrink-0 text-[#64748B]" /> {v.hostEmail}
                      </p>
                      <p className="mt-0.5 mb-0 flex items-center gap-1.5 text-[12px] text-[#47464A]">
                        <Phone size={12} className="shrink-0 text-[#64748B]" /> {v.hostPhone || 'Not provided'}
                      </p>
                    </div>
                    <StatusPill status={effStatus} label={formatVerificationStatusLabel(effStatus)} />
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-2 rounded-[12px] border border-[#E6EFF8] bg-[#F6FAFF] p-3 sm:grid-cols-3">
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold text-[#64748B] uppercase">Charger Location</span>
                      <p className="mt-0.5 mb-0 flex items-start gap-1 text-[12px] font-medium text-[#141D23]">
                        <MapPin size={12} className="mt-0.5 shrink-0 text-[#006E2A]" />
                        <span className="line-clamp-2">{locationText}</span>
                      </p>
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold text-[#64748B] uppercase">Charger Type</span>
                      <p className="mt-0.5 mb-0 flex items-center gap-1 text-[12px] font-medium text-[#141D23]">
                        <Zap size={12} className="shrink-0 text-[#006E2A]" />
                        <span className="truncate">{v.chargerType || 'No charger listed'}</span>
                      </p>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-[#64748B] uppercase">Submitted</span>
                      <p className="mt-0.5 mb-0 text-[12px] font-medium text-[#141D23]">
                        {formatShortDate(v.submittedAt)}{' '}
                        <span className={v.isOverdue ? 'font-bold text-[#BA1A1A]' : 'text-[#64748B]'}>
                          ({v.waitingHours ?? 0}h{v.isOverdue ? ' overdue' : ''})
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="mt-3.5 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:justify-end">
                    <button
                      type="button"
                      onClick={() => openInspectModal(v, 'details')}
                      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-[10px] border border-[#DBE4ED] bg-white px-3 text-[12px] font-semibold text-[#141D23] hover:bg-[#ECF5FE]"
                    >
                      <Eye size={13} /> View Details
                    </button>
                    <button
                      type="button"
                      onClick={() => openInspectModal(v, 'documents')}
                      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-[10px] border border-[#DBE4ED] bg-[#F6FAFF] px-3 text-[12px] font-semibold text-[#141D23] hover:bg-[#ECF5FE]"
                    >
                      <FileText size={13} /> View Documents
                    </button>
                    <button
                      type="button"
                      disabled={effStatus === 'APPROVED'}
                      onClick={() => openDecisionDialog('APPROVE', v)}
                      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-[10px] border-0 bg-[#00C853] px-3.5 text-[12px] font-bold text-[#141D23] hover:bg-[#00b248] disabled:opacity-45"
                    >
                      <CheckCircle2 size={13} /> Approve
                    </button>
                    <button
                      type="button"
                      disabled={effStatus === 'REJECTED'}
                      onClick={() => openDecisionDialog('REJECT', v)}
                      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-[10px] border border-[#BA1A1A]/20 bg-[#FFDAD6]/60 px-3.5 text-[12px] font-semibold text-[#BA1A1A] hover:bg-[#FFDAD6] disabled:opacity-45"
                    >
                      <XCircle size={13} /> Reject
                    </button>
                  </div>
                </AdminCard>
              )
            })}
          </div>

          {/* Desktop Table Layout */}
          <AdminCard className="hidden overflow-hidden xl:block">
            <div className="admin-scroll overflow-x-auto">
              <table className="w-full border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[#E6EFF8] bg-[#ECF5FE]/70 text-[11px] font-semibold tracking-[0.04em] text-[#47464A] uppercase">
                    <th className="px-5 py-3.5">Host</th>
                    <th className="px-4 py-3.5">Location &amp; Charger</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">Submitted</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">Status</th>
                    <th className="px-5 py-3.5 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6EFF8]">
                  {records.map((v) => {
                    const effStatus = String(v.status || 'PENDING').toUpperCase()
                    const locationText = v.chargerLocation || v.address || 'Residential address on file'
                    return (
                      <tr
                        key={v.id}
                        onClick={() => openInspectModal(v, 'details')}
                        className="cursor-pointer transition-colors hover:bg-[#F6FAFF]"
                      >
                        <td className="px-5 py-4 align-middle">
                          <div className="flex items-center gap-3">
                            <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#ECF5FE] text-[#006E2A]">
                              <ShieldCheck size={16} />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="m-0 font-semibold whitespace-nowrap text-[#141D23]">{v.hostName}</p>
                                <span className="rounded bg-[#ECF5FE] px-1.5 py-0.5 font-mono text-[10px] font-semibold whitespace-nowrap text-[#47464A]">
                                  {v.id}
                                </span>
                              </div>
                              <p className="mt-0.5 mb-0 text-[12px] whitespace-nowrap text-[#47464A]">
                                {v.hostEmail} {v.hostPhone ? `· ${v.hostPhone}` : ''}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="max-w-[280px] px-4 py-4 align-middle">
                          <p className="m-0 truncate font-medium text-[#141D23]" title={locationText}>
                            {locationText}
                            {v.pincode ? ` · PIN ${v.pincode}` : ''}
                          </p>
                          <p className="mt-0.5 mb-0 text-[12px] whitespace-nowrap text-[#47464A]">
                            <span className="font-medium text-[#141D23]">{v.chargerType || 'No charger listed'}</span>
                            {' · '}
                            {v.chargersListedCount ?? 0} charger{(v.chargersListedCount ?? 0) === 1 ? '' : 's'} · {v.idType}
                          </p>
                        </td>
                        <td className="px-4 py-4 align-middle whitespace-nowrap">
                          <p className="m-0 font-medium text-[#141D23]">{formatShortDate(v.submittedAt)}</p>
                          <p
                            className={`mt-0.5 mb-0 text-[11px] tabular-nums ${
                              v.isOverdue ? 'font-bold text-[#BA1A1A]' : 'text-[#64748B]'
                            }`}
                          >
                            {v.waitingHours ?? 0}h ago {v.isOverdue ? '(Overdue)' : ''}
                          </p>
                        </td>
                        <td className="px-4 py-4 align-middle whitespace-nowrap">
                          <StatusPill status={effStatus} label={formatVerificationStatusLabel(effStatus)} />
                        </td>
                        <td className="px-5 py-4 align-middle" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => openInspectModal(v, 'details')}
                              className="inline-flex h-8 items-center gap-1 rounded-[8px] border border-[#DBE4ED] bg-white px-2.5 text-[11px] font-semibold text-[#141D23] transition-colors hover:bg-[#ECF5FE]"
                            >
                              <Eye size={13} /> Details
                            </button>
                            <button
                              type="button"
                              onClick={() => openInspectModal(v, 'documents')}
                              className="inline-flex h-8 items-center gap-1 rounded-[8px] border border-[#DBE4ED] bg-[#F6FAFF] px-2.5 text-[11px] font-semibold text-[#141D23] transition-colors hover:bg-[#ECF5FE]"
                            >
                              <FileText size={13} /> Docs
                            </button>
                            <button
                              type="button"
                              disabled={effStatus === 'APPROVED'}
                              onClick={() => openDecisionDialog('APPROVE', v)}
                              title={effStatus === 'APPROVED' ? 'Already approved' : 'Approve host verification'}
                              className="inline-flex h-8 items-center gap-1 rounded-[8px] border-0 bg-[#00C853] px-3 text-[11px] font-bold text-[#141D23] transition-colors hover:bg-[#00b248] disabled:opacity-40"
                            >
                              <CheckCircle2 size={13} /> Approve
                            </button>
                            <button
                              type="button"
                              disabled={effStatus === 'REJECTED'}
                              onClick={() => openDecisionDialog('REJECT', v)}
                              title={effStatus === 'REJECTED' ? 'Already rejected' : 'Reject host verification'}
                              className="inline-flex h-8 items-center gap-1 rounded-[8px] border border-[#BA1A1A]/20 bg-[#FFDAD6]/60 px-2.5 text-[11px] font-semibold text-[#BA1A1A] transition-colors hover:bg-[#FFDAD6] disabled:opacity-40"
                            >
                              <XCircle size={13} /> Reject
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </AdminCard>

          <Pagination
            pagination={pagination}
            onPageChange={setPage}
            loading={loading}
            itemLabel="verification requests"
          />
        </div>
      )}

      {/* Host Details & Uploaded Documents Modal */}
      <HostVerificationModal
        open={inspectModal.open}
        mode={inspectModal.mode}
        record={inspectModal.record}
        detail={inspectDetail}
        loadingDetail={loadingDetail}
        isRevealed={Boolean(revealedIds[(inspectDetail || inspectModal.record)?.id])}
        revealedId={typeof revealedIds[(inspectDetail || inspectModal.record)?.id] === 'string' ? revealedIds[(inspectDetail || inspectModal.record)?.id] : ''}
        revealing={revealingId}
        onRevealId={handleRevealId}
        onClose={() => setInspectModal({ open: false, mode: 'details', record: null })}
        onOpenFullPage={(id) => {
          setInspectModal({ open: false, mode: 'details', record: null })
          router.push(`/admin/verifications/${id}`)
        }}
        onOpencharger={(chargerId) => {
          setInspectModal({ open: false, mode: 'details', record: null })
          router.push(`/admin/chargers/${chargerId}`)
        }}
        onAction={(actionMode, appData) => openDecisionDialog(actionMode, appData)}
      />

      {/* Approve / Reject / Request Info Confirmation Dialog */}
      <VerificationDecisionModal
        open={decisionState.open}
        mode={decisionState.mode}
        application={decisionState.application}
        submitting={submittingDecision}
        onClose={() => setDecisionState({ open: false, mode: null, application: null })}
        onConfirm={handleConfirmDecision}
      />
    </div>
  )
}
