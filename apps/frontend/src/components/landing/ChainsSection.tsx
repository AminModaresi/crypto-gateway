'use client';

const CHAINS = [
  { symbol: '₿', name: 'Bitcoin', ticker: 'BTC', color: '#F7931A', bg: '#FFF8F0' },
  { symbol: '◆', name: 'BNB Chain', ticker: 'BNB', color: '#F0B90B', bg: '#FFFBEB' },
  { symbol: '◎', name: 'Solana', ticker: 'SOL', color: '#9945FF', bg: '#F5F0FF' },
  { symbol: '💎', name: 'TON', ticker: 'TON', color: '#0098EA', bg: '#F0F9FF' },
  { symbol: '₮', name: 'USDT TRC20', ticker: 'USDT', color: '#26A17B', bg: '#F0FDF7' },
  { symbol: 'Ξ', name: 'Ethereum', ticker: 'ETH', color: '#627EEA', bg: '#F0F2FF' },
  { symbol: '⬡', name: 'Polygon', ticker: 'MATIC', color: '#8247E5', bg: '#F5F0FF' },
  { symbol: '✦', name: 'Avalanche', ticker: 'AVAX', color: '#E84142', bg: '#FFF0F0' },
  { symbol: '●', name: 'Arbitrum', ticker: 'ARB', color: '#2D374B', bg: '#F5F7FA' },
  { symbol: '◉', name: 'Optimism', ticker: 'OP', color: '#FF0420', bg: '#FFF0F1' },
  { symbol: '◈', name: 'Cosmos', ticker: 'ATOM', color: '#2E3148', bg: '#F5F5F9' },
  { symbol: '▲', name: 'Stacks', ticker: 'STX', color: '#5546FF', bg: '#F3F2FF' },
];

export default function ChainsSection() {
  return (
    <section id="chains" style={{
      maxWidth: '1200px',
      margin: '0 auto',
      padding: '96px 24px',
      textAlign: 'center',
    }}>
      {/* Label */}
      <div style={{ marginBottom: '16px' }}>
        <span style={{
          fontSize: '11px', fontWeight: 700, color: '#1A56FF',
          textTransform: 'uppercase', letterSpacing: '0.1em',
        }}>
          Multi-chain
        </span>
      </div>

      {/* Headline */}
      <h2 style={{
        fontSize: '40px',
        fontWeight: 800,
        lineHeight: '1.1',
        letterSpacing: '-0.03em',
        color: '#0A0E1A',
        margin: '0 0 12px',
      }}>
        40+ tokens across 12 chains.
      </h2>
      <p style={{
        fontSize: '16px',
        color: '#64748B',
        margin: '0 auto 56px',
        maxWidth: '480px',
        lineHeight: '1.6',
      }}>
        Your customers can pay with whatever crypto they hold. We handle all the conversion and settlement complexity.
      </p>

      {/* Chain grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(6, 1fr)',
        gap: '12px',
        maxWidth: '900px',
        margin: '0 auto',
      }}
      className="landing-6col-grid"
      >
        {CHAINS.map((chain) => (
          <div
            key={chain.ticker}
            style={{
              padding: '16px 8px',
              borderRadius: '10px',
              border: '1px solid #F1F5F9',
              backgroundColor: '#FAFAFA',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '8px',
              transition: 'border-color 0.15s, box-shadow 0.15s, background 0.15s',
              cursor: 'default',
            }}
            onMouseEnter={e => {
              const el = e.currentTarget as HTMLDivElement;
              el.style.borderColor = chain.color + '40';
              el.style.backgroundColor = chain.bg;
              el.style.boxShadow = `0 4px 16px ${chain.color}18`;
            }}
            onMouseLeave={e => {
              const el = e.currentTarget as HTMLDivElement;
              el.style.borderColor = '#F1F5F9';
              el.style.backgroundColor = '#FAFAFA';
              el.style.boxShadow = 'none';
            }}
          >
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              backgroundColor: chain.bg,
              border: `1px solid ${chain.color}30`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '16px',
              fontWeight: 700,
              color: chain.color,
            }}>
              {chain.symbol}
            </div>
            <div>
              <div style={{ fontSize: '11px', fontWeight: 700, color: '#0A0E1A' }}>{chain.ticker}</div>
              <div style={{ fontSize: '9.5px', color: '#94A3B8', marginTop: '1px' }}>{chain.name}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
