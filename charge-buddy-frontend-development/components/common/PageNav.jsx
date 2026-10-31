'use client'

import { mainNavItems } from '@/data/navItems'

export default function PageNav({ pathname, onNavigate }) {
  return (
    <nav className="page-nav" aria-label="Primary navigation">
      {mainNavItems.map(([path, label]) => {
        const isActive =
          pathname === path || (path !== '/fleet' && pathname.startsWith(path + '/'))
        return (
          <button
            key={path}
            className={isActive ? 'active' : ''}
            onClick={() => onNavigate(path)}
            type="button"
          >
            {label}
          </button>
        )
      })}
    </nav>
  )
}

