'use client'

import { useState } from 'react'
import { usePathname } from 'next/navigation'
import AdminLayout from '@/components/admin/AdminLayout'
import AdminOverviewPage from '@/components/admin/AdminOverviewPage'
import AdminVerificationsPage from '@/components/admin/AdminVerificationsPage'
import AdminVerificationDetailPage from '@/components/admin/AdminVerificationDetailPage'
import AdminUsersPage from '@/components/admin/AdminUsersPage'
import AdminUserDetailPage from '@/components/admin/AdminUserDetailPage'
import AdminChargersPage from '@/components/admin/AdminChargersPage'
import AdminChargerDetailPage from '@/components/admin/AdminChargerDetailPage'
import AdminBookingsPage from '@/components/admin/AdminBookingsPage'
import AdminBookingDetailPage from '@/components/admin/AdminBookingDetailPage'
import AdminDisputesPage from '@/components/admin/AdminDisputesPage'
import AdminDisputeDetailPage from '@/components/admin/AdminDisputeDetailPage'
import AdminPaymentsPage from '@/components/admin/AdminPaymentsPage'
import AdminAnalyticsPage from '@/components/admin/AdminAnalyticsPage'
import AdminFleetPage from '@/components/admin/AdminFleetPage'
import AdminSettingsPage from '@/components/admin/AdminSettingsPage'
import AdminSystemHealthPage from '@/components/admin/AdminSystemHealthPage'
import AdminAuditLogPage from '@/components/admin/AdminAuditLogPage'
import AdminProfilePage from '@/components/admin/AdminProfilePage'

export default function AdminView() {
  const pathname = usePathname() || '/admin'
  const segments = pathname.split('/').filter(Boolean)
  const subSection = segments[1] || ''
  const subId = segments[2] || ''

  // Central audit toast notification state
  const [toast, setToast] = useState(null)
  const handleShowToast = (toastObj) => {
    setToast(toastObj)
  }

  // Derive active sidebar key
  let activeSection = 'overview'
  if (subSection === 'verifications') activeSection = 'verifications'
  else if (subSection === 'users') activeSection = 'users'
  else if (subSection === 'chargers') activeSection = 'chargers'
  else if (subSection === 'bookings') activeSection = 'bookings'
  else if (subSection === 'disputes') activeSection = 'disputes'
  else if (subSection === 'payments') activeSection = 'payments'
  else if (subSection === 'analytics') activeSection = 'analytics'
  else if (subSection === 'fleet') activeSection = 'fleet'
  else if (subSection === 'settings') activeSection = 'settings'
  else if (subSection === 'system' || subSection === 'system-health') activeSection = 'system'
  else if (subSection === 'audit' || subSection === 'audit-log') activeSection = 'audit'
  else if (subSection === 'profile') activeSection = 'profile'

  const renderContent = () => {
    // 1. Verifications
    if (subSection === 'verifications' && subId) {
      return <AdminVerificationDetailPage verificationId={subId} onShowToast={handleShowToast} />
    }
    if (subSection === 'verifications') {
      return <AdminVerificationsPage />
    }

    // 2. Users
    if (subSection === 'users' && subId) {
      return <AdminUserDetailPage userId={subId} onShowToast={handleShowToast} />
    }
    if (subSection === 'users') {
      return <AdminUsersPage />
    }

    // 3. Chargers
    if (subSection === 'chargers' && subId) {
      return <AdminChargerDetailPage chargerId={subId} onShowToast={handleShowToast} />
    }
    if (subSection === 'chargers') {
      return <AdminChargersPage />
    }

    // 4. Bookings
    if (subSection === 'bookings' && subId) {
      return <AdminBookingDetailPage bookingId={subId} onShowToast={handleShowToast} />
    }
    if (subSection === 'bookings') {
      return <AdminBookingsPage />
    }

    // 5. Disputes
    if (subSection === 'disputes' && subId) {
      return <AdminDisputeDetailPage disputeId={subId} onShowToast={handleShowToast} />
    }
    if (subSection === 'disputes') {
      return <AdminDisputesPage />
    }

    // 6. Payments & Settlement
    if (subSection === 'payments') {
      return <AdminPaymentsPage onShowToast={handleShowToast} />
    }

    // 7. Grid Analytics & Heat Map
    if (subSection === 'analytics') {
      return <AdminAnalyticsPage />
    }

    // 8. Fleet Accounts
    if (subSection === 'fleet') {
      return <AdminFleetPage onShowToast={handleShowToast} />
    }

    // 9. Platform Settings
    if (subSection === 'settings') {
      return <AdminSettingsPage onShowToast={handleShowToast} />
    }

    // 10. System Health & DLQ
    if (subSection === 'system' || subSection === 'system-health') {
      return <AdminSystemHealthPage onShowToast={handleShowToast} />
    }

    // 11. Immutable Audit Log
    if (subSection === 'audit' || subSection === 'audit-log') {
      return <AdminAuditLogPage />
    }

    // 12. Admin Security Profile
    if (subSection === 'profile') {
      return <AdminProfilePage onShowToast={handleShowToast} />
    }

    // Default: Overview (A0)
    return <AdminOverviewPage onShowToast={handleShowToast} />
  }

  return (
    <AdminLayout activeSection={activeSection} toast={toast} setToast={setToast}>
      {renderContent()}
    </AdminLayout>
  )
}
