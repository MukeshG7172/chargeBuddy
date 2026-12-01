'use client'

import { RotateCw, TriangleAlert } from 'lucide-react'
import { cx, secondaryButton } from './ui'

/** API failure box. `error` may be an Error or a string. */
export default function ErrorState({ title = 'Something went wrong', error, onRetry, retrying = false }) {
  const message = typeof error === 'string' ? error : error?.message
  return (
    <div role="alert" className="flex flex-wrap items-center gap-4 rounded-2xl border border-solid border-[#E53935]/30 bg-[#E53935]/5 p-4">
      <TriangleAlert size={22} aria-hidden="true" className="shrink-0 text-[#E53935]" />
      <div className="min-w-0 flex-1 basis-[200px]">
        <p className="text-[14px] font-semibold text-[#111111]">{title}</p>
        <p className="mt-0.5 text-[13px] break-words text-[#6B7280]">{message || 'The request failed.'}</p>
      </div>
      {onRetry && (
        <button type="button" onClick={onRetry} disabled={retrying} className={secondaryButton}>
          <RotateCw size={15} aria-hidden="true" className={cx(retrying && 'animate-spin')} />
          Try Again
        </button>
      )}
    </div>
  )
}
