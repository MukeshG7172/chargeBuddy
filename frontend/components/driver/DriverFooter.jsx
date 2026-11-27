import { PlugZap } from 'lucide-react'

export default function DriverFooter() {
  return (
    <footer className="flex min-h-[88px] flex-col items-center justify-between gap-2 bg-[#ECF5FE] px-4 py-5 md:flex-row md:px-12">
      <div className="flex items-center gap-2 text-[16px] font-semibold text-[#141D23]">
        <PlugZap size={20} className="text-[#006E2A]" aria-hidden="true" />
        ChargeBuddy Ecosystem
      </div>
      <p className="text-center text-[12px] text-[#47464A]">
        © 2024 ChargeBuddy Inc. All rights reserved. Seamless EV Discovery &amp; Booking.
      </p>
    </footer>
  )
}
