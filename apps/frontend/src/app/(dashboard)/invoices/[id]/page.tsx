'use client';

import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../../../lib/api';
import { useParams, useRouter } from 'next/navigation';
import {
  FiArrowLeft,
  FiClock,
  FiCopy,
  FiInfo,
  FiRefreshCw,
  FiArrowUpRight,
} from 'react-icons/fi';

interface InvoiceDetails {
  id: string;
  amount: string;
  amountPaid: string;
  status: string;
  currency: string;
  network?: string | null;
  cryptoAmount?: string | null;
  expiresAt: string;
  createdAt: string;
  walletAddress?: {
    address: string;
    network?: string;
  } | null;
  transactions: Array<{
    id: string;
    txHash: string;
    amount: string;
    status: string;
    confirmations: number;
    createdAt: string;
  }>;
}

export default function InvoiceDetailPage() {
  const params = useParams();
  const router = useRouter();
  const invoiceId = params.id as string;

  const [timeLeft, setTimeLeft] = useState<string>('');
  const [isCopied, setIsCopied] = useState(false);

  // Query invoice details
  const { data: invoice, isLoading, error } = useQuery<InvoiceDetails>({
    queryKey: ['invoice', invoiceId],
    queryFn: async () => {
      const res = await api.get(`/api/invoices/${invoiceId}`);
      return res.data;
    },
    refetchInterval: (query) => {
      const status = query.state.data?.status?.toUpperCase();
      return status === 'PENDING' || status === 'DETECTED' ? 5000 : false;
    },
  });

  // Expiration timer logic
  useEffect(() => {
    if (!invoice || invoice.status !== 'PENDING') return;

    const interval = setInterval(() => {
      const difference = +new Date(invoice.expiresAt) - +new Date();
      if (difference <= 0) {
        setTimeLeft('EXPIRED');
        clearInterval(interval);
        return;
      }

      const minutes = Math.floor((difference / 1000 / 60) % 60);
      const seconds = Math.floor((difference / 1000) % 60);
      
      setTimeLeft(
        `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`,
      );
    }, 1000);

    return () => clearInterval(interval);
  }, [invoice]);

  const copyAddress = () => {
    if (!invoice?.walletAddress?.address) return;
    navigator.clipboard.writeText(invoice.walletAddress.address);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  if (isLoading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', color: '#64748B', fontFamily: "'Inter', sans-serif" }}>
        <FiRefreshCw className="animate-spin" size={24} style={{ marginBottom: '12px', color: '#1A56FF' }} />
        <span style={{ fontSize: '13px' }}>Loading ledger...</span>
      </div>
    );
  }

  if (error || !invoice) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', padding: '24px', backgroundColor: '#F8FAFF', fontFamily: "'Inter', sans-serif" }}>
        <div style={{ backgroundColor: '#FFFFFF', border: '0.5px solid #E8ECF4', borderRadius: '12px', padding: '32px', width: '100%', maxWidth: '400px', textAlign: 'center' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 500, color: '#0A0E1A', margin: '0 0 8px' }}>Invoice not found</h3>
          <p style={{ fontSize: '12.5px', color: '#64748B', margin: '0 0 24px' }}>The requested invoice was not found on your account.</p>
          <button
            onClick={() => router.push('/dashboard')}
            style={{
              backgroundColor: '#1A56FF',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '8px',
              padding: '0 20px',
              height: '38px',
              fontSize: '13.5px',
              fontWeight: 500,
              cursor: 'pointer',
            }}
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const isConfirmed = invoice.status.toUpperCase() === 'COMPLETED' || invoice.status.toUpperCase() === 'CONFIRMED';
  const statusLabel = isConfirmed ? 'Confirmed' : invoice.status.toUpperCase() === 'EXPIRED' ? 'Expired' : 'Pending';

  return (
    <div style={{
      padding: '40px',
      maxWidth: '1000px',
      margin: '0 auto',
      fontFamily: "'Inter', sans-serif",
      color: '#0A0E1A',
      backgroundColor: '#F8FAFF',
    }}>
      
      {/* Back Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '32px',
      }}>
        <button
          onClick={() => router.push('/invoices')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            background: 'none',
            border: 'none',
            fontSize: '13px',
            color: '#64748B',
            cursor: 'pointer',
          }}
        >
          <FiArrowLeft size={16} strokeWidth={1.5} /> Back to Invoices
        </button>

        <button
          onClick={() => window.open(`/pay/${invoiceId}`, '_blank')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            backgroundColor: 'transparent',
            border: '0.5px solid #E8ECF4',
            borderRadius: '8px',
            padding: '0 16px',
            height: '34px',
            fontSize: '12.5px',
            color: '#0A0E1A',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = '#1A56FF'; }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = '#E8ECF4'; }}
        >
          Checkout Page <FiArrowUpRight size={14} />
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '28px' }}>
        
        {/* Left Side: Invoice info */}
        <div style={{
          backgroundColor: '#FFFFFF',
          border: '0.5px solid #E8ECF4',
          borderRadius: '12px',
          padding: '24px',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
            <div>
              <span style={{ fontSize: '11px', color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'block', marginBottom: '4px' }}>
                Invoice Record
              </span>
              <h2 style={{ fontSize: '16px', fontWeight: 500, color: '#0A0E1A', margin: 0, fontFamily: 'monospace' }}>
                {invoice.id}
              </h2>
            </div>
            
            {invoice.status === 'PENDING' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#64748B', fontFamily: 'monospace', border: '0.5px solid #E8ECF4', padding: '4px 10px', borderRadius: '6px' }}>
                <FiClock size={13} strokeWidth={1.5} />
                <span>{timeLeft}</span>
              </div>
            )}
          </div>

          {/* Large Status Display */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '16px',
            borderRadius: '8px',
            backgroundColor: isConfirmed ? 'rgba(93, 202, 165, 0.08)' : 'rgba(239, 159, 23, 0.08)',
            border: `0.5px solid ${isConfirmed ? 'rgba(93, 202, 165, 0.2)' : 'rgba(239, 159, 23, 0.2)'}`,
            marginBottom: '28px',
          }}>
            <div>
              <span style={{ fontSize: '11px', color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.02em', display: 'block' }}>
                Reconciliation state
              </span>
              <span style={{ fontSize: '14px', fontWeight: 500, color: '#0A0E1A', marginTop: '2px', display: 'block' }}>
                {isConfirmed ? 'Verified & Settled' : invoice.status.toUpperCase() === 'EXPIRED' ? 'Invoice expired' : 'Awaiting customer transfer'}
              </span>
            </div>
            <span style={{
              fontSize: '10px',
              fontWeight: 500,
              textTransform: 'uppercase',
              color: isConfirmed ? '#16A34A' : '#D97706',
              backgroundColor: isConfirmed ? 'rgba(93, 202, 165, 0.1)' : 'rgba(239, 159, 23, 0.1)',
              border: `0.5px solid ${isConfirmed ? 'rgba(93, 202, 165, 0.2)' : 'rgba(239, 159, 23, 0.2)'}`,
              padding: '3px 8px',
              borderRadius: '100px',
            }}>
              {statusLabel}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: 500, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '6px' }}>
                {invoice.network ? `${invoice.network} Deposit Wallet Address` : 'Payment Link'}
              </label>
              {invoice.walletAddress?.address ? (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#F8FAFF', border: '0.5px solid #E8ECF4', borderRadius: '8px', padding: '8px 12px' }}>
                  <span style={{ fontFamily: 'monospace', fontSize: '12px', color: '#0A0E1A', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
                    {invoice.walletAddress.address}
                  </span>
                  <button onClick={copyAddress} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B', padding: '0 0 0 12px' }}>
                    {isCopied ? <span style={{ fontSize: '9px', color: '#16A34A', fontWeight: 500 }}>Copied</span> : <FiCopy size={14} strokeWidth={1.5} />}
                  </button>
                </div>
              ) : (
                <div style={{ backgroundColor: '#F8FAFF', border: '0.5px solid #E8ECF4', borderRadius: '8px', padding: '12px', fontSize: '12.5px', color: '#64748B' }}>
                  Awaiting checkout. Provide checkout page to user.
                </div>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div style={{ backgroundColor: '#F8FAFF', border: '0.5px solid #E8ECF4', borderRadius: '8px', padding: '16px' }}>
                <span style={{ fontSize: '11px', color: '#64748B', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.04em', display: 'block', marginBottom: '4px' }}>
                  Total Invoice Price
                </span>
                <span style={{ fontSize: '22px', fontWeight: 300, color: '#0A0E1A' }}>
                  {parseFloat(invoice.amount).toFixed(2)}
                </span>
                <span style={{ fontSize: '11px', color: '#64748B', marginLeft: '4px' }}>USDT</span>
              </div>

              <div style={{ backgroundColor: '#F8FAFF', border: '0.5px solid #E8ECF4', borderRadius: '8px', padding: '16px' }}>
                <span style={{ fontSize: '11px', color: '#64748B', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.04em', display: 'block', marginBottom: '4px' }}>
                  Received Amount
                </span>
                <span style={{ fontSize: '22px', fontWeight: 300, color: '#0A0E1A' }}>
                  {parseFloat(invoice.amountPaid).toFixed(2)}
                </span>
                <span style={{ fontSize: '11px', color: '#64748B', marginLeft: '4px' }}>USDT</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Audit Logs */}
        <div style={{
          backgroundColor: '#FFFFFF',
          border: '0.5px solid #E8ECF4',
          borderRadius: '12px',
          padding: '24px',
          minHeight: '300px',
        }}>
          <h3 style={{ fontSize: '14px', fontWeight: 500, color: '#0A0E1A', margin: '0 0 20px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <FiInfo size={16} strokeWidth={1.5} color="#64748B" /> Audit Log
          </h3>

          {!invoice.transactions || invoice.transactions.length === 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '160px', color: '#64748B', textAlign: 'center' }}>
              <span style={{ fontSize: '12.5px' }}>Listening to blockchain node...</span>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {invoice.transactions.map((tx) => (
                <div
                  key={tx.id}
                  style={{
                    border: '0.5px solid #E8ECF4',
                    borderRadius: '8px',
                    padding: '12px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontFamily: 'monospace', fontSize: '11.5px', color: '#64748B', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '120px' }}>
                      {tx.txHash}
                    </span>
                    <a
                      href={`https://shasta.trongrid.io/transaction/${tx.txHash}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: '#1A56FF', textDecoration: 'none', fontSize: '11.5px' }}
                    >
                      Inspect
                    </a>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#64748B' }}>
                    <span>Confirmations: {tx.confirmations}/19</span>
                    <span>{parseFloat(tx.amount).toFixed(2)} USDT</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
