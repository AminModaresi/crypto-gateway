'use client';

const STATS = [
  {
    value: '$2.4B',
    label: 'Total volume processed',
    sub: 'Across all chains',
  },
  {
    value: '12,400+',
    label: 'Active merchants',
    sub: 'Growing 40% MoM',
  },
  {
    value: '0.8s',
    label: 'Median detection time',
    sub: 'From broadcast to confirm',
  },
  {
    value: '0.5%',
    label: 'Platform fee',
    sub: 'No hidden charges',
  },
];

export default function StatsSection() {
  return (
    <section id="stats" style={{
      backgroundColor: '#0A0E1A',
      padding: '96px 24px',
    }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        {/* Label */}
        <div style={{ marginBottom: '16px' }}>
          <span style={{
            fontSize: '11px', fontWeight: 700, color: '#4D7EFF',
            textTransform: 'uppercase', letterSpacing: '0.1em',
          }}>
            By the numbers
          </span>
        </div>

        {/* Headline */}
        <h2 style={{
          fontSize: '40px',
          fontWeight: 800,
          lineHeight: '1.1',
          letterSpacing: '-0.03em',
          color: '#F1F5F9',
          margin: '0 0 56px',
          maxWidth: '560px',
        }}>
          Powering crypto commerce at scale.
        </h2>

        {/* Stats grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: '24px',
        }}
        className="landing-stats-grid"
        >
          {STATS.map((s, i) => (
            <div
              key={i}
              style={{
                padding: '28px',
                borderRadius: '12px',
                border: '1px solid #1E2D45',
                backgroundColor: '#0F1624',
                transition: 'border-color 0.2s',
              }}
              onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.borderColor = '#1A56FF40'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.borderColor = '#1E2D45'; }}
            >
              <div style={{
                fontSize: '36px',
                fontWeight: 700,
                color: '#F1F5F9',
                letterSpacing: '-0.03em',
                lineHeight: 1,
                marginBottom: '8px',
              }}>
                {s.value}
              </div>
              <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#94A3B8', marginBottom: '4px' }}>
                {s.label}
              </div>
              <div style={{ fontSize: '11.5px', color: '#475569' }}>
                {s.sub}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
