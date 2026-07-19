'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../lib/api';
import { SUPPORTED_CRYPTOS, CRYPTO_ICONS, CryptoNetwork } from '../../../lib/cryptos';
import { FiPlus, FiRefreshCw, FiExternalLink } from 'react-icons/fi';

interface Settlement {
  id: string;
  amount: string;
  fee: string;
  netAmount: string;
  destinationAddress: string;
  status: string;
  txHash?: string | null;
  createdAt: string;
}

interface SettlementBalance {
  unsettled: string;
  settled: string;
}

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; border: string }> = {
  COMPLETED:  { label: 'Completed',  color: '#16A34A', bg: 'rgba(22,163,74,0.08)',  border: 'rgba(22,163,74,0.2)' },
  PROCESSING: { label: 'Processing', color: '#2563EB', bg: 'rgba(37,99,235,0.08)',  border: 'rgba(37,99,235,0.2)' },
  PENDING:    { label: 'Pending',    color: '#D97706', bg: 'rgba(217,119,6,0.08)',  border: 'rgba(217,119,6,0.2)' },
  FAILED:     { label: 'Failed',     color: '#DC2626', bg: 'rgba(220,38,38,0.08)',  border: 'rgba(220,38,38,0.2)' },
};

function StatusBadge({ status }: { status: string }) {
  const s = STATUS_CONFIG[status.toUpperCase()] ?? STATUS_CONFIG.PENDING;
  return (
    <span style={{
      fontSize: '10px', fontWeight: 500, textTransform: 'uppercase' as const,
      color: s.color, backgroundColor: s.bg,
      border: `0.5px solid ${s.border}`,
      padding: '2px 6px', borderRadius: '100px',
    }}>
      {s.label}
    </span>
  );
}

