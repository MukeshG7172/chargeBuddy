'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Download, Search, Users, ChevronRight } from 'lucide-react'
import { apiGet } from '@/lib/api'
import {
  AdminCard,
  AdminPageHeader,
  DEFAULT_PAGE_SIZE,
  EmptyState,
  ErrorState,
  LoadingState,
  Pagination,
  StatusPill,
  formatRupees,
  formatShortDate,
  useDebouncedValue,
} from '@/components/admin/adminShared'

export default function AdminUsersPage() {
  const router = useRouter()
  const [users, setUsers] = useState([])
  const [pagination, setPagination] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [roleFilter, setRoleFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const debouncedSearch = useDebouncedValue(searchQuery, 280)
  const [page, setPage] = useState(1)

  useEffect(() => {
    setPage(1)
  }, [roleFilter, statusFilter, debouncedSearch])

  const loadUsers = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const qs = new URLSearchParams({
        role: roleFilter,
        status: statusFilter,
        page: String(page),
        limit: String(DEFAULT_PAGE_SIZE),
      })
      if (debouncedSearch.trim()) qs.set('search', debouncedSearch.trim())
      const res = await apiGet(`/admin/users?${qs.toString()}`)
      setUsers(Array.isArray(res?.data) ? res.data : [])
      setPagination(res?.pagination || null)
    } catch (err) {
      setError(err.message || 'Unable to load users directory')
    } finally {
      setLoading(false)
    }
  }, [roleFilter, statusFilter, debouncedSearch, page])

  useEffect(() => {
    loadUsers()
  }, [loadUsers])

  const handleExportCsv = () => {
    const headers = ['User ID', 'Name', 'Role', 'Email', 'Verified', 'Bookings', 'Wallet', 'Status']
    const rows = users.map((u) => [
      u.id,
      `"${u.name || ''}"`,
      u.role,
      u.email,
      u.isVerified ? 'Yes' : 'No',
      u.bookingsCount ?? 0,
      u.walletBalance ?? 0,
      u.status,
    ])
    const csv = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const link = document.createElement('a')
    link.href = encodeURI(csv)
    link.download = `ChargeBuddy_Users_Page_${page}_${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const totalCount = pagination?.totalRecords ?? users.length

  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader
        eyebrow="USER GOVERNANCE"
        title="Platform Users Directory"
        subtitle={`${totalCount} enrolled EV drivers, residential hosts, and platform administrators.`}
        actions={
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={users.length === 0}
            className="inline-flex h-10 items-center gap-2 rounded-full border-0 bg-[#0F0F11] px-5 text-[13px] font-semibold text-white shadow-[0_4px_12px_rgba(15,15,17,0.14)] transition-colors hover:bg-[#1B1B1D] disabled:opacity-50"
          >
            <Download size={15} /> Export Page CSV
          </button>
        }
      />

      {/* Filter Bar */}
      <AdminCard className="p-3.5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search size={16} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#47464A]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search user name, email, or phone…"
              className="box-border h-10 w-full rounded-[10px] border border-[#DBE4ED] bg-[#F6FAFF] pr-4 pl-10 text-[13px] text-[#141D23] outline-none focus:border-[#006E2A]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5 md:flex">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="h-10 rounded-[10px] border border-[#DBE4ED] bg-white px-3 text-[13px] font-medium text-[#141D23] outline-none"
            >
              <option value="ALL">All Roles</option>
              <option value="DRIVER">Driver</option>
              <option value="HOST">Host</option>
              <option value="ADMIN">Admin</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-10 rounded-[10px] border border-[#DBE4ED] bg-white px-3 text-[13px] font-medium text-[#141D23] outline-none"
            >
              <option value="ALL">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Suspended">Suspended</option>
            </select>
          </div>
        </div>
      </AdminCard>

      {loading && users.length === 0 ? (
        <LoadingState label="Loading live users directory…" />
      ) : error && users.length === 0 ? (
        <ErrorState message={error} onRetry={loadUsers} />
      ) : users.length === 0 ? (
        <AdminCard>
          <EmptyState icon={Users} title="No matching users" subtitle="Adjust your search or role filters." />
        </AdminCard>
      ) : (
        <div className={`flex flex-col gap-4 transition-opacity ${loading ? 'opacity-60' : 'opacity-100'}`}>
          {/* Mobile Cards */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {users.map((u) => (
              <AdminCard
                key={u.id}
                onClick={() => router.push(`/admin/users/${u.id}`)}
                className="p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="m-0 truncate text-[15px] font-bold text-[#141D23]">{u.name}</p>
                    <p className="mt-0.5 mb-0 truncate text-[12px] text-[#47464A]">{u.email}</p>
                  </div>
                  <StatusPill status={u.status} />
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[12px]">
                  <StatusPill status={u.role} />
                  <span className="font-semibold text-[#141D23]">
                    {u.bookingsCount ?? 0} bookings • {formatRupees(u.walletBalance)}
                  </span>
                </div>
              </AdminCard>
            ))}
          </div>

          {/* Desktop Table */}
          <AdminCard className="hidden overflow-hidden md:block">
            <div className="admin-scroll overflow-x-auto">
              <table className="w-full border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[#E6EFF8] bg-[#ECF5FE]/70 text-[11px] font-semibold tracking-[0.04em] text-[#47464A] uppercase">
                    <th className="px-4 py-3.5">User</th>
                    <th className="px-4 py-3.5">Role</th>
                    <th className="px-4 py-3.5">Verification</th>
                    <th className="px-4 py-3.5">Joined</th>
                    <th className="px-4 py-3.5">Bookings</th>
                    <th className="px-4 py-3.5">Wallet</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6EFF8]">
                  {users.map((u) => (
                    <tr
                      key={u.id}
                      onClick={() => router.push(`/admin/users/${u.id}`)}
                      className="cursor-pointer transition-colors hover:bg-[#F6FAFF]"
                    >
                      <td className="px-4 py-3.5">
                        <p className="m-0 font-semibold text-[#141D23]">{u.name}</p>
                        <p className="mt-0.5 mb-0 text-[12px] text-[#47464A]">
                          {u.email} • {u.maskedPhone}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusPill status={u.role} />
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusPill
                          status={u.isVerified ? 'VERIFIED' : 'PENDING'}
                          label={u.isVerified ? 'Verified' : 'Unverified'}
                        />
                      </td>
                      <td className="px-4 py-3.5 text-[#47464A]">{formatShortDate(u.joined)}</td>
                      <td className="px-4 py-3.5 font-semibold text-[#141D23] tabular-nums">
                        {u.bookingsCount ?? 0}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-[#141D23] tabular-nums">
                        {formatRupees(u.walletBalance)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusPill status={u.status} />
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <ChevronRight size={16} className="inline text-[#47464A]" />
                      </td>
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
            itemLabel="users"
          />
        </div>
      )}
    </div>
  )
}
