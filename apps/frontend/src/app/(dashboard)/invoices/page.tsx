'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../lib/api';
import { useRouter } from 'next/navigation';
import {
  FiPlus,
  FiCopy,
  FiRefreshCw,
  FiChevronLeft,
  FiChevronRight,
  FiLink,
} from 'react-icons/fi';

interface Invoice {
  id: string;
  amount: string;
  amountPaid: string;
  status: string;
  currency: string;
  network?: string | null;
  expiresAt: string;
  createdAt: string;
  walletAddress?: {
    address: string;
    network?: string;
  } | null;
}

interface InvoicesResponse {
  items: Invoice[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export default function InvoicesPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  
  // Creation form state
  const [amount, setAmount] = useState('');
  const [expiresInMinutes, setExpiresInMinutes] = useState('30');
  const [metadata, setMetadata] = useState('');

  // Fetch paginated invoices
  const { data, isLoading, refetch, isRefetching } = useQuery<InvoicesResponse>({
    queryKey: ['invoices-list', page],
    queryFn: async () => {
      const res = await api.get(`/api/invoices?page=${page}&limit=8`);
      return res.data;
    },
  });

  // Create invoice mutation
  const createInvoiceMutation = useMutation({
    mutationFn: async (payload: { amount: number; expiresInMinutes: number; metadata?: any }) => {
      const res = await api.post('/api/invoices', {
        amount: payload.amount,
        currency: 'USDT',
        expiresInMinutes: payload.expiresInMinutes,
        metadata: payload.metadata,
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices-list'] });
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      setShowModal(false);
      setAmount('');
      setExpiresInMinutes('30');
      setMetadata('');
    },
  });

  const handleCopy = (e: React.MouseEvent, text: string, id: string) => {
    e.stopPropagation();
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleCreateInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || isNaN(Number(amount))) return;
    
    let parsedMetadata = {};
    try {
      if (metadata.trim()) {
        parsedMetadata = JSON.parse(metadata);
      }
    } catch {
      parsedMetadata = { memo: metadata };
    }

    createInvoiceMutation.mutate({
      amount: Number(amount),
      expiresInMinutes: Number(expiresInMinutes) || 30,
      metadata: parsedMetadata,
    });
  };

  return (
    <div style={{
      padding: '40px',
      maxWidth: '1200px',
      margin: '0 auto',
      fontFamily: "'Inter', sans-serif",
      color: '#0A0E1A',
      backgroundColor: '#F8FAFF',
    }}>
      
      {/* Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '32px',
      }}>
        <div>
          <span style={{ fontSize: '11px', color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 500, display: 'block', marginBottom: '4px' }}>
            Invoices
          </span>
          <h1 style={{ fontSize: '22px', fontWeight: 500, color: '#0A0E1A', margin: 0, letterSpacing: '-0.01em' }}>
            Merchant Invoices
          </h1>
        </div>
        
        <div style={{ display: 'flex', gap: '12px' }}>
          <button
            onClick={() => refetch()}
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
          >
            <FiRefreshCw size={16} strokeWidth={1.5} className={isRefetching ? 'animate-spin' : ''} />
          </button>
          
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
            Create Invoice
          </button>
        </div>
      </div>

      {/* Main Table Card */}
      <div style={{
        backgroundColor: '#FFFFFF',
        border: '0.5px solid #E8ECF4',
        borderRadius: '12px',
        padding: '24px',
      }}>
        {isLoading ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '80px 0', color: '#64748B' }}>
            <FiRefreshCw className="animate-spin" size={24} style={{ marginBottom: '12px', color: '#1A56FF' }} />
            <span style={{ fontSize: '13px' }}>Syncing ledger...</span>
          </div>
        ) : !data || data.items.length === 0 ? (
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            padding: '60px 0',
            border: '0.5px dashed #E8ECF4',
            borderRadius: '8px',
            color: '#64748B',
          }}>
            <span style={{ fontSize: '13px', marginBottom: '16px' }}>No invoices registered yet.</span>
            <button
              onClick={() => setShowModal(true)}
              style={{
                backgroundColor: 'transparent',
                border: '0.5px solid #E8ECF4',
                padding: '8px 16px',
                fontSize: '12.5px',
                color: '#0A0E1A',
                borderRadius: '8px',
                cursor: 'pointer',
              }}
            >
              Create first invoice
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '0.5px solid #E8ECF4' }}>
                    <th style={{ paddingBottom: '12px', fontSize: '11px', fontWeight: 500, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Invoice ID</th>
                    <th style={{ paddingBottom: '12px', fontSize: '11px', fontWeight: 500, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Deposit Address</th>
                    <th style={{ paddingBottom: '12px', fontSize: '11px', fontWeight: 500, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Amount</th>
                    <th style={{ paddingBottom: '12px', fontSize: '11px', fontWeight: 500, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Network</th>
                    <th style={{ paddingBottom: '12px', fontSize: '11px', fontWeight: 500, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Paid</th>
                    <th style={{ paddingBottom: '12px', fontSize: '11px', fontWeight: 500, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Status</th>
                    <th style={{ paddingBottom: '12px', fontSize: '11px', fontWeight: 500, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em', textAlign: 'right' }}>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((inv) => {
                    const isConfirmed = inv.status.toUpperCase() === 'COMPLETED' || inv.status.toUpperCase() === 'CONFIRMED';
                    return (
                      <tr
                        key={inv.id}
                        onClick={() => router.push(`/invoices/${inv.id}`)}
                        style={{ borderBottom: '0.5px solid #F8FAFF', cursor: 'pointer' }}
                        onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#F8FAFF'; }}
                        onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                      >
                        <td style={{ padding: '14px 0', fontSize: '13px', fontFamily: 'monospace', color: '#0A0E1A' }}>
                          {inv.id.substring(0, 8)}…{inv.id.substring(inv.id.length - 4)}
                        </td>
                        <td style={{ padding: '14px 0' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            {inv.walletAddress?.address ? (
                              <>
                                <span style={{ fontFamily: 'monospace', fontSize: '11.5px', color: '#64748B', maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  {inv.walletAddress.address}
                                </span>
                                <button
                                  onClick={(e) => handleCopy(e, inv.walletAddress!.address, inv.id)}
                                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B', padding: 0 }}
                                >
                                  {copiedId === inv.id ? (
                                    <span style={{ fontSize: '9px', color: '#16A34A', fontWeight: 500 }}>Copied</span>
                                  ) : (
                                    <FiCopy size={12} strokeWidth={1.5} />
                                  )}
                                </button>
                              </>
                            ) : (
                              <span style={{ fontSize: '12px', color: '#64748B', fontStyle: 'italic' }}>Pending selection</span>
                            )}
                          </div>
                        </td>
                        <td style={{ padding: '14px 0', fontSize: '13px', color: '#0A0E1A' }}>
                          <span style={{ fontWeight: 300 }}>{parseFloat(inv.amount).toFixed(2)}</span>
                          <span style={{ fontSize: '10px', color: '#64748B', marginLeft: '4px' }}>USDT</span>
                        </td>
                        <td style={{ padding: '14px 0', fontSize: '12px', color: '#64748B' }}>
                          {inv.network ?? '—'}
                        </td>
                        <td style={{ padding: '14px 0', fontSize: '13px', color: '#0A0E1A' }}>
                          <span style={{ fontWeight: 300 }}>{parseFloat(inv.amountPaid).toFixed(2)}</span>
                          <span style={{ fontSize: '10px', color: '#64748B', marginLeft: '4px' }}>USDT</span>
                        </td>
                        <td style={{ padding: '14px 0' }}>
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
                        <td style={{ padding: '14px 0', fontSize: '11px', color: '#64748B', textAlign: 'right' }}>
                          {new Date(inv.createdAt).toLocaleDateString()}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {data.meta.totalPages > 1 && (
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingTop: '16px',
                borderTop: '0.5px solid #E8ECF4',
              }}>
                <span style={{ fontSize: '12px', color: '#64748B' }}>
                  Page {data.meta.page} of {data.meta.totalPages}
                </span>
                
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    disabled={page === 1}
                    onClick={() => setPage(p => Math.max(p - 1, 1))}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      backgroundColor: 'transparent',
                      border: '0.5px solid #E8ECF4',
                      padding: '6px 12px',
                      fontSize: '12px',
                      color: '#0A0E1A',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      opacity: page === 1 ? 0.4 : 1,
                    }}
                  >
                    <FiChevronLeft size={14} style={{ marginRight: '4px' }} /> Prev
                  </button>
                  <button
                    disabled={page === data.meta.totalPages}
                    onClick={() => setPage(p => Math.min(p + 1, data.meta.totalPages))}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      backgroundColor: 'transparent',
                      border: '0.5px solid #E8ECF4',
                      padding: '6px 12px',
                      fontSize: '12px',
                      color: '#0A0E1A',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      opacity: page === data.meta.totalPages ? 0.4 : 1,
                    }}
                  >
                    Next <FiChevronRight size={14} style={{ marginLeft: '4px' }} />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Invoice Creation Modal */}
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
              Create Invoice
            </h3>
            <p style={{ fontSize: '12px', color: '#64748B', margin: '0 0 20px' }}>
              Generate a unique checkout URL to request payments.
            </p>

            <form onSubmit={handleCreateInvoice}>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 500, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '8px' }}>
                  USDT Amount
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 100.00"
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  style={{
                    width: '100%',
                    height: '38px',
                    border: '0.5px solid #E8ECF4',
                    borderRadius: '8px',
                    padding: '0 12px',
                    fontSize: '13.5px',
                    color: '#0A0E1A',
                    fontFamily: "'Inter', sans-serif",
                    outline: 'none',
                  }}
                />
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 500, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '8px' }}>
                  Expiry Period (Minutes)
                </label>
                <input
                  type="number"
                  required
                  placeholder="30"
                  value={expiresInMinutes}
                  onChange={e => setExpiresInMinutes(e.target.value)}
                  style={{
                    width: '100%',
                    height: '38px',
                    border: '0.5px solid #E8ECF4',
                    borderRadius: '8px',
                    padding: '0 12px',
                    fontSize: '13.5px',
                    color: '#0A0E1A',
                    fontFamily: "'Inter', sans-serif",
                    outline: 'none',
                  }}
                />
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 500, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '8px' }}>
                  Custom Metadata (Optional Memo)
                </label>
                <input
                  type="text"
                  placeholder='{"orderId": "1002"}'
                  value={metadata}
                  onChange={e => setMetadata(e.target.value)}
                  style={{
                    width: '100%',
                    height: '38px',
                    border: '0.5px solid #E8ECF4',
                    borderRadius: '8px',
                    padding: '0 12px',
                    fontSize: '13px',
                    color: '#0A0E1A',
                    fontFamily: 'monospace',
                    outline: 'none',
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
