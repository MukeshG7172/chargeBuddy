'use client'

import Link from 'next/link'
import { ReceiptText, Wallet } from 'lucide-react'
import { getHostWallet } from '@/lib/api'
import useApi from '@/components/common/useApi'
import EmptyState from '@/components/common/EmptyState'
import ErrorState from '@/components/common/ErrorState'
import { Badge, PageHeader, Skeleton, Spinner, card, cx, secondaryButton } from '@/components/common/ui'
import { formatInr, walletMetrics } from '@/components/host/dashboard/dashboardData'

const formatWhen = (value) => {
  const date = value ? new Date(value) : null
  if (!date || Number.isNaN(date.getTime())) return 'Date unknown'
  return date.toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })
}

function MetricCard({ label, value, note }) {
  return (
    <div className={cx(card, 'min-w-0 bg-[#F8F9FA] p-5')}>
      <p className="text-[13px] text-[#6B7280]">{label}</p>
      <p className="cb-num mt-2 text-[24px] font-bold break-words">{value}</p>
      {note && <p className="mt-1 text-[12px] text-[#6B7280]">{note}</p>}
    </div>
  )
}

function Ledger({ entries }) {
  return (
    <ul className={cx(card, 'overflow-hidden')}>
      {entries.map((entry) => (
        <li
          key={entry.paymentId}
          className="flex flex-wrap items-start justify-between gap-3 border-0 border-b border-solid border-[#E5E7EB] p-4 last:border-b-0"
        >
          <div className="min-w-0 flex-1 basis-[220px]">
            <p className="text-[14px] font-semibold break-words">
              {entry.driverName || 'EV driver'} · {entry.chargerTitle || 'Charger'}
            </p>
            <p className="mt-1 text-[12px] text-[#6B7280]">
              {formatWhen(entry.completedAt)} · <span className="cb-num">{Number(entry.energyDeliveredKwh || 0).toFixed(2)} kWh</span>
            </p>
            {entry.transactionReference && (
              <p className="cb-num mt-1 text-[11px] break-all text-[#6B7280]">{entry.transactionReference}</p>
            )}
          </div>
          <div className="ml-auto flex flex-col items-end gap-1">
            <p className="cb-num text-[17px] font-bold">{formatInr(entry.hostEarnings, 2)}</p>
            <p className="cb-num text-[12px] text-[#6B7280]">of {formatInr(entry.totalAmount, 2)}</p>
            <Badge tone={entry.status === 'CAPTURED' ? 'green' : 'amber'}>
              {entry.status === 'CAPTURED' ? 'Paid' : entry.status || 'Pending'}
            </Badge>
          </div>
        </li>
      ))}
    </ul>
  )
}

export default function HostEarningsView() {
  const { data: wallet, error, loading, reload } = useApi(getHostWallet)
  const now = new Date()
  const month = walletMetrics(wallet, 'month', now)
  const all = walletMetrics(wallet, 'all', now)
  const entries = wallet?.recentSettlements || []

  return (
    <>
      <PageHeader title="Earnings" description="Your share of paid charging sessions.">
        <button type="button" onClick={reload} disabled={loading} className={secondaryButton}>
          {loading && <Spinner />} Refresh
        </button>
      </PageHeader>

      {error && <ErrorState title="Could not load your earnings" error={error} onRetry={reload} retrying={loading} />}

      {!wallet && loading && <Skeleton rows={3} className="h-28" />}

      {wallet && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <MetricCard label="Total revenue" value={formatInr(all.earnings, 2)} note="Lifetime, after platform fee" />
            <MetricCard
              label="This month"
              value={`${formatInr(month.earnings, 2)}${month.earningsPartial ? '+' : ''}`}
              note={month.earningsPartial ? 'From the latest 20 payments only' : `${month.sessions} paid ${month.sessions === 1 ? 'session' : 'sessions'}`}
            />
            <MetricCard
              label="Total kWh shared"
              value={`${all.energyKwh.toFixed(1)}${all.energyPartial ? '+' : ''} kWh`}
              note={all.energyPartial ? 'From the latest 20 payments only' : 'All paid sessions'}
            />
            <MetricCard label="Completed sessions" value={all.sessions} note="Paid and settled" />
          </div>

          <section className={cx(card, 'flex flex-wrap items-center gap-4 p-5')}>
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#F8F9FA]">
              <Wallet size={20} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1 basis-[180px]">
              <h2 className="text-[13px] font-semibold text-[#6B7280]">Payout UPI ID</h2>
              <p className="cb-num mt-1 text-[15px] font-semibold break-all">{wallet.upiVpa || 'Not set'}</p>
            </div>
            <div>
              <p className="text-[13px] text-[#6B7280]">Wallet balance</p>
              <p className="cb-num mt-1 text-[17px] font-bold">{formatInr(wallet.walletBalance, 2)}</p>
            </div>
            <Link href="/host/profile" className={secondaryButton}>
              Payout settings
            </Link>
          </section>

          <div className="flex flex-col gap-3">
            <h2 className="text-[19px] font-bold">Transactions</h2>
            {entries.length === 0 ? (
              <EmptyState
                icon={ReceiptText}
                title="No payments yet"
                description="Paid sessions on your chargers will be listed here."
                actionLabel="View bookings"
                actionHref="/host/bookings"
              />
            ) : (
              <>
                <Ledger entries={entries} />
                {Number(wallet.totalSettledSessions) > entries.length && (
                  <p className="text-[12px] text-[#6B7280]">
                    Showing the latest {entries.length} of {wallet.totalSettledSessions} payments.
                  </p>
                )}
              </>
            )}
          </div>
        </>
      )}
    </>
  )
}
