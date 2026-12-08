'use client'

import { useState, useEffect, useCallback } from 'react'
import { Download, History, Search } from 'lucide-react'
import { apiGet } from '@/lib/api'
import {
  AdminCard,
  AdminPageHeader,
  DEFAULT_PAGE_SIZE,
  EmptyState,
  ErrorState,
  LoadingState,
  ModalShell,
  Pagination,
  StatusPill,
  formatDateTime,
  useDebouncedValue,
} from '@/components/admin/adminShared'

export default function AdminAuditLogPage() {
  const [logs, setLogs] = useState([])
  const [pagination, setPagination] = useState(null)
  const [availableActions, setAvailableActions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search, 280)
  const [actionFilter, setActionFilter] = useState('ALL')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    setPage(1)
  }, [actionFilter, debouncedSearch])

  const loadLogs = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const qs = new URLSearchParams({
        action: actionFilter,
        page: String(page),
        limit: String(DEFAULT_PAGE_SIZE),
      })
      if (debouncedSearch.trim()) qs.set('search', debouncedSearch.trim())
      const res = await apiGet(`/admin/audit-logs?${qs.toString()}`)
      setLogs(Array.isArray(res?.data) ? res.data : [])
      setPagination(res?.pagination || null)
      if (Array.isArray(res?.meta?.actions)) setAvailableActions(res.meta.actions)
    } catch (err) {
      setError(err.message || 'Unable to load audit ledger')
    } finally {
      setLoading(false)
    }
  }, [actionFilter, debouncedSearch, page])

  useEffect(() => {
    loadLogs()
  }, [loadLogs])

  const handleExportCsv = () => {
    const headers = ['Audit ID', 'Timestamp', 'Admin', 'Action', 'Target', 'Reason']
    const rows = logs.map((l) => [
      l.id,
      l.timestamp,
      `"${l.adminName || ''}"`,
      l.action,
      `"${l.targetEntity || ''}"`,
      `"${String(l.reason || '').replace(/"/g, '""')}"`,
    ])
    const csv = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const link = document.createElement('a')
    link.href = encodeURI(csv)
    link.download = `chargebuddy-audit-page-${page}-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader
        eyebrow="IMMUTABLE GOVERNANCE LEDGER"
        title="Audit Trail"
        subtitle="Every administrative approval, suspension, refund, and configuration change recorded in PostgreSQL."
        badge={<StatusPill status="AVAILABLE" label="Tamper-evident" />}
        actions={
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={logs.length === 0}
            className="inline-flex h-10 items-center gap-2 rounded-full border-0 bg-[#0F0F11] px-5 text-[13px] font-semibold text-white shadow-[0_4px_12px_rgba(15,15,17,0.14)] transition-colors hover:bg-[#1B1B1D] disabled:opacity-50"
          >
            <Download size={15} /> Export Page CSV
          </button>
        }
      />

      <AdminCard className="p-3.5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search size={16} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#47464A]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search audit ID, admin, target entity, or reason…"
              className="box-border h-10 w-full rounded-[10px] border border-[#DBE4ED] bg-[#F6FAFF] pr-4 pl-10 text-[13px] text-[#141D23] outline-none"
            />
          </div>

          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="h-10 rounded-[10px] border border-[#DBE4ED] bg-white px-3 text-[13px] font-medium text-[#141D23]"
          >
            <option value="ALL">All Actions</option>
            {availableActions.map((act) => (
              <option key={act} value={act}>
                {act}
              </option>
            ))}
          </select>
        </div>
      </AdminCard>

      {loading && logs.length === 0 ? (
        <LoadingState label="Loading immutable audit ledger…" />
      ) : error && logs.length === 0 ? (
        <ErrorState message={error} onRetry={loadLogs} />
      ) : logs.length === 0 ? (
        <AdminCard>
          <EmptyState icon={History} title="No audit events found" subtitle="Administrative mutations will appear here as they happen." />
        </AdminCard>
      ) : (
        <div className={`flex flex-col gap-4 transition-opacity ${loading ? 'opacity-60' : 'opacity-100'}`}>
          <AdminCard className="overflow-hidden">
            <div className="admin-scroll overflow-x-auto">
              <table className="w-full border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[#E6EFF8] bg-[#ECF5FE]/70 text-[11px] font-semibold text-[#47464A] uppercase">
                    <th className="px-4 py-3.5">Audit ID</th>
                    <th className="px-4 py-3.5">Timestamp</th>
                    <th className="px-4 py-3.5">Admin</th>
                    <th className="px-4 py-3.5">Action</th>
                    <th className="px-4 py-3.5">Target Entity</th>
                    <th className="px-4 py-3.5">Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6EFF8]">
                  {logs.map((l) => (
                    <tr
                      key={l.id}
                      onClick={() => setSelected(l)}
                      className="cursor-pointer hover:bg-[#F6FAFF]"
                    >
                      <td className="px-4 py-3.5 font-mono text-[12px] font-bold text-[#006E2A]">
                        {l.id}
                      </td>
                      <td className="px-4 py-3.5 text-[#47464A] whitespace-nowrap">
                        {formatDateTime(l.timestamp)}
                      </td>
                      <td className="px-4 py-3.5 font-medium text-[#141D23]">{l.adminName}</td>
                      <td className="px-4 py-3.5">
                        <StatusPill status="INFO" tone="sky" label={l.action} />
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-[#141D23]">{l.targetEntity}</td>
                      <td className="px-4 py-3.5 max-w-xs truncate text-[#47464A]">{l.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </AdminCard>

          <Pagination
            pagination={pagination}
            onPageChange={setPage}
            loading={loading}
            itemLabel="audit logs"
          />
        </div>
      )}

      <ModalShell
        open={Boolean(selected)}
        title={`Audit Entry ${selected?.id || ''}`}
        subtitle={selected ? formatDateTime(selected.timestamp) : ''}
        onClose={() => setSelected(null)}
        footer={
          <button
            type="button"
            onClick={() => setSelected(null)}
            className="h-10 rounded-[10px] border-0 bg-[#1B1B1D] px-5 text-[13px] font-semibold text-white"
          >
            Close
          </button>
        }
      >
        {selected && (
          <div className="flex flex-col gap-3 text-[13px]">
            <div>
              <p className="m-0 text-[11px] font-semibold text-[#47464A] uppercase">Administrator</p>
              <p className="mt-0.5 mb-0 font-semibold text-[#141D23]">{selected.adminName}</p>
            </div>
            <div>
              <p className="m-0 text-[11px] font-semibold text-[#47464A] uppercase">Action & Target</p>
              <p className="mt-0.5 mb-0 font-semibold text-[#141D23]">
                {selected.action} — {selected.targetEntity}
              </p>
            </div>
            <div>
              <p className="m-0 text-[11px] font-semibold text-[#47464A] uppercase">Justification</p>
              <p className="mt-0.5 mb-0 text-[#141D23]">{selected.reason}</p>
            </div>
            {(selected.beforeVal || selected.afterVal) && (
              <div className="grid grid-cols-2 gap-2 rounded-[10px] bg-[#ECF5FE] p-3">
                <div>
                  <p className="m-0 text-[10px] font-semibold text-[#47464A] uppercase">Before</p>
                  <p className="mt-0.5 mb-0 font-mono text-[12px]">{selected.beforeVal || '—'}</p>
                </div>
                <div>
                  <p className="m-0 text-[10px] font-semibold text-[#47464A] uppercase">After</p>
                  <p className="mt-0.5 mb-0 font-mono text-[12px] text-[#006E2A]">{selected.afterVal || '—'}</p>
                </div>
              </div>
            )}
          </div>
        )}
      </ModalShell>
    </div>
  )
}
