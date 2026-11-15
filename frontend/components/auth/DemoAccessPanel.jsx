'use client'

import { Car, Home, Truck, ShieldCheck, Sparkles, Loader2 } from 'lucide-react'

const ROLE_ICONS = {
  driver: Car,
  host: Home,
  fleet: Truck,
  admin: ShieldCheck,
}

/**
 * DemoAccessPanel — one-click demo sign-in for every portal.
 * Uses the pre-seeded demo credentials that the backend already accepts
 * (email + Quick PIN) so drivers, hosts, fleet managers and admins can be
 * explored without registering a real account.
 *
 * Props:
 *   accounts    array    — [{ id, roleTitle, defaultEmail, defaultPin }]
 *   activeRole  string   — currently selected section (highlighted)
 *   onSelect    fn(id)   — demo sign-in handler
 *   disabled    bool
 *   loadingRole string   — id of the account currently being signed in
 */
export default function DemoAccessPanel({
  accounts,
  activeRole,
  onSelect,
  disabled,
  loadingRole,
}) {
  if (!accounts || accounts.length === 0) return null

  return (
    <div className="cb-demo-access">
      <div className="cb-demo-access-head">
        <span className="cb-demo-access-badge">
          <Sparkles size={12} />
        </span>
        <span className="cb-demo-access-title">Demo access</span>
        <span className="cb-demo-access-sub">one-click sign-in for any portal</span>
      </div>

      <div className="cb-demo-grid">
        {accounts.map((account) => {
          const Icon = ROLE_ICONS[account.id] || Car
          const isActive = activeRole === account.id
          const isLoading = loadingRole === account.id

          return (
            <button
              key={account.id}
              type="button"
              id={`cb-demo-${account.id}-btn`}
              className={`cb-demo-role-btn${isActive ? ' is-active' : ''}`}
              onClick={() => onSelect(account.id)}
              disabled={disabled}
              aria-label={`Sign in with the demo ${account.roleTitle} account`}
            >
              <span className="cb-demo-role-icon">
                <Icon size={15} strokeWidth={2.2} />
              </span>

              <span className="cb-demo-role-body">
                <span className="cb-demo-role-name">{account.roleTitle}</span>
                <span className="cb-demo-role-email">{account.defaultEmail}</span>
              </span>

              <span className="cb-demo-role-pin">
                {isLoading ? (
                  <Loader2 size={11} className="cb-spin" />
                ) : (
                  account.defaultPin
                )}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
