'use client'

import { CircleAlert } from 'lucide-react'
import { Sheet, Spinner, cx, inset, primaryButton, secondaryButton } from './ui'

/** Payment failed. The caller owns the actions. */
export default function PaymentErrorModal({
  open = true,
  errorCode,
  message,
  onRetry,
  onChangeMethod,
  onClose,
  retrying = false,
}) {
  if (!open) return null
  return (
    <Sheet title="Payment failed" onClose={onClose || onChangeMethod}>
      <div className="flex flex-col items-center text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-[#E53935]/10 text-[#E53935]">
          <CircleAlert size={32} aria-hidden="true" />
        </span>
        <p className="mt-3 text-[14px] text-[#6B7280]">Your payment did not go through.</p>
      </div>
      <dl className={cx(inset, 'mt-4 flex flex-col gap-2 text-[13px]')}>
        {errorCode && (
          <div className="flex flex-wrap justify-between gap-2">
            <dt className="text-[#6B7280]">Error code</dt>
            <dd className="cb-num font-semibold break-all">{errorCode}</dd>
          </div>
        )}
        <div>
          <dt className="text-[#6B7280]">Details</dt>
          <dd className="mt-1 break-words">{message || 'No further details were returned.'}</dd>
        </div>
      </dl>
      <div className="mt-5 flex flex-col gap-2.5">
        <button type="button" onClick={onRetry} disabled={retrying} className={cx(primaryButton, 'w-full')}>
          {retrying && <Spinner />}
          Retry Payment
        </button>
        <button type="button" onClick={onChangeMethod} disabled={retrying} className={cx(secondaryButton, 'w-full')}>
          Change Method
        </button>
      </div>
    </Sheet>
  )
}
