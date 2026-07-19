import React from 'react';
import Providers from './providers';
import './globals.css';

export const metadata = {
  title: 'Mariucrypt — Business Payment Gateway',
  description: 'Enterprise-grade crypto payment infrastructure for merchants. Accept USDT payments on TRON with real-time settlement.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;450;500;600;700;800&family=DM+Sans:wght@300;400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body
        className="min-h-screen antialiased"
        style={{ backgroundColor: '#F7F6F3', color: '#3A3935', fontFamily: "'DM Sans', -apple-system, sans-serif" }}
      >
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
