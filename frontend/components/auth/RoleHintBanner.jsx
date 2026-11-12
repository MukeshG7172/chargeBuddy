'use client'

import { CheckCircle2 } from 'lucide-react'

const HINTS = {
  driver: 'Find and unlock verified hyper-local neighbourhood plugs instantly.',
  host:   'List your home charger, set your hours and start earning passively.',
}

export default function RoleHintBanner({ role }) {
  const hint = HINTS[role] || HINTS.driver
  return (
    <div className="cb-role-hint-banner" role="status" aria-live="polite">
      <CheckCircle2 size={15} className="cb-hint-icon" strokeWidth={2.5} />
      <span>{hint}</span>
    </div>
  )
}
