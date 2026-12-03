import Link from 'next/link'
import { PlugZap } from 'lucide-react'

export default function DriverFooter() {
  return (
    <footer className="flex min-h-[88px] flex-col items-center justify-between gap-2 bg-[#ECF5FE] px-4 py-5 md:flex-row md:px-12">
      <div className="flex items-center gap-2 text-[16px] font-semibold text-[#141D23]">
        <PlugZap size={20} className="text-[#006E2A]" aria-hidden="true" />
        ChargeBuddy Ecosystem
      </div>
      <div className="flex flex-wrap items-center justify-center gap-4 text-[12px] text-[#47464A]">
        <p className="m-0 text-center">
          © {new Date().getFullYear()} ChargeBuddy Inc. All rights reserved. Seamless EV Discovery &amp; Booking.
        </p>
        <Link href="/help" className="font-medium text-[#141D23] no-underline hover:text-[#006E2A]">
          Help Center
        </Link>
      </div>
    </footer>
  )
}
