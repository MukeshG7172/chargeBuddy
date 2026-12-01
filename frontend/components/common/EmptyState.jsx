'use client'

import Link from 'next/link'
import { Inbox } from 'lucide-react'
import { card, cx, primaryButton } from './ui'

/**
 * Nothing to show. The CTA appears only with `actionLabel` plus `actionHref` or `onAction`.
 */
export default function EmptyState({ icon: Icon = Inbox, title, description, actionLabel, actionHref, onAction }) {
  return (
    <section className={cx(card, 'flex flex-col items-center px-6 py-12 text-center')}>
      <span className="flex size-14 items-center justify-center rounded-full bg-[#F8F9FA] text-[#6B7280]">
        <Icon size={26} aria-hidden="true" />
      </span>
      <h2 className="mt-4 text-[18px] font-bold">{title}</h2>
      {description && <p className="mt-1.5 max-w-[420px] text-[14px] leading-relaxed text-[#6B7280]">{description}</p>}
      {actionLabel && actionHref && (
        <Link href={actionHref} className={cx(primaryButton, 'mt-5')}>
          {actionLabel}
        </Link>
      )}
      {actionLabel && !actionHref && onAction && (
        <button type="button" onClick={onAction} className={cx(primaryButton, 'mt-5')}>
          {actionLabel}
        </button>
      )}
    </section>
  )
}
