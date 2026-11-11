import './globals.css'
import { AuthProvider } from '@/context/AuthContext'

export const metadata = {
  title: 'Charge Buddy — EV charging operations',
  description: 'A frontend concept for drivers and fleet managers to find, book and manage EV charging.',
}

export const viewport = { themeColor: '#351c15', colorScheme: 'light' }

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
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
      </body>
    </html>
  )
}
