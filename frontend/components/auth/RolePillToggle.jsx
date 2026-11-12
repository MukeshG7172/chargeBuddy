'use client'

import { Car, Home } from 'lucide-react'

const ROLES = [
  { key: 'driver', label: "I'm a Driver", icon: Car },
  { key: 'host',   label: "I'm a Host",  icon: Home },
]

export default function RolePillToggle({ role, onChange }) {
  return (
    <div className="cb-role-pill-toggle" role="tablist" aria-label="Select role">
      {ROLES.map(({ key, label, icon: Icon }) => {
        const isActive = role === key
        return (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(key)}
            className={`cb-role-pill-btn${isActive ? ' is-active' : ''}`}
            id={`cb-role-pill-${key}`}
          >
            <Icon size={15} strokeWidth={2.2} />
            <span>{label}</span>
          </button>
        )
      })}
    </div>
  )
}
