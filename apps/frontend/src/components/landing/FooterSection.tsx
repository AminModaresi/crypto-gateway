'use client';

import Link from 'next/link';

const FOOTER_LINKS = [
  {
    heading: 'Product',
    links: [
      { label: 'Payment Links', href: '#' },
      { label: 'Invoices', href: '#' },
      { label: 'Settlements', href: '#' },
      { label: 'Webhooks', href: '#' },
    ],
  },
  {
    heading: 'Developers',
    links: [
      { label: 'Documentation', href: '#' },
      { label: 'API Reference', href: '#' },
      { label: 'SDKs', href: '#' },
      { label: 'Status', href: '#' },
    ],
  },
  {
    heading: 'Company',
    links: [
      { label: 'About', href: '#' },
      { label: 'Blog', href: '#' },
      { label: 'Careers', href: '#' },
      { label: 'Contact', href: '#' },
    ],
  },
  {
    heading: 'Legal',
    links: [
      { label: 'Privacy Policy', href: '#' },
      { label: 'Terms of Service', href: '#' },
      { label: 'Cookie Policy', href: '#' },
      { label: 'Compliance', href: '#' },
    ],
  },
];

export default function FooterSection() {
  return (
    <footer style={{
      backgroundColor: '#0A0E1A',
      borderTop: '1px solid #1E2D45',
      padding: '64px 24px 32px',
    }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        {/* Top: Logo + Links */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '200px repeat(4, 1fr)',
          gap: '48px',
          marginBottom: '56px',
        }}
        className="landing-footer-grid"
        >
          {/* Brand column */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <div style={{
                width: '28px',
                height: '28px',
                borderRadius: '8px',
                background: 'linear-gradient(135deg, #1A56FF 0%, #0D3BC4 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <path d="M7 1L13 4V10L7 13L1 10V4L7 1Z" fill="white" opacity="0.9" />
                </svg>
              </div>
              <span style={{ fontWeight: 700, fontSize: '15px', color: '#F1F5F9', letterSpacing: '-0.01em' }}>
                Mariucrypt
              </span>
            </div>
            <p style={{
              fontSize: '12.5px',
              lineHeight: '1.65',
              color: '#475569',
              margin: 0,
            }}>
              Enterprise crypto payment infrastructure for the modern web.
            </p>
          </div>

          {/* Link columns */}
          {FOOTER_LINKS.map((col) => (
            <div key={col.heading}>
              <div style={{
                fontSize: '11px',
                fontWeight: 700,
                color: '#F1F5F9',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                marginBottom: '16px',
              }}>
                {col.heading}
              </div>
              <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {col.links.map((l) => (
                  <li key={l.label}>
                    <Link
                      href={l.href}
                      style={{
                        fontSize: '13px',
                        color: '#475569',
                        textDecoration: 'none',
                        transition: 'color 0.15s',
                      }}
                      onMouseEnter={e => { (e.currentTarget as HTMLAnchorElement).style.color = '#94A3B8'; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLAnchorElement).style.color = '#475569'; }}
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div style={{
          borderTop: '1px solid #1E2D45',
          paddingTop: '24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
        }}>
          <span style={{ fontSize: '12px', color: '#334155' }}>
            © 2026 Mariucrypt Technologies. All rights reserved.
          </span>
          <div style={{ display: 'flex', gap: '20px' }}>
            {['BTC', 'ETH', 'BNB', 'SOL', 'USDT'].map((ticker) => (
              <span key={ticker} style={{ fontSize: '11px', fontWeight: 600, color: '#334155' }}>
                {ticker}
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
