'use client';

const STEPS = [
  {
    num: '01',
    title: 'Create an invoice',
    desc: 'Specify the amount and supported currencies. Our system derives a unique on-chain address for each invoice automatically.',
  },
  {
    num: '02',
    title: 'Customer pays crypto',
    desc: 'Share the payment link or embed our checkout. Customers choose their preferred coin and send funds to the generated address.',
  },
  {
    num: '03',
    title: 'Settle your money',
    desc: 'Funds are detected and confirmed on-chain. Webhook events fire instantly so your system knows the moment payment lands.',
  },
];

export default function HowItWorksSection() {
  return (
    <section style={{
      backgroundColor: '#F8FAFC',
      borderTop: '1px solid #F1F5F9',
      borderBottom: '1px solid #F1F5F9',
      padding: '96px 24px',
    }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        {/* Label */}
        <div style={{ marginBottom: '16px' }}>
          <span style={{
            fontSize: '11px', fontWeight: 700, color: '#1A56FF',
            textTransform: 'uppercase', letterSpacing: '0.1em',
          }}>
            How it works
          </span>
        </div>

        {/* Headline */}
        <h2 style={{
          fontSize: '40px',
          fontWeight: 800,
          lineHeight: '1.1',
          letterSpacing: '-0.03em',
          color: '#0A0E1A',
          margin: '0 0 56px',
        }}>
          From customer to settled,
          <br />in seconds.
        </h2>

        {/* Steps */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '40px',
        }}
        className="landing-3col-grid"
        >
          {STEPS.map((step, i) => (
            <div key={i} style={{ position: 'relative' }}>
              {/* Connector line */}
              {i < STEPS.length - 1 && (
                <div style={{
                  position: 'absolute',
                  top: '24px',
                  left: 'calc(100% - 20px)',
                  width: '40px',
                  height: '1px',
                  backgroundColor: '#E2E8F0',
                  zIndex: 0,
                }} />
              )}

              {/* Step number */}
              <div style={{
                fontSize: '40px',
                fontWeight: 800,
                color: '#1A56FF',
                letterSpacing: '-0.04em',
                lineHeight: 1,
                marginBottom: '20px',
                opacity: 0.9,
              }}>
                {step.num}
              </div>

              <h3 style={{
                fontSize: '18px',
                fontWeight: 700,
                color: '#0A0E1A',
                margin: '0 0 12px',
                letterSpacing: '-0.01em',
              }}>
                {step.title}
              </h3>

              <p style={{
                fontSize: '14px',
                lineHeight: '1.7',
                color: '#64748B',
                margin: 0,
              }}>
                {step.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
