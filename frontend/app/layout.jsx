import './globals.css'

export const metadata = {
  title: 'ChargeBuddy — EV charging operations',
  description: 'A frontend concept for drivers and fleet managers to find, book and manage EV charging.',
}

export const viewport = { themeColor: '#351c15', colorScheme: 'light' }

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link
          rel="stylesheet"
          href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
          integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY="
          crossOrigin=""
        />
        <script
          src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"
          integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo="
          crossOrigin=""
        ></script>
      </head>
      <body>
        {children}
      </body>
    </html>
  )
}
