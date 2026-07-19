'use client';

const FEATURES = [
  {
    icon: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
        <path d="M10 2L17 5.5V14.5L10 18L3 14.5V5.5L10 2Z" stroke="#1A56FF" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M10 2V18M3 5.5L17 14.5M17 5.5L3 14.5" stroke="#1A56FF" strokeWidth="1" strokeOpacity="0.3" />
      </svg>
    ),
    tag: 'Speed',
    title: 'Sub-second confirmation',
    desc: 'On-chain payment detection happens in milliseconds. Customers get confirmation before they look up from their phone.',
    link: 'Learn more →',
  },
  {
    icon: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
        <rect x="3" y="4" width="14" height="12" rx="2" stroke="#1A56FF" strokeWidth="1.5" />
        <path d="M3 8H17" stroke="#1A56FF" strokeWidth="1.5" />
        <path d="M7 12H9M11 12H13" stroke="#1A56FF" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
    tag: 'Reliability',
    title: 'RPC-level redundancy',
    desc: 'Multi-provider RPC failover means your payment flows keep running even when individual nodes go down.',
    link: 'Learn more →',
  },
  {
    icon: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
        <circle cx="10" cy="10" r="7" stroke="#1A56FF" strokeWidth="1.5" />
        <path d="M10 6V10L13 12" stroke="#1A56FF" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
    tag: 'Developer',
    title: 'One-click API setup',
    desc: 'Generate API keys, configure webhooks, and receive your first payment in under 10 minutes — no DevOps required.',
    link: 'View docs →',
  },
];

export default function FeaturesSection() {
  return (
    <section id="features" style={{
      maxWidth: '1200px',
      margin: '0 auto',
      padding: '96px 24px',
    }}>
      {/* Label */}
      <div style={{ marginBottom: '16px' }}>
        <span style={{
          fontSize: '11px',
          fontWeight: 700,
          color: '#1A56FF',
          textTransform: 'uppercase',
          letterSpacing: '0.1em',
        }}>
          Infrastructure
        </span>
      </div>

      {/* Headline */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '48px',
        alignItems: 'end',
        marginBottom: '56px',
      }}
      className="landing-feat-head"
      >
        <h2 style={{
          fontSize: '40px',
          fontWeight: 800,
          lineHeight: '1.1',
          letterSpacing: '-0.03em',
          color: '#0A0E1A',
          margin: 0,
        }}>
          Infrastructure built for{' '}
          <span style={{ color: '#1A56FF' }}>on-chain speed.</span>
        </h2>
        <p style={{
          fontSize: '16px',
          lineHeight: '1.65',
          color: '#64748B',
          margin: 0,
          alignSelf: 'end',
        }}>
          Every component of our stack is designed for the latency requirements of blockchain finality — from wallet derivation to settlement confirmation.
        </p>
      </div>

      {/* Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: '24px',
      }}
      className="landing-3col-grid"
      >
        {FEATURES.map((f, i) => (
          <div
            key={i}
            style={{
              padding: '28px',
              borderRadius: '12px',
              border: '1px solid #E8ECF4',
              backgroundColor: i === 2 ? '#0A0E1A' : '#FFFFFF',
              transition: 'box-shadow 0.2s, border-color 0.2s',
              cursor: 'default',
            }}
            onMouseEnter={e => {
              (e.currentTarget as HTMLDivElement).style.boxShadow = '0 8px 32px rgba(0,0,0,0.08)';
              (e.currentTarget as HTMLDivElement).style.borderColor = i === 2 ? '#1E2D45' : '#C7D7FA';
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLDivElement).style.boxShadow = 'none';
              (e.currentTarget as HTMLDivElement).style.borderColor = i === 2 ? 'transparent' : '#E8ECF4';
            }}
          >
            {/* Icon */}
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '10px',
              backgroundColor: i === 2 ? 'rgba(26,86,255,0.15)' : '#F0F4FF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '20px',
            }}>
              {f.icon}
            </div>

            {/* Tag */}
            <div style={{
              fontSize: '10px',
              fontWeight: 700,
              color: i === 2 ? '#4D7EFF' : '#1A56FF',
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              marginBottom: '8px',
            }}>
              {f.tag}
            </div>

            {/* Title */}
            <h3 style={{
              fontSize: '16px',
              fontWeight: 700,
              color: i === 2 ? '#F1F5F9' : '#0A0E1A',
              margin: '0 0 10px',
              lineHeight: '1.3',
              letterSpacing: '-0.01em',
            }}>
              {f.title}
            </h3>

            {/* Desc */}
            <p style={{
              fontSize: '13.5px',
              lineHeight: '1.65',
              color: i === 2 ? '#64748B' : '#64748B',
              margin: '0 0 20px',
            }}>
              {f.desc}
            </p>

            {/* Link */}
            <span style={{
              fontSize: '13px',
              fontWeight: 600,
              color: i === 2 ? '#4D7EFF' : '#1A56FF',
              cursor: 'pointer',
            }}>
              {f.link}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
