'use client';

export default function TrustedBySection() {
  const companies = [
    'Distributed', 'CommStore', 'Dialr', 'Nucleus', 'Peribus', 'Quantumy',
  ];

  return (
    <section style={{
      borderTop: '1px solid #F1F5F9',
      borderBottom: '1px solid #F1F5F9',
      backgroundColor: '#FAFAFA',
      padding: '20px 24px',
    }}>
      <div style={{
        maxWidth: '1200px',
        margin: '0 auto',
        display: 'flex',
        alignItems: 'center',
        gap: '32px',
        justifyContent: 'center',
        flexWrap: 'wrap',
      }}>
        <span style={{ fontSize: '11px', fontWeight: 600, color: '#CBD5E1', textTransform: 'uppercase', letterSpacing: '0.08em', flexShrink: 0 }}>
          Trusted by
        </span>
        {companies.map((name) => (
          <span key={name} style={{
            fontSize: '13px',
            fontWeight: 600,
            color: '#94A3B8',
            letterSpacing: '-0.01em',
            transition: 'color 0.15s',
            cursor: 'default',
          }}
            onMouseEnter={e => { (e.currentTarget as HTMLSpanElement).style.color = '#475569'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLSpanElement).style.color = '#94A3B8'; }}
          >
            {name}
          </span>
        ))}
      </div>
    </section>
  );
}
