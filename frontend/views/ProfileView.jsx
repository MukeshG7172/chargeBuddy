'use client'

import { useCallback, useState } from 'react'
import { BadgeCheck, CircleAlert, LogOut } from 'lucide-react'
import { getHostWallet } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'
import useApi from '@/components/common/useApi'
import ErrorState from '@/components/common/ErrorState'
import { isHostRole } from '@/components/common/PortalShell'
import {
  Badge,
  PageHeader,
  Pills,
  Sheet,
  Skeleton,
  Spinner,
  card,
  cx,
  field,
  inset,
  primaryButton,
  secondaryButton,
} from '@/components/common/ui'
import { initialsOf } from '@/components/host/dashboard/dashboardData'

function VerifyBadge({ label, verified }) {
  if (verified == null) return <Badge>{label} status unknown</Badge>
  const Icon = verified ? BadgeCheck : CircleAlert
  return (
    <Badge tone={verified ? 'green' : 'amber'}>
      <Icon size={13} aria-hidden="true" />
      {label} {verified ? 'verified' : 'not verified'}
    </Badge>
  )
}

function AccountCard({ user, status }) {
  const rows = [
    ['Name', user?.fullName],
    ['Email', status?.email || user?.email],
    ['Phone', status?.phoneNumber || user?.phoneNumber],
  ]
  // Fall back to the overall flag only when it proves both channels.
  const verified = (flag) => status?.[flag] ?? (user?.isVerified === true ? true : null)

  return (
    <section className={cx(card, 'flex flex-col gap-4 p-5')}>
      <div className="flex items-center gap-4">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-[#0F0F11] text-[17px] font-bold text-white">
          {initialsOf(user?.fullName || user?.email)}
        </span>
        <div className="min-w-0">
          <h2 className="text-[19px] font-bold break-words">{user?.fullName || 'Your account'}</h2>
          <div className="mt-2 flex flex-wrap gap-2">
            <VerifyBadge label="Email" verified={verified('emailVerified')} />
            <VerifyBadge label="Phone" verified={verified('phoneVerified')} />
          </div>
        </div>
      </div>
      <dl className={cx(inset, 'flex flex-col gap-3 text-[13px]')}>
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4">
            <dt className="text-[#6B7280]">{label}</dt>
            <dd className="min-w-0 text-right font-semibold break-all">{value || 'Not added'}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

/** An account holds one role, so switching means signing in with another account. */
function RoleSwitch({ role, onSwitch }) {
  const current = isHostRole(role) ? 'HOST' : String(role || '').toUpperCase().replace('ROLE_', '')
  const options = [
    { value: 'DRIVER', label: 'Driver' },
    { value: 'HOST', label: 'Host' },
  ]
  return (
    <section className={cx(card, 'flex flex-col gap-3 p-5')}>
      <h2 className="text-[17px] font-bold">Role</h2>
      <Pills label="Role" options={options} value={current} onChange={(next) => next !== current && onSwitch(next)} />
      <p className="text-[13px] text-[#6B7280]">
        This account is registered as {current || 'unknown'}. To use another role, sign in with that account.
      </p>
    </section>
  )
}

function PayoutSettings() {
  const { data, error, loading, reload } = useApi(getHostWallet)
  return (
    <section className={cx(card, 'flex flex-col gap-3 p-5')}>
      <h2 className="text-[17px] font-bold">Payout UPI ID</h2>
      {error ? (
        <ErrorState title="Could not load payout details" error={error} onRetry={reload} retrying={loading} />
      ) : !data ? (
        <Skeleton rows={1} className="h-11" />
      ) : (
        <>
          <input
            className={cx(field, 'cb-num')}
            type="text"
            readOnly
            aria-label="Payout UPI ID"
            value={data.upiVpa || 'Not set'}
          />
          <p className="text-[13px] text-[#6B7280]">Assigned by ChargeBuddy. Editing is not supported yet.</p>
        </>
      )}
    </section>
  )
}

export default function ProfileView() {
  const { user, logout, getVerificationStatus } = useAuth()
  // getVerificationStatus is stable (useCallback with no deps) in AuthContext.
  const fetchStatus = useCallback(() => getVerificationStatus(), [getVerificationStatus])
  const status = useApi(fetchStatus)
  const [switching, setSwitching] = useState(null)
  const [signingOut, setSigningOut] = useState(false)

  const signOut = async () => {
    setSigningOut(true)
    await logout() // clears the session and redirects to /login
  }

  return (
    <>
      <PageHeader title="Profile" description="Your account, role and payout details." />
      {status.error && (
        <ErrorState
          title="Could not check verification status"
          error={status.error}
          onRetry={status.reload}
          retrying={status.loading}
        />
      )}
      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
        <AccountCard user={user} status={status.data} />
        <div className="flex min-w-0 flex-col gap-4">
          <RoleSwitch role={user?.role} onSwitch={setSwitching} />
          {isHostRole(user?.role) && <PayoutSettings />}
        </div>
      </div>
      <button type="button" onClick={signOut} disabled={signingOut} className={cx(primaryButton, 'w-full')}>
        {signingOut ? <Spinner /> : <LogOut size={16} aria-hidden="true" />}
        Sign out
      </button>

      {switching && (
        <Sheet title={`Switch to ${switching === 'HOST' ? 'Host' : 'Driver'}?`} onClose={() => setSwitching(null)}>
          <p className="text-[14px] text-[#6B7280]">
            You will be signed out. Then sign in with a {switching.toLowerCase()} account.
          </p>
          <div className="mt-5 flex flex-col gap-2.5">
            <button type="button" onClick={signOut} disabled={signingOut} className={cx(primaryButton, 'w-full')}>
              {signingOut && <Spinner />}
              Sign out and switch
            </button>
            <button type="button" onClick={() => setSwitching(null)} className={cx(secondaryButton, 'w-full')}>
              Stay signed in
            </button>
          </div>
        </Sheet>
      )}
    </>
  )
}
