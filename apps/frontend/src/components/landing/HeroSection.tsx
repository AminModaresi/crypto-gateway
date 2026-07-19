'use client';

import Link from 'next/link';

export default function HeroSection() {
  return (
    <section style={{
      maxWidth: '1200px',
      margin: '0 auto',
      padding: '80px 24px 64px',
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: '64px',
      alignItems: 'center',
    }}
    className="landing-hero-grid"
    >
      {/* Left: Copy */}
      <div>
        {/* Badge */}
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          padding: '4px 12px',
          borderRadius: '100px',
          border: '1px solid #E0E7FF',
          backgroundColor: '#F0F4FF',
          marginBottom: '24px',
        }}>
          <span style={{
            width: '6px',
            height: '6px',
            borderRadius: '50%',
            backgroundColor: '#1A56FF',
            display: 'inline-block',
          }} />
          <span style={{ fontSize: '12px', fontWeight: 600, color: '#1A56FF', letterSpacing: '0.02em' }}>
            Multi-chain Payment Infrastructure
          </span>
        </div>

        {/* Headline */}
        <h1 style={{
          fontSize: '52px',
          fontWeight: 800,
          lineHeight: '1.08',
          letterSpacing: '-0.03em',
          color: '#0A0E1A',
          margin: '0 0 20px',
        }}>
          Accept crypto payments at the{' '}
          <span style={{ color: '#1A56FF' }}>speed of light.</span>
        </h1>

        {/* Subtext */}
        <p style={{
          fontSize: '17px',
          lineHeight: '1.65',
          color: '#64748B',
          margin: '0 0 36px',
          maxWidth: '440px',
        }}>
          Enterprise-grade crypto payment infrastructure. Accept BTC, BNB, SOL, TON and USDT with instant settlement across 12+ blockchain networks.
        </p>

        {/* CTAs */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <Link
            href="/signup"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '12px 24px',
              borderRadius: '8px',
              background: 'linear-gradient(135deg, #1A56FF 0%, #0D3BC4 100%)',
              color: '#FFFFFF',
              fontWeight: 700,
              fontSize: '14.5px',
              textDecoration: 'none',
              boxShadow: '0 2px 8px rgba(26,86,255,0.32)',
              transition: 'opacity 0.15s',
            }}
            onMouseEnter={e => { (e.currentTarget as HTMLAnchorElement).style.opacity = '0.88'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLAnchorElement).style.opacity = '1'; }}
          >
            Start for free →
          </Link>
          <Link
            href="/login"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '12px 24px',
              borderRadius: '8px',
              border: '1.5px solid #E2E8F0',
              color: '#374151',
              fontWeight: 600,
              fontSize: '14.5px',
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
            View dashboard
          </Link>
        </div>

        {/* Trust line */}
        <p style={{ fontSize: '12.5px', color: '#94A3B8', marginTop: '20px' }}>
          No setup fees · Instant activation · Cancel anytime
        </p>
      </div>

      {/* Right: Product mockup */}
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        <InvoiceMockup />
      </div>
    </section>
  );
}

function InvoiceMockup() {
  return (
    <div style={{
      width: '320px',
      borderRadius: '16px',
      backgroundColor: '#FFFFFF',
      border: '1px solid #E8ECF4',
      boxShadow: '0 20px 60px rgba(0,0,0,0.08), 0 4px 16px rgba(0,0,0,0.04)',
      overflow: 'hidden',
      fontFamily: "'Inter', sans-serif",
    }}>
      {/* Card header */}
      <div style={{
        padding: '16px 20px 14px',
        borderBottom: '1px solid #F1F5F9',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{
            width: '28px', height: '28px', borderRadius: '8px',
            background: 'linear-gradient(135deg, #1A56FF, #0D3BC4)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
              <path d="M7 1L13 4V10L7 13L1 10V4L7 1Z" fill="white" opacity="0.9" />
            </svg>
          </div>
          <div>
            <div style={{ fontSize: '11px', fontWeight: 700, color: '#0A0E1A', letterSpacing: '0.02em' }}>MARIUCRYPT</div>
            <div style={{ fontSize: '9px', color: '#94A3B8', marginTop: '1px' }}>Payment Request</div>
          </div>
        </div>
        <span style={{
          fontSize: '10px', fontWeight: 600, color: '#16A34A',
          backgroundColor: '#F0FDF4', border: '1px solid #BBF7D0',
          padding: '2px 8px', borderRadius: '100px',
        }}>
          Active
        </span>
      </div>

      {/* Amount */}
      <div style={{ padding: '20px 20px 16px', textAlign: 'center', borderBottom: '1px solid #F1F5F9' }}>
        <div style={{ fontSize: '11px', color: '#94A3B8', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 500 }}>
          Invoice Total
        </div>
        <div style={{ fontSize: '36px', fontWeight: 300, color: '#0A0E1A', letterSpacing: '-0.03em', lineHeight: 1 }}>
          $249.00
        </div>
        <div style={{ fontSize: '12px', color: '#94A3B8', marginTop: '4px' }}>≈ 249.00 USDT</div>
      </div>

      {/* Coin selector row */}
      <div style={{ padding: '14px 20px', borderBottom: '1px solid #F1F5F9' }}>
        <div style={{ fontSize: '10px', color: '#94A3B8', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 500 }}>
          Pay with
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          {[
            { symbol: '₿', label: 'BTC', color: '#F7931A', active: false },
            { symbol: '◆', label: 'BNB', color: '#F0B90B', active: false },
            { symbol: '◎', label: 'SOL', color: '#9945FF', active: false },
            { symbol: '₮', label: 'USDT', color: '#26A17B', active: true },
          ].map(c => (
            <div key={c.label} style={{
              flex: 1,
              padding: '8px 4px',
              borderRadius: '8px',
              border: c.active ? '1.5px solid #1A56FF' : '1.5px solid #F1F5F9',
              backgroundColor: c.active ? '#F0F4FF' : '#FAFAFA',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '4px',
              cursor: 'pointer',
            }}>
              <span style={{ fontSize: '14px', color: c.color, fontWeight: 700 }}>{c.symbol}</span>
              <span style={{ fontSize: '9px', color: c.active ? '#1A56FF' : '#94A3B8', fontWeight: 600 }}>{c.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* CTA button */}
      <div style={{ padding: '14px 20px 18px' }}>
        <div style={{
          width: '100%',
          height: '40px',
          borderRadius: '8px',
          background: 'linear-gradient(135deg, #1A56FF 0%, #0D3BC4 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#FFFFFF',
          fontWeight: 700,
          fontSize: '13px',
          boxShadow: '0 2px 8px rgba(26,86,255,0.25)',
        }}>
          Confirm Payment →
        </div>
        <div style={{ textAlign: 'center', marginTop: '10px', fontSize: '10px', color: '#CBD5E1' }}>
          Secured by Mariucrypt · TLS 1.3
        </div>
      </div>
    </div>
  );
}
