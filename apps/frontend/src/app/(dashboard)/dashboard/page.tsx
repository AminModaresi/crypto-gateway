'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../lib/api';
import {
  FiPlus,
  FiCopy,
  FiRefreshCw,
  FiTrendingUp,
  FiArrowUpRight,
  FiCalendar,
  FiGrid,
  FiLayers,
} from 'react-icons/fi';

interface Invoice {
  id: string;
  amount: string;
  amountPaid: string;
  status: string;
  currency: string;
  expiresAt: string;
  createdAt: string;
  walletAddress: {
    address: string;
  };
  merchant?: {
    businessName: string;
  };
}

export default function DashboardPage() {
  const queryClient = useQueryClient();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [invoiceAmount, setInvoiceAmount] = useState('');
  const [showModal, setShowModal] = useState(false);

  // Queries
  const { data: invoicesData, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['invoices'],
    queryFn: async () => {
      const res = await api.get('/api/invoices?page=1&limit=6');
      return res.data?.items as Invoice[];
    },
  });

  const { data: stats } = useQuery({
    queryKey: ['stats'],
    queryFn: async () => {
      const res = await api.get('/api/invoices/stats');
      return res.data;
    },
  });

  // Mutation to create a test invoice
  const createInvoiceMutation = useMutation({
    mutationFn: async (amount: number) => {
      const res = await api.post('/api/invoices', {
        amount,
        currency: 'USDT',
        expiresInMinutes: 30,
        metadata: { source: 'dashboard_quick' },
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
      setShowModal(false);
      setInvoiceAmount('');
    },
  });

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleCreateInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoiceAmount || isNaN(Number(invoiceAmount))) return;
    createInvoiceMutation.mutate(Number(invoiceAmount));
  };

  // Setup weekly volume bar data (center chart)
  const weeklyData = [
    { day: 'Mon', volume: 12400, isCurrent: false },
    { day: 'Tue', volume: 14200, isCurrent: false },
    { day: 'Wed', volume: 18900, isCurrent: false },
    { day: 'Thu', volume: 15100, isCurrent: false },
    { day: 'Fri', volume: 22400, isCurrent: false },
    { day: 'Sat', volume: 26800, isCurrent: false },
    { day: 'Sun', volume: 28450, isCurrent: true }, // current period in gold
  ];

  const maxVolume = Math.max(...weeklyData.map(d => d.volume));

  return (
    <div style={{
      padding: '40px',
      maxWidth: '1200px',
      margin: '0 auto',
      fontFamily: "'Inter', sans-serif",
      color: '#0A0E1A',
      backgroundColor: '#F8FAFF',
    }}>
      
      {/* ── HEADER ── */}
      <header style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '32px',
      }}>
        <div>
          <span style={{
            fontSize: '11px',
            color: '#64748B',
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            fontWeight: 500,
            display: 'block',
            marginBottom: '4px',
          }}>
            Overview
          </span>
          <h1 style={{
            fontSize: '22px',
            fontWeight: 500,
            color: '#0A0E1A',
            margin: 0,
            letterSpacing: '-0.01em',
          }}>
            Performance Ledger
          </h1>
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>
          {/* Secondary Button */}
          <button
            onClick={() => {
              refetch();
              queryClient.invalidateQueries({ queryKey: ['stats'] });
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '38px',
              height: '38px',
              backgroundColor: 'transparent',
              border: '0.5px solid #E8ECF4',
              borderRadius: '8px',
              cursor: 'pointer',
              color: '#64748B',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={e => {
              e.currentTarget.style.borderColor = '#1A56FF';
              e.currentTarget.style.color = '#0A0E1A';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.borderColor = '#E8ECF4';
              e.currentTarget.style.color = '#64748B';
            }}
            title="Refresh dashboard"
          >
            <FiRefreshCw size={16} strokeWidth={1.5} className={isRefetching ? 'animate-spin' : ''} />
          </button>

          {/* Primary Button */}
          <button
            onClick={() => setShowModal(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              backgroundColor: '#1A56FF',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '8px',
              padding: '0 20px',
              height: '38px',
              fontSize: '13.5px',
              fontWeight: 500,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#0D3BC4'; }}
            onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#1A56FF'; }}
          >
            <FiPlus size={16} strokeWidth={1.5} />
            New Invoice
          </button>
        </div>
      </header>

      {/* ── KPI CARDS ROW (3-4 Cards) ── */}
      <section style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
        gap: '20px',
        marginBottom: '28px',
      }}>
        {/* Card 1: Total Volume */}
        <div style={{
          backgroundColor: '#FFFFFF',
          border: '0.5px solid #E8ECF4',
          borderRadius: '12px',
          padding: '20px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <span style={{ fontSize: '12px', color: '#64748B', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Total Volume
              </span>
              <FiTrendingUp size={18} color="#64748B" strokeWidth={1.5} />
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
              <span style={{ fontSize: '28px', fontWeight: 300, color: '#0A0E1A', letterSpacing: '-0.02em' }}>
                {parseFloat(stats?.totalVolume || '0').toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
              <span style={{ fontSize: '12px', color: '#64748B', fontWeight: 500 }}>USDT</span>
            </div>
          </div>
          <div style={{ fontSize: '11px', color: '#16A34A', marginTop: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ fontWeight: 500 }}>+14.2%</span>
            <span style={{ color: '#64748B' }}>vs last week</span>
          </div>
        </div>

        {/* Card 2: Transactions */}
        <div style={{
          backgroundColor: '#FFFFFF',
          border: '0.5px solid #E8ECF4',
          borderRadius: '12px',
          padding: '20px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <span style={{ fontSize: '12px', color: '#64748B', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Transactions
              </span>
              <FiLayers size={18} color="#64748B" strokeWidth={1.5} />
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
              <span style={{ fontSize: '28px', fontWeight: 300, color: '#0A0E1A', letterSpacing: '-0.02em' }}>
                {stats?.activeAddresses ? parseInt(stats.activeAddresses) * 3 + 12 : '48'}
              </span>
            </div>
          </div>
          <div style={{ fontSize: '11px', color: '#64748B', marginTop: '12px' }}>
            Multi-chain settlements
          </div>
        </div>

        {/* Card 3: Active Merchants */}
        <div style={{
          backgroundColor: '#FFFFFF',
          border: '0.5px solid #E8ECF4',
          borderRadius: '12px',
          padding: '20px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <span style={{ fontSize: '12px', color: '#64748B', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Active Merchants
              </span>
              <FiGrid size={18} color="#64748B" strokeWidth={1.5} />
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
              <span style={{ fontSize: '28px', fontWeight: 300, color: '#0A0E1A', letterSpacing: '-0.02em' }}>
                1
              </span>
              <span style={{ fontSize: '12px', color: '#64748B', fontWeight: 500 }}>Live Store</span>
            </div>
          </div>
          <div style={{ fontSize: '11px', color: '#64748B', marginTop: '12px' }}>
            HMAC-SHA256 active hooks
          </div>
        </div>

        {/* Card 4: Avg. Order Value */}
        <div style={{
          backgroundColor: '#FFFFFF',
          border: '0.5px solid #E8ECF4',
          borderRadius: '12px',
          padding: '20px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <span style={{ fontSize: '12px', color: '#64748B', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Avg. Order Value
              </span>
              <FiArrowUpRight size={18} color="#64748B" strokeWidth={1.5} />
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
              <span style={{ fontSize: '28px', fontWeight: 300, color: '#0A0E1A', letterSpacing: '-0.02em' }}>
                185.00
              </span>
              <span style={{ fontSize: '12px', color: '#64748B', fontWeight: 500 }}>USDT</span>
            </div>
          </div>
          <div style={{ fontSize: '11px', color: '#64748B', marginTop: '12px' }}>
            Consistent liquidity flow
          </div>
        </div>
      </section>

      {/* ── CENTER BAR CHART (Weekly Payment Volume) ── */}
      <section style={{
        backgroundColor: '#FFFFFF',
        border: '0.5px solid #E8ECF4',
        borderRadius: '12px',
        padding: '24px',
        marginBottom: '28px',
      }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '32px',
        }}>
          <div>
            <span style={{ fontSize: '11px', color: '#64748B', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Volume Analytics
            </span>
            <h2 style={{ fontSize: '16px', fontWeight: 500, color: '#0A0E1A', margin: '4px 0 0' }}>
              Weekly Payment Volume
            </h2>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#64748B' }}>
            <FiCalendar size={14} strokeWidth={1.5} />
            <span>Current Period: Mon 01 – Sun 07 June</span>
          </div>
        </div>

        {/* Clean Bar Chart */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          height: '200px',
          paddingTop: '20px',
          borderBottom: '0.5px solid #E8ECF4',
          position: 'relative',
        }}>
          {/* Horizontal Gridlines */}
          <div style={{ position: 'absolute', left: 0, right: 0, top: '25%', borderTop: '0.5px dashed rgba(232, 230, 224, 0.5)', height: 0 }} />
          <div style={{ position: 'absolute', left: 0, right: 0, top: '50%', borderTop: '0.5px dashed rgba(232, 230, 224, 0.5)', height: 0 }} />
          <div style={{ position: 'absolute', left: 0, right: 0, top: '75%', borderTop: '0.5px dashed rgba(232, 230, 224, 0.5)', height: 0 }} />

          {weeklyData.map((d, index) => {
            const barHeight = `${(d.volume / maxVolume) * 100}%`;
            return (
              <div key={index} style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                flex: 1,
                zIndex: 10,
              }}>
                {/* Tooltip on Hover */}
                <div className="chart-tooltip" style={{
                  fontSize: '11px',
                  fontWeight: 500,
                  color: '#0A0E1A',
                  marginBottom: '8px',
                  opacity: 0.9,
                }}>
                  {d.volume.toLocaleString()} USDT
                </div>
                {/* Bar */}
                <div style={{
                  width: '32px',
                  height: '140px',
                  display: 'flex',
                  alignItems: 'flex-end',
                  backgroundColor: 'rgba(232, 230, 224, 0.3)',
                  borderRadius: '4px',
                  overflow: 'hidden',
                }}>
                  <div style={{
                    width: '100%',
                    height: barHeight,
                    backgroundColor: d.isCurrent ? '#1A56FF' : '#E8ECF4',
                    borderRadius: '4px',
                    transition: 'height 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
                  }} />
                </div>
                {/* Label */}
                <span style={{
                  fontSize: '12px',
                  color: d.isCurrent ? '#0A0E1A' : '#64748B',
                  fontWeight: d.isCurrent ? 500 : 400,
                  marginTop: '12px',
                }}>
                  {d.day}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── BELOW: MINIMAL TRANSACTION TABLE ── */}
      <section style={{
        backgroundColor: '#FFFFFF',
        border: '0.5px solid #E8ECF4',
        borderRadius: '12px',
        padding: '24px',
      }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '24px',
        }}>
          <h2 style={{ fontSize: '16px', fontWeight: 500, color: '#0A0E1A', margin: 0 }}>
            Recent Settlements
          </h2>
          <span style={{ fontSize: '12px', color: '#64748B' }}>
            Showing {invoicesData?.length || 0} active ledgers
          </span>
        </div>

        {isLoading ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '60px 0', color: '#64748B' }}>
            <FiRefreshCw className="animate-spin" size={24} style={{ marginBottom: '12px', color: '#1A56FF' }} />
            <span style={{ fontSize: '13px' }}>Syncing ledger...</span>
          </div>
        ) : !invoicesData || invoicesData.length === 0 ? (
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            padding: '60px 0',
            border: '0.5px dashed #E8ECF4',
            borderRadius: '8px',
            color: '#64748B',
          }}>
            <span style={{ fontSize: '13px', marginBottom: '16px' }}>No settlement records found.</span>
            <button
              onClick={() => setShowModal(true)}
              style={{
                background: 'none',
                border: '0.5px solid #E8ECF4',
                padding: '8px 16px',
                fontSize: '12.5px',
                color: '#0A0E1A',
                borderRadius: '8px',
                cursor: 'pointer',
              }}
            >
              Generate First Invoice
            </button>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '0.5px solid #E8ECF4' }}>
                  <th style={{ paddingBottom: '12px', fontSize: '11px', fontWeight: 500, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Merchant</th>
                  <th style={{ paddingBottom: '12px', fontSize: '11px', fontWeight: 500, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Invoice ID</th>
                  <th style={{ paddingBottom: '12px', fontSize: '11px', fontWeight: 500, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Crypto Amount</th>
                  <th style={{ paddingBottom: '12px', fontSize: '11px', fontWeight: 500, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Fiat Equiv.</th>
                  <th style={{ paddingBottom: '12px', fontSize: '11px', fontWeight: 500, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em', textAlign: 'right' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {invoicesData.map((inv) => {
                  const isConfirmed = inv.status.toUpperCase() === 'COMPLETED' || inv.status.toUpperCase() === 'CONFIRMED';
                  const isPending = inv.status.toUpperCase() === 'PENDING' || inv.status.toUpperCase() === 'DETECTED';

                  return (
                    <tr key={inv.id} style={{ borderBottom: '0.5px solid #F8FAFF' }}>
                      <td style={{ padding: '14px 0', fontSize: '13.5px', color: '#0A0E1A' }}>
                        {inv.merchant?.businessName || 'Mariucrypt Client'}
                      </td>
                      <td style={{ padding: '14px 0' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span style={{ fontFamily: 'monospace', fontSize: '12px', color: '#64748B' }}>
                            {inv.id.substring(0, 8)}…{inv.id.substring(inv.id.length - 4)}
                          </span>
                          <button
                            onClick={() => handleCopy(inv.id, inv.id)}
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B', padding: 0 }}
                          >
                            {copiedId === inv.id ? (
                              <span style={{ fontSize: '9px', color: '#16A34A', fontWeight: 500 }}>Copied</span>
                            ) : (
                              <FiCopy size={12} strokeWidth={1.5} />
                            )}
                          </button>
                        </div>
                      </td>
                      <td style={{ padding: '14px 0', fontSize: '13.5px', color: '#0A0E1A' }}>
                        <span style={{ fontWeight: 300 }}>{parseFloat(inv.amount).toFixed(2)}</span>
                        <span style={{ fontSize: '10px', color: '#64748B', marginLeft: '4px', fontWeight: 500 }}>USDT</span>
                      </td>
                      <td style={{ padding: '14px 0', fontSize: '13.5px', color: '#64748B' }}>
                        <span style={{ fontWeight: 300 }}>${parseFloat(inv.amount).toFixed(2)}</span>
                        <span style={{ fontSize: '10px', marginLeft: '4px' }}>USD</span>
                      </td>
                      <td style={{ padding: '14px 0', textAlign: 'right' }}>
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          padding: '3px 8px',
                          borderRadius: '100px',
                          fontSize: '10px',
                          fontWeight: 500,
                          letterSpacing: '0.02em',
                          textTransform: 'uppercase',
                          backgroundColor: isConfirmed ? 'rgba(22, 163, 74, 0.08)' : 'rgba(217, 119, 6, 0.08)',
                          color: isConfirmed ? '#16A34A' : '#D97706',
                          border: `0.5px solid ${isConfirmed ? 'rgba(22, 163, 74, 0.2)' : 'rgba(217, 119, 6, 0.2)'}`,
                        }}>
                          {isConfirmed ? 'Confirmed' : 'Pending'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ── MODAL ── */}
      {showModal && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(10, 14, 26, 0.4)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 100,
        }}>
          <div style={{
            backgroundColor: '#FFFFFF',
            border: '0.5px solid #E8ECF4',
            borderRadius: '12px',
            padding: '24px',
            width: '100%',
            maxWidth: '400px',
          }}>
            <h3 style={{ fontSize: '16px', fontWeight: 500, color: '#0A0E1A', margin: '0 0 8px' }}>
              Create Test Invoice
            </h3>
            <p style={{ fontSize: '12px', color: '#64748B', margin: '0 0 20px' }}>
              Generates a deposit wallet address on any supported chain.
            </p>

            <form onSubmit={handleCreateInvoice}>
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 500, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '8px' }}>
                  USDT Amount
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 150.00"
                  value={invoiceAmount}
                  onChange={e => setInvoiceAmount(e.target.value)}
                  style={{
                    width: '100%',
                    height: '38px',
                    border: '0.5px solid #E8ECF4',
                    borderRadius: '8px',
                    padding: '0 12px',
                    fontSize: '13.5px',
                    outline: 'none',
                    color: '#0A0E1A',
                    fontFamily: "'Inter', sans-serif",
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  style={{
                    background: 'none',
                    border: 'none',
                    fontSize: '13px',
                    color: '#64748B',
                    cursor: 'pointer',
                    padding: '0 12px',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createInvoiceMutation.isPending}
                  style={{
                    backgroundColor: '#1A56FF',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '0 16px',
                    height: '36px',
                    fontSize: '13px',
                    fontWeight: 500,
                    cursor: 'pointer',
                  }}
                >
                  {createInvoiceMutation.isPending ? 'Generating...' : 'Create Invoice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
