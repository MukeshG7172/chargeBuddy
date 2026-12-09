'use client'

import { useState } from 'react'
import dynamic from 'next/dynamic'
import { usePathname } from 'next/navigation'
import '@/app/admin-tailwind.css'
import AdminLayout from '@/components/admin/AdminLayout'

const AdminOverviewPage = dynamic(() => import('@/components/admin/AdminOverviewPage'))
const AdminVerificationsPage = dynamic(() => import('@/components/admin/AdminVerificationsPage'))
const AdminVerificationDetailPage = dynamic(() => import('@/components/admin/AdminVerificationDetailPage'))
const AdminUsersPage = dynamic(() => import('@/components/admin/AdminUsersPage'))
const AdminUserDetailPage = dynamic(() => import('@/components/admin/AdminUserDetailPage'))
const AdminChargersPage = dynamic(() => import('@/components/admin/AdminChargersPage'))
const AdminChargerDetailPage = dynamic(() => import('@/components/admin/AdminChargerDetailPage'))
const AdminBookingsPage = dynamic(() => import('@/components/admin/AdminBookingsPage'))
const AdminBookingDetailPage = dynamic(() => import('@/components/admin/AdminBookingDetailPage'))
const AdminDisputesPage = dynamic(() => import('@/components/admin/AdminDisputesPage'))
const AdminDisputeDetailPage = dynamic(() => import('@/components/admin/AdminDisputeDetailPage'))
const AdminPaymentsPage = dynamic(() => import('@/components/admin/AdminPaymentsPage'))
const AdminAnalyticsPage = dynamic(() => import('@/components/admin/AdminAnalyticsPage'))
const AdminSettingsPage = dynamic(() => import('@/components/admin/AdminSettingsPage'))
const AdminAuditLogPage = dynamic(() => import('@/components/admin/AdminAuditLogPage'))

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
  else if (subSection === 'settings') activeSection = 'settings'
  else if (subSection === 'audit' || subSection === 'audit-log') activeSection = 'audit'

  const renderContent = () => {
    // 1. Verifications
    if (subSection === 'verifications' && subId) {
      return <AdminVerificationDetailPage verificationId={subId} onShowToast={handleShowToast} />
    }
    if (subSection === 'verifications') {
      return <AdminVerificationsPage onShowToast={handleShowToast} />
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
      return <AdminDisputesPage onShowToast={handleShowToast} />
    }

    // 6. Payments & Settlement
    if (subSection === 'payments') {
      return <AdminPaymentsPage onShowToast={handleShowToast} />
    }

    // 7. Grid Analytics & Heat Map
    if (subSection === 'analytics') {
      return <AdminAnalyticsPage />
    }

    // 8. Platform Settings
    if (subSection === 'settings') {
      return <AdminSettingsPage onShowToast={handleShowToast} />
    }

    // 10. Immutable Audit Log
    if (subSection === 'audit' || subSection === 'audit-log') {
      return <AdminAuditLogPage />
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
