'use client';

import Link from 'next/link';

export default function CtaSection() {
  return (
    <section style={{
      backgroundColor: '#FFFFFF',
      padding: '96px 24px',
      textAlign: 'center',
    }}>
      <div style={{ maxWidth: '640px', margin: '0 auto' }}>
        {/* Label */}
        <div style={{ marginBottom: '20px' }}>
          <span style={{
            fontSize: '11px', fontWeight: 700, color: '#1A56FF',
            textTransform: 'uppercase', letterSpacing: '0.1em',
          }}>
            Get started today
          </span>
        </div>

        <h2 style={{
          fontSize: '48px',
          fontWeight: 800,
          lineHeight: '1.08',
          letterSpacing: '-0.03em',
          color: '#0A0E1A',
          margin: '0 0 16px',
        }}>
          Start accepting crypto in{' '}
          <span style={{ color: '#1A56FF' }}>under 10 minutes.</span>
        </h2>

        <p style={{
          fontSize: '16px',
          lineHeight: '1.65',
          color: '#64748B',
          margin: '0 0 40px',
        }}>
          No complex integrations. Create your account, grab your API key, and you are live. Free to start — pay only when you earn.
        </p>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <Link
            href="/signup"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '14px 28px',
              borderRadius: '8px',
              background: 'linear-gradient(135deg, #1A56FF 0%, #0D3BC4 100%)',
              color: '#FFFFFF',
              fontWeight: 700,
              fontSize: '15px',
              textDecoration: 'none',
              boxShadow: '0 4px 16px rgba(26,86,255,0.32)',
              transition: 'opacity 0.15s',
            }}
            onMouseEnter={e => { (e.currentTarget as HTMLAnchorElement).style.opacity = '0.88'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLAnchorElement).style.opacity = '1'; }}
          >
            Create free account →
          </Link>
          <Link
            href="/login"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '14px 28px',
              borderRadius: '8px',
              border: '1.5px solid #E2E8F0',
              color: '#374151',
              fontWeight: 600,
              fontSize: '15px',
              textDecoration: 'none',
              backgroundColor: '#FAFAFA',
              transition: 'border-color 0.15s, background 0.15s',
            }}
            onMouseEnter={e => {
              (e.currentTarget as HTMLAnchorElement).style.borderColor = '#CBD5E1';
              (e.currentTarget as HTMLAnchorElement).style.backgroundColor = '#F1F5F9';
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLAnchorElement).style.borderColor = '#E2E8F0';
              (e.currentTarget as HTMLAnchorElement).style.backgroundColor = '#FAFAFA';
            }}
          >
            Sign in
          </Link>
        </div>

        <p style={{ fontSize: '12px', color: '#CBD5E1', marginTop: '20px' }}>
          No credit card required · Free tier includes 50 invoices/month
        </p>
      </div>
    </section>
  );
}
