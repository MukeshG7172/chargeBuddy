import { Analytics } from '@vercel/analytics/next'
import './globals.css'

export const metadata = {
  title: 'ChargeBuddy — EV charging operations',
  description: 'A frontend concept for drivers and fleet managers to find, book and manage EV charging.',
}

export const viewport = { themeColor: '#351c15', colorScheme: 'light' }

export default function RootLayout({ children }) {
  return <html lang="en"><body>{children}{process.env.NODE_ENV === 'production' && <Analytics />}</body></html>
}
