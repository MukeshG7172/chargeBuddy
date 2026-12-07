import Script from 'next/script'
import './globals.css'
import { AuthProvider } from '@/context/AuthContext'
import { fontVars } from '@/components/common/fonts'

export const metadata = {
  title: 'Charge Buddy — EV charging operations',
  description: 'EV peer-to-peer charging platform for drivers, hosts, and administrators.',
}

export const viewport = { themeColor: '#351c15', colorScheme: 'light' }

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={fontVars} suppressHydrationWarning>
      <head>
        <link
          rel="stylesheet"
          href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
          crossOrigin=""
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                const origError = console.error;
                console.error = function() {
                  for (let i = 0; i < arguments.length; i++) {
                    const arg = arguments[i];
                    if (typeof arg === 'string' && (arg.includes('bis_skin_checked') || arg.includes('bis_register'))) {
                      return;
                    }
                  }
                  origError.apply(console, arguments);
                };
                try {
                  document.querySelectorAll('[bis_skin_checked]').forEach(function(el) {
                    el.removeAttribute('bis_skin_checked');
                  });
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body suppressHydrationWarning>
        <AuthProvider>{children}</AuthProvider>
        <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />
      </body>
    </html>
  )
}
