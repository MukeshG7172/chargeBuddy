import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ChargeShare — Peer-to-Peer EV Charging Platform",
  description: "Rent and share idle home chargers with verified neighbours.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased min-h-screen bg-slate-50 text-slate-900">
        {children}
      </body>
    </html>
  );
}
