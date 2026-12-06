'use client'

import { Zap } from 'lucide-react'

/**
 * Unified dark-emerald loading screen for ChargeBuddy transitions and startup.
 */
export default function AppLoader({ message = 'Starting ChargeBuddy…' }) {
  return (
    <div className="cb-app-loader" role="status" aria-live="polite" suppressHydrationWarning>
      <div className="cb-app-loader-glow" aria-hidden="true" />

      <div className="cb-app-loader-card" suppressHydrationWarning>
        <div className="cb-app-loader-emblem" aria-hidden="true">
          <span className="cb-app-loader-pulse" />
          <span className="cb-app-loader-ring" />
          <span className="cb-app-loader-core">
            <Zap size={24} fill="#0F0F11" color="#0F0F11" />
          </span>
        </div>

        <h1 className="cb-app-loader-brand">
          ChargeBuddy<span className="cb-app-loader-dot">.</span>
        </h1>

        <p className="cb-app-loader-text">{message}</p>

        <div className="cb-app-loader-track" aria-hidden="true">
          <div className="cb-app-loader-bar" />
        </div>
      </div>
    </div>
  )
}