export default function SettlementsPage() {
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState('');
  const [destination, setDestination] = useState('');
  const [network, setNetwork] = useState<CryptoNetwork>('TRON');

  const { data: balance } = useQuery<SettlementBalance>({
    queryKey: ['settlement-balance'],
    queryFn: async () => {
      const res = await api.get('/api/invoices/stats');
      return {
        unsettled: res.data.unsettledBalance ?? '0',
        settled: res.data.withdrawable ?? '0',
      };
    },
  });

  const { data: settlements, isLoading: isSettlementsLoading } = useQuery<Settlement[]>({
    queryKey: ['settlements'],
    queryFn: async () => {
      const res = await api.get('/api/settlements');
      return res.data;
    },
  });

  const settlementMutation = useMutation({
    mutationFn: async (payload: { amount: number; destinationAddress: string; network: string }) => {
      const res = await api.post('/api/settlements', payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settlements'] });
      queryClient.invalidateQueries({ queryKey: ['settlement-balance'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
      setAmount('');
      setDestination('');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(amount);
    if (!amount || isNaN(numeric) || numeric <= 0) return;
    if (!destination.trim()) return;
    settlementMutation.mutate({ amount: numeric, destinationAddress: destination.trim(), network });
  };

  const selectedCrypto = SUPPORTED_CRYPTOS.find(c => c.network === network);

  return (
    <div style={{
      padding: '40px', maxWidth: '1200px', margin: '0 auto',
      fontFamily: "'Inter', sans-serif", color: '#0A0E1A', backgroundColor: '#F8FAFF',
    }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <div>
          <span style={{ fontSize: '11px', color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 500, display: 'block', marginBottom: '4px' }}>
            Payments
          </span>
          <h1 style={{ fontSize: '22px', fontWeight: 500, color: '#0A0E1A', margin: 0, letterSpacing: '-0.01em' }}>
            Settlement Flow
          </h1>
        </div>
        <button
          onClick={() => {
            queryClient.invalidateQueries({ queryKey: ['settlements'] });
            queryClient.invalidateQueries({ queryKey: ['settlement-balance'] });
          }}
          style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            width: '38px', height: '38px', backgroundColor: 'transparent',
            border: '0.5px solid #E8ECF4', borderRadius: '8px', cursor: 'pointer', color: '#64748B',
          }}
        >
          <FiRefreshCw size={16} strokeWidth={1.5} />
        </button>
      </div>

      {/* Main Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: '28px' }}>

        {/* Left Column */}
        <div style={{ gridColumn: 'span 7', display: 'flex', flexDirection: 'column', gap: '28px' }}>

          {/* Balances */}
          <div style={{ backgroundColor: '#FFFFFF', border: '0.5px solid #E8ECF4', borderRadius: '12px', padding: '20px' }}>
            <h2 style={{ fontSize: '14px', fontWeight: 500, color: '#0A0E1A', margin: '0 0 16px' }}>
              Available Balances
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              {[
                { label: 'Unsettled', value: balance?.unsettled, sub: 'Awaiting sweep' },
                { label: 'Settled',   value: balance?.settled,   sub: 'Ready to withdraw' },
              ].map(item => (
                <div key={item.label} style={{ backgroundColor: '#F8FAFF', border: '0.5px solid #E8ECF4', borderRadius: '8px', padding: '16px' }}>
                  <span style={{ fontSize: '11px', color: '#64748B', fontWeight: 500, textTransform: 'uppercase' as const, letterSpacing: '0.04em', display: 'block', marginBottom: '8px' }}>
                    {item.label}
                  </span>
                  <span style={{ fontSize: '24px', fontWeight: 300, color: '#0A0E1A', letterSpacing: '-0.01em', display: 'block' }}>
                    {parseFloat(item.value || '0').toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                  <span style={{ fontSize: '11px', color: '#64748B', marginTop: '4px', display: 'block' }}>{item.sub}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Form */}
          <div style={{ backgroundColor: '#FFFFFF', border: '0.5px solid #E8ECF4', borderRadius: '12px', padding: '20px' }}>
            <h2 style={{ fontSize: '14px', fontWeight: 500, color: '#0A0E1A', margin: '0 0 6px' }}>Initiate Settlement</h2>
            <p style={{ fontSize: '12px', color: '#64748B', margin: '0 0 20px' }}>
              Transfer cleared funds to your external wallet on any supported chain.
            </p>

            <form onSubmit={handleSubmit}>
              {/* Network Selector */}
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 500, color: '#64748B', textTransform: 'uppercase' as const, letterSpacing: '0.04em', marginBottom: '8px' }}>
                  Destination Network
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '8px' }}>
                  {SUPPORTED_CRYPTOS.map(crypto => (
                    <button
                      key={crypto.network}
                      type="button"
                      onClick={() => setNetwork(crypto.network as CryptoNetwork)}
                      style={{
                        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px',
                        padding: '10px 6px', borderRadius: '8px', cursor: 'pointer',
                        border: network === crypto.network
                          ? `1.5px solid ${crypto.color}`
                          : '0.5px solid #E8ECF4',
                        backgroundColor: network === crypto.network
                          ? `${crypto.color}10`
                          : 'transparent',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <span style={{ fontSize: '16px', color: crypto.color }}>
                        {CRYPTO_ICONS[crypto.network as CryptoNetwork]}
                      </span>
                      <span style={{ fontSize: '10px', fontWeight: 500, color: '#0A0E1A' }}>{crypto.symbol}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Amount */}
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 500, color: '#64748B', textTransform: 'uppercase' as const, letterSpacing: '0.04em', marginBottom: '6px' }}>
                  Amount (USDT)
                </label>
                <input
                  type="text"
                  placeholder="e.g. 500.00"
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  style={{
                    width: '100%', height: '38px', border: '0.5px solid #E8ECF4', borderRadius: '8px',
                    padding: '0 12px', fontSize: '13.5px', color: '#0A0E1A',
                    fontFamily: "'Inter', sans-serif", outline: 'none', boxSizing: 'border-box',
                  }}
                />
              </div>

              {/* Destination Address */}
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 500, color: '#64748B', textTransform: 'uppercase' as const, letterSpacing: '0.04em', marginBottom: '6px' }}>
                  {selectedCrypto?.name ?? network} Destination Address
                </label>
                <input
                  type="text"
                  placeholder={
                    network === 'BITCOIN' ? 'bc1q... or tb1q...' :
                    network === 'SOLANA'  ? 'Solana pubkey (base58)' :
                    network === 'TON'     ? 'EQ... or UQ...' :
                    network === 'BSC'     ? '0x...' :
                    'T...'
                  }
                  value={destination}
                  onChange={e => setDestination(e.target.value)}
                  style={{
                    width: '100%', height: '38px', border: '0.5px solid #E8ECF4', borderRadius: '8px',
                    padding: '0 12px', fontSize: '13px', color: '#0A0E1A',
                    fontFamily: 'monospace', outline: 'none', boxSizing: 'border-box',
                  }}
                />
              </div>

              {settlementMutation.isError && (
                <div style={{
                  backgroundColor: 'rgba(220,38,38,0.06)', border: '0.5px solid rgba(220,38,38,0.2)',
                  borderRadius: '8px', padding: '10px 12px', marginBottom: '16px',
                  fontSize: '12px', color: '#DC2626',
                }}>
                  {(settlementMutation.error as any)?.response?.data?.message ?? 'Settlement failed. Please try again.'}
                </div>
              )}

              <button
                type="submit"
                disabled={settlementMutation.isPending}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                  backgroundColor: settlementMutation.isPending ? '#94A3B8' : '#1A56FF',
                  color: '#FFFFFF', border: 'none', borderRadius: '8px',
                  width: '100%', height: '38px', fontSize: '13.5px', fontWeight: 500,
                  cursor: settlementMutation.isPending ? 'not-allowed' : 'pointer',
                  transition: 'background-color 0.15s ease',
                }}
              >
                <FiPlus size={16} strokeWidth={1.5} />
                {settlementMutation.isPending ? 'Broadcasting...' : `Settle via ${selectedCrypto?.symbol ?? network}`}
              </button>
            </form>
          </div>

        </div>

        {/* Right Column — History */}
        <div style={{ gridColumn: 'span 5' }}>
          <div style={{
            backgroundColor: '#FFFFFF', border: '0.5px solid #E8ECF4',
            borderRadius: '12px', padding: '20px', minHeight: '400px',
          }}>
            <h2 style={{ fontSize: '14px', fontWeight: 500, color: '#0A0E1A', margin: '0 0 20px' }}>
              Settlement Ledger
            </h2>

            {isSettlementsLoading ? (
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '200px', color: '#64748B' }}>
                <FiRefreshCw size={18} style={{ color: '#1A56FF', marginRight: '8px' }} />
                <span style={{ fontSize: '13px' }}>Loading...</span>
              </div>
            ) : !settlements || settlements.length === 0 ? (
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '200px', fontSize: '13px', color: '#64748B' }}>
                No settlements yet.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {settlements.map((item) => (
                  <div key={item.id} style={{
                    border: '0.5px solid #E8ECF4', borderRadius: '8px',
                    padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: '6px',
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '14px', fontWeight: 300, color: '#0A0E1A' }}>
                        {parseFloat(item.netAmount).toFixed(2)}&nbsp;
                        <span style={{ fontSize: '11px', color: '#64748B' }}>net</span>
                      </span>
                      <StatusBadge status={item.status} />
                    </div>

                    <div style={{ fontSize: '11px', color: '#64748B', fontFamily: 'monospace', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      → {item.destinationAddress}
                    </div>

                    {item.txHash && (
                      <a
                        href={item.txHash.startsWith('ton:') || item.txHash.startsWith('SIMULATED') ? undefined : `#`}
                        style={{ fontSize: '10px', color: '#1A56FF', display: 'flex', alignItems: 'center', gap: '4px', textDecoration: 'none' }}
                      >
                        <FiExternalLink size={10} />
                        {item.txHash.length > 32 ? item.txHash.substring(0, 20) + '…' : item.txHash}
                      </a>
                    )}

                    <div style={{ fontSize: '10px', color: '#64748B', display: 'flex', justifyContent: 'space-between' }}>
                      <span>Fee: {parseFloat(item.fee).toFixed(4)} USDT</span>
                      <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
