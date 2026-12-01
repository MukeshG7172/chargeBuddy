'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Ban, CheckCircle2, RotateCcw, ShieldCheck, Zap } from 'lucide-react'
import { apiGet, apiRequest } from '@/lib/api'
import {
  AdminCard,
  AdminPageHeader,
  AdminSkyPanel,
  ErrorState,
  LoadingState,
  ModalShell,
  StatusPill,
  formatDateTime,
  formatRupees,
} from '@/components/admin/adminShared'

export default function AdminUserDetailPage({ userId, onShowToast }) {
  const router = useRouter()
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modalAction, setModalAction] = useState(null) // 'SUSPEND' | 'REACTIVATE'
  const [reason, setReason] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const loadUser = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await apiGet(`/admin/users/${userId}`)
      setUser(res?.data || res)
    } catch (err) {
      setError(err.message || 'Unable to load user profile')
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    loadUser()
  }, [loadUser])

  const executeAction = async (action, actionReason) => {
    setSubmitting(true)
    try {
      const res = await apiRequest(`/admin/users/${userId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ action, reason: actionReason }),
      })
      const updated = res?.data || res
      setUser(updated)
      setModalAction(null)
      setReason('')
      if (onShowToast) {
        onShowToast({
          type: 'success',
          message: `User account ${action.toLowerCase().replace('_', ' ')} completed`,
          auditId: updated?.auditId,
        })
      }
    } catch (err) {
      if (onShowToast) onShowToast({ type: 'error', message: err.message })
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <LoadingState label="Loading user profile and ledger…" />
  if (error || !user) return <ErrorState message={error} onRetry={loadUser} />

  const isSuspended = user.status === 'Suspended'

  return (
    <div className="flex flex-col gap-5">
      <button
        type="button"
        onClick={() => router.push('/admin/users')}
        className="inline-flex w-fit items-center gap-1.5 border-0 bg-transparent p-0 text-[13px] font-semibold text-[#47464A] hover:text-[#141D23]"
      >
        <ArrowLeft size={16} /> Back to Users Directory
      </button>

      <AdminPageHeader
        eyebrow={`ACCOUNT • ${user.role}`}
        title={user.name}
        subtitle={`${user.email} • ${user.phone}`}
        badge={
          <div className="flex flex-wrap gap-2">
            <StatusPill status={user.status} />
            <StatusPill
              status={user.isVerified ? 'VERIFIED' : 'PENDING'}
              label={user.isVerified ? 'Verified Account' : 'Unverified'}
            />
          </div>
        }
        actions={
          <div className="flex flex-wrap gap-2">
            {!user.isVerified && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => executeAction('VERIFY', 'Manual administrator verification')}
                className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border-0 bg-[#00C853] px-4 text-[13px] font-bold text-[#141D23]"
              >
                <ShieldCheck size={15} /> Verify User
              </button>
            )}
            <button
              type="button"
              disabled={submitting}
              onClick={() => executeAction('RESET_LOCKOUT', 'Cleared check-in lockout counter')}
              className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-[#DBE4ED] bg-white px-3.5 text-[13px] font-semibold text-[#141D23] hover:bg-[#ECF5FE]"
            >
              <RotateCcw size={14} /> Reset Lockout
            </button>
            {isSuspended ? (
              <button
                type="button"
                onClick={() => {
                  setReason('Account reviewed and reinstated by administrator')
                  setModalAction('REACTIVATE')
                }}
                className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border-0 bg-[#1B1B1D] px-4 text-[13px] font-semibold text-white"
              >
                <CheckCircle2 size={15} /> Reactivate
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setReason('Policy violation or suspicious activity')
                  setModalAction('SUSPEND')
                }}
                className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-[#BA1A1A]/20 bg-[#FFDAD6]/50 px-4 text-[13px] font-semibold text-[#BA1A1A] hover:bg-[#FFDAD6]"
              >
                <Ban size={15} /> Suspend Account
              </button>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <AdminSkyPanel className="p-4">
          <p className="m-0 text-[11px] font-semibold text-[#47464A] uppercase">Wallet Balance</p>
          <p className="mt-1.5 mb-0 text-[22px] font-bold text-[#141D23] tabular-nums">
            {formatRupees(user.walletBalance)}
          </p>
        </AdminSkyPanel>
        <AdminSkyPanel className="p-4">
          <p className="m-0 text-[11px] font-semibold text-[#47464A] uppercase">Total Bookings</p>
          <p className="mt-1.5 mb-0 text-[22px] font-bold text-[#141D23] tabular-nums">
            {user.bookingsCount ?? 0}
          </p>
        </AdminSkyPanel>
        <AdminSkyPanel className="p-4">
          <p className="m-0 text-[11px] font-semibold text-[#47464A] uppercase">Average Rating</p>
          <p className="mt-1.5 mb-0 text-[22px] font-bold text-[#006E2A] tabular-nums">
            {user.rating != null ? `${user.rating} ★` : 'No reviews'}
          </p>
        </AdminSkyPanel>
        <AdminSkyPanel className="p-4">
          <p className="m-0 text-[11px] font-semibold text-[#47464A] uppercase">Joined Date</p>
          <p className="mt-1.5 mb-0 text-[15px] font-bold text-[#141D23]">
            {formatDateTime(user.joined)}
          </p>
        </AdminSkyPanel>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <AdminCard className="p-5 lg:col-span-7">
          <h2 className="m-0 text-[16px] font-bold text-[#141D23]">
            Recent Bookings ({(user.bookings || []).length})
          </h2>
          <div className="mt-3 flex flex-col gap-2.5">
            {(user.bookings || []).length === 0 ? (
              <p className="m-0 text-[13px] text-[#47464A]">No booking activity for this account.</p>
            ) : (
              user.bookings.map((b) => (
                <div
                  key={b.id}
                  onClick={() => router.push(`/admin/bookings/${b.id}`)}
                  className="flex cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#E6EFF8] bg-[#F6FAFF] p-3 hover:bg-[#ECF5FE]"
                >
                  <div>
                    <p className="m-0 text-[13px] font-semibold text-[#141D23]">{b.chargerName}</p>
                    <p className="mt-0.5 mb-0 text-[11px] text-[#47464A]">{formatDateTime(b.startTime)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-[#141D23] tabular-nums">{formatRupees(b.amount)}</span>
                    <StatusPill status={b.status} />
                  </div>
                </div>
              ))
            )}
          </div>
        </AdminCard>

        <div className="flex flex-col gap-5 lg:col-span-5">
          {(user.chargers || []).length > 0 && (
            <AdminCard className="p-5">
              <h2 className="m-0 text-[16px] font-bold text-[#141D23]">
                Hosted Stations ({user.chargers.length})
              </h2>
              <div className="mt-3 flex flex-col gap-2.5">
                {user.chargers.map((c) => (
                  <div
                    key={c.id}
                    onClick={() => router.push(`/admin/chargers/${c.id}`)}
                    className="flex cursor-pointer items-center justify-between gap-2 rounded-[12px] border border-[#E6EFF8] bg-[#F6FAFF] p-3 hover:bg-[#ECF5FE]"
                  >
                    <div className="min-w-0">
                      <p className="m-0 flex items-center gap-1.5 truncate text-[13px] font-semibold text-[#141D23]">
                        <Zap size={14} className="text-[#006E2A]" /> {c.title}
                      </p>
                      <p className="mt-0.5 mb-0 truncate text-[11px] text-[#47464A]">{c.address}</p>
                    </div>
                    <StatusPill status={c.status} />
                  </div>
                ))}
              </div>
            </AdminCard>
          )}

          <AdminCard className="p-5">
            <h2 className="m-0 text-[16px] font-bold text-[#141D23]">Moderation Audit Log</h2>
            <div className="mt-3 flex flex-col gap-2.5">
              {(user.audits || []).length === 0 ? (
                <p className="m-0 text-[13px] text-[#47464A]">No administrative actions recorded for this user.</p>
              ) : (
                user.audits.map((a) => (
                  <div key={a.id} className="rounded-[10px] border border-[#E6EFF8] bg-[#F6FAFF] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-bold text-[#006E2A]">{a.action}</span>
                      <span className="text-[11px] text-[#47464A]">{formatDateTime(a.timestamp)}</span>
                    </div>
                    <p className="mt-1 mb-0 text-[12px] text-[#141D23]">{a.reason}</p>
                  </div>
                ))
              )}
            </div>
          </AdminCard>
        </div>
      </div>

      <ModalShell
        open={Boolean(modalAction)}
        title={modalAction === 'SUSPEND' ? 'Suspend User Account' : 'Reactivate User Account'}
        subtitle="Persists moderation state to PostgreSQL and creates an immutable audit record."
        onClose={() => setModalAction(null)}
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalAction(null)}
              className="h-10 rounded-[10px] border border-[#DBE4ED] bg-white px-4 text-[13px] font-semibold text-[#141D23]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={submitting || reason.trim().length < 5}
              onClick={() => executeAction(modalAction, reason)}
              className={`h-10 rounded-[10px] border-0 px-5 text-[13px] font-bold ${
                modalAction === 'SUSPEND' ? 'bg-[#BA1A1A] text-white' : 'bg-[#1B1B1D] text-white'
              }`}
            >
              {submitting ? 'Updating…' : 'Confirm'}
            </button>
          </>
        }
      >
        <label className="text-[12px] font-semibold text-[#141D23]">
          Justification Reason (min 5 chars)
          <textarea
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="mt-1.5 box-border w-full rounded-[10px] border border-[#DBE4ED] bg-[#F6FAFF] p-3 text-[13px] text-[#141D23] outline-none"
          />
        </label>
      </ModalShell>
    </div>
  )
}
