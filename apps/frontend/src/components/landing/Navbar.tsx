'use client';

import Link from 'next/link';
import { useState } from 'react';

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  const links = [
    { label: 'Products', href: '#features' },
    { label: 'Developers', href: '#chains' },
    { label: 'Pricing', href: '#stats' },
    { label: 'Docs', href: '#' },
    { label: 'Community', href: '#' },
  ];

  return (
    <header style={{
      position: 'sticky',
      top: 0,
      zIndex: 100,
      backgroundColor: 'rgba(255,255,255,0.92)',
      backdropFilter: 'blur(12px)',
      borderBottom: '1px solid #F0F0F0',
    }}>
      <nav style={{
        maxWidth: '1200px',
        margin: '0 auto',
        padding: '0 24px',
        height: '60px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '24px',
      }}>
        {/* Logo */}
        <Link href="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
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
          <span style={{ fontWeight: 700, fontSize: '15px', color: '#0A0E1A', letterSpacing: '-0.01em' }}>
            Mariucrypt
          </span>
        </Link>

        {/* Desktop Nav Links */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flex: 1, justifyContent: 'center' }}>
          {links.map((l) => (
            <Link
              key={l.label}
              href={l.href}
              style={{
                padding: '6px 12px',
                fontSize: '13.5px',
                fontWeight: 450,
                color: '#4A5568',
                textDecoration: 'none',
                borderRadius: '6px',
                transition: 'color 0.15s, background 0.15s',
              }}
              onMouseEnter={e => {
                (e.currentTarget as HTMLAnchorElement).style.color = '#0A0E1A';
                (e.currentTarget as HTMLAnchorElement).style.backgroundColor = '#F5F5F5';
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLAnchorElement).style.color = '#4A5568';
                (e.currentTarget as HTMLAnchorElement).style.backgroundColor = 'transparent';
              }}
            >
              {l.label}
            </Link>
          ))}
        </div>

        {/* CTA */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
          <Link
            href="/login"
            style={{
              fontSize: '13.5px',
              fontWeight: 500,
              color: '#4A5568',
              textDecoration: 'none',
              padding: '7px 14px',
              borderRadius: '7px',
              transition: 'color 0.15s',
            }}
            onMouseEnter={e => { (e.currentTarget as HTMLAnchorElement).style.color = '#0A0E1A'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLAnchorElement).style.color = '#4A5568'; }}
          >
            Sign in
          </Link>
          <Link
            href="/signup"
            style={{
              fontSize: '13.5px',
              fontWeight: 600,
              color: '#FFFFFF',
              textDecoration: 'none',
              padding: '7px 18px',
              borderRadius: '7px',
              background: 'linear-gradient(135deg, #1A56FF 0%, #0D3BC4 100%)',
              boxShadow: '0 1px 3px rgba(26,86,255,0.3)',
              transition: 'opacity 0.15s',
            }}
            onMouseEnter={e => { (e.currentTarget as HTMLAnchorElement).style.opacity = '0.88'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLAnchorElement).style.opacity = '1'; }}
          >
            Get started →
          </Link>
        </div>
      </nav>
    </header>
  );
}
