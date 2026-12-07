'use client'

import { Zap } from 'lucide-react'

/**
 * Full-bleed ambient animated loading screen for ChargeBuddy transitions and startup.
 */
export default function AppLoader({ message = 'Starting ChargeBuddy…' }) {
  return (
    <div className="cb-app-loader" role="status" aria-live="polite" suppressHydrationWarning>
      <img
        src="/loading.gif"
        alt=""
        aria-hidden="true"
        className="cb-app-loader-bg"
        draggable="false"
      />
      <div className="cb-app-loader-vignette" aria-hidden="true" />

      <div className="cb-app-loader-stage" suppressHydrationWarning>
        <div className="cb-app-loader-pill" aria-hidden="true">
          <span className="cb-app-loader-status-dot" />
          <span>EV Charging Network</span>
        </div>

        <div className="cb-app-loader-title-row">
          <span className="cb-app-loader-mark" aria-hidden="true">
            <Zap size={18} strokeWidth={2.4} />
          </span>
          <h1 className="cb-app-loader-brand">
            ChargeBuddy<span className="cb-app-loader-dot">.</span>
          </h1>
        </div>

        <p className="cb-app-loader-text">{message}</p>

        <div className="cb-app-loader-track" aria-hidden="true">
          <div className="cb-app-loader-bar" />
        </div>
      </div>
    </div>
  )
}
