'use client';

import React, { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import { api } from '../../../lib/api';
import { QRCodeSVG } from 'qrcode.react';
import {
  FiCopy,
  FiClock,
  FiAlertCircle,
  FiCheckCircle,
  FiRefreshCw,
  FiShield,
  FiExternalLink,
  FiCheck,
  FiChevronRight,
} from 'react-icons/fi';
import {
  CryptoNetwork,
  CRYPTO_ICONS,
  EXPLORER_URLS,
  NETWORK_LABELS,
  SUPPORTED_CRYPTOS,
} from '../../../lib/cryptos';

interface PublicInvoice {
  id: string;
  amount: string;
  amountPaid: string;
  cryptoAmount: string | null;
  status: string;
  currency: string;
  network: CryptoNetwork | null;
  cryptoSymbol: string | null;
  cryptoName: string | null;
  cryptoColor: string | null;
  expiresAt: string;
  createdAt: string;
  walletAddress: { address: string; network: CryptoNetwork } | null;
  supportedCryptos: typeof SUPPORTED_CRYPTOS;
}

function CountdownTimer({ expiresAt }: { expiresAt: string }) {
  const [timeLeft, setTimeLeft] = useState({ minutes: 0, seconds: 0, expired: false });

  useEffect(() => {
    const update = () => {
      const diff = +new Date(expiresAt) - Date.now();
      if (diff <= 0) {
        setTimeLeft({ minutes: 0, seconds: 0, expired: true });
        return;
      }
      setTimeLeft({
        minutes: Math.floor((diff / 1000 / 60) % 60),
        seconds: Math.floor((diff / 1000) % 60),
        expired: false,
      });
    };
    update();
    const iv = setInterval(update, 1000);
    return () => clearInterval(iv);
  }, [expiresAt]);

  if (timeLeft.expired) {
    return (
      <span style={{
        fontSize: '10px',
        fontWeight: 500,
        color: '#EF9F27',
        backgroundColor: 'rgba(239, 159, 39, 0.1)',
        border: '0.5px solid rgba(239, 159, 39, 0.2)',
        padding: '3px 8px',
        borderRadius: '100px',
        textTransform: 'uppercase',
      }}>
        Expired
      </span>
    );
  }

  const isUrgent = timeLeft.minutes < 3;
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: '6px',
      fontFamily: 'monospace',
      fontSize: '15px',
      fontWeight: 300,
      color: isUrgent ? '#EF9F27' : '#3A3935',
    }}>
      <FiClock size={14} strokeWidth={1.5} color={isUrgent ? '#EF9F27' : '#888780'} />
      <span>{String(timeLeft.minutes).padStart(2, '0')}:{String(timeLeft.seconds).padStart(2, '0')}</span>
    </div>
  );
}

export default function CustomerPaymentPage() {
  const params = useParams();
  const invoiceId = params.id as string;
  const queryClient = useQueryClient();
  const [copied, setCopied] = useState<'address' | 'amount' | null>(null);

  const { data: invoice, isLoading, error, refetch, isRefetching } = useQuery<PublicInvoice>({
    queryKey: ['public-invoice', invoiceId],
    queryFn: async () => {
      const res = await api.get(`/api/invoices/public/${invoiceId}`);
      return res.data;
    },
    retry: false,
    refetchInterval: (query) => {
      const s = query.state.data?.status?.toUpperCase();
      return s === 'PENDING' || s === 'DETECTED' ? 8000 : false;
    },
  });

  const selectCryptoMutation = useMutation({
    mutationFn: async (network: CryptoNetwork) => {
      const res = await api.post(`/api/invoices/public/${invoiceId}/select-crypto`, { network });
      return res.data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(['public-invoice', invoiceId], data);
    },
  });

  const handleCopy = async (value: string, type: 'address' | 'amount') => {
    await navigator.clipboard.writeText(value);
    setCopied(type);
    setTimeout(() => setCopied(null), 2000);
  };

  if (isLoading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', color: '#888780', fontFamily: "'DM Sans', sans-serif", backgroundColor: '#F7F6F3' }}>
        <FiRefreshCw className="animate-spin" size={24} style={{ marginBottom: '12px', color: '#C9A96E' }} />
        <span style={{ fontSize: '13px' }}>Loading payment details...</span>
      </div>
    );
  }

  if (error || !invoice) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', padding: '24px', backgroundColor: '#F7F6F3', fontFamily: "'DM Sans', sans-serif" }}>
        <div style={{ backgroundColor: '#FFFFFF', border: '0.5px solid #E8E6E0', borderRadius: '12px', padding: '32px', width: '100%', maxWidth: '400px', textAlign: 'center' }}>
          <FiAlertCircle size={32} color="#EF9F27" style={{ marginBottom: '16px' }} />
          <h3 style={{ fontSize: '16px', fontWeight: 500, color: '#1A1A2E', margin: '0 0 8px' }}>Invoice not found</h3>
          <p style={{ fontSize: '12.5px', color: '#888780', margin: 0 }}>The payment link is invalid or expired.</p>
        </div>
      </div>
    );
  }

  const isConfirmed = invoice.status.toUpperCase() === 'COMPLETED' || invoice.status.toUpperCase() === 'CONFIRMED';
  const hasSelectedCrypto = !!invoice.network && !!invoice.walletAddress;
  const network = invoice.network as CryptoNetwork | null;
  const displayAmount = invoice.cryptoAmount ?? invoice.amount;
  const displaySymbol = invoice.cryptoSymbol ?? invoice.currency;
  const explorerUrl = network && invoice.walletAddress ? EXPLORER_URLS[network](invoice.walletAddress.address) : '#';

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#F7F6F3',
      color: '#3A3935',
      fontFamily: "'DM Sans', sans-serif",
      padding: '40px 20px',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
    }}>
      
      {/* Container */}
      <div style={{ maxWidth: '640px', width: '100%', margin: '0 auto', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        
        {/* Top Header */}
        <header style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '28px',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{
              fontWeight: 600,
              fontSize: '15px',
              letterSpacing: '0.1em',
              color: '#C9A96E',
              textTransform: 'uppercase',
            }}>
              Mariucrypt
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{
              fontSize: '10px',
              fontWeight: 500,
              textTransform: 'uppercase',
              backgroundColor: isConfirmed ? 'rgba(93, 202, 165, 0.1)' : 'rgba(239, 159, 23, 0.1)',
              color: isConfirmed ? '#5DCAA5' : '#EF9F27',
              border: `0.5px solid ${isConfirmed ? 'rgba(93, 202, 165, 0.2)' : 'rgba(239, 159, 23, 0.2)'}`,
              padding: '3px 8px',
              borderRadius: '100px',
            }}>
              {isConfirmed ? 'Confirmed' : 'Awaiting Payment'}
            </span>

            <button
              onClick={() => refetch()}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '30px',
                height: '30px',
                backgroundColor: 'transparent',
                border: '0.5px solid #E8E6E0',
                borderRadius: '6px',
                cursor: 'pointer',
                color: '#888780',
              }}
            >
              <FiRefreshCw size={13} className={isRefetching ? 'animate-spin' : ''} />
            </button>
          </div>
        </header>

        {isConfirmed && (
          <div style={{
            backgroundColor: '#FFFFFF',
            border: '0.5px solid #E8E6E0',
            borderRadius: '12px',
            padding: '32px',
            textAlign: 'center',
            marginBottom: '24px',
          }}>
            <FiCheckCircle size={40} color="#5DCAA5" style={{ marginBottom: '16px' }} />
            <h2 style={{ fontSize: '18px', fontWeight: 500, color: '#1A1A2E', margin: '0 0 8px' }}>Payment Complete</h2>
            <p style={{ fontSize: '13px', color: '#888780', margin: 0 }}>This invoice has been successfully settled.</p>
          </div>
        )}

        {/* Payment selector */}
        {!hasSelectedCrypto && !isConfirmed && (
          <div style={{
            backgroundColor: '#FFFFFF',
            border: '0.5px solid #E8E6E0',
            borderRadius: '12px',
            padding: '28px',
          }}>
            <div style={{ textAlign: 'center', marginBottom: '24px' }}>
              <span style={{ fontSize: '11px', color: '#888780', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'block', marginBottom: '8px' }}>
                Invoice Total
              </span>
              <div style={{ fontSize: '32px', fontWeight: 300, color: '#1A1A2E', letterSpacing: '-0.02em' }}>
                {parseFloat(invoice.amount).toFixed(2)}
                <span style={{ fontSize: '14px', color: '#888780', fontWeight: 500, marginLeft: '6px' }}>USDT</span>
              </div>
            </div>

            <h3 style={{ fontSize: '12px', fontWeight: 500, color: '#1A1A2E', textTransform: 'uppercase', letterSpacing: '0.04em', margin: '0 0 12px' }}>
              Choose a settlement currency
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {(invoice.supportedCryptos ?? SUPPORTED_CRYPTOS).map((crypto) => {
                const cryptoAmount = (Number(invoice.amount) / crypto.usdRate).toFixed(crypto.decimals).replace(/\.?0+$/, '');
                return (
                  <button
                    key={crypto.network}
                    disabled={selectCryptoMutation.isPending}
                    onClick={() => selectCryptoMutation.mutate(crypto.network as CryptoNetwork)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '14px 18px',
                      backgroundColor: 'transparent',
                      border: '0.5px solid #E8E6E0',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      textAlign: 'left',
                      transition: 'all 0.15s ease',
                    }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = '#C9A96E'; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = '#E8E6E0'; }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <span style={{ color: crypto.color, fontSize: '16px', display: 'flex', alignItems: 'center' }}>
                        {CRYPTO_ICONS[crypto.network as CryptoNetwork]}
                      </span>
                      <div>
                        <span style={{ fontSize: '13.5px', fontWeight: 500, color: '#1A1A2E', display: 'block' }}>{crypto.name}</span>
                        <span style={{ fontSize: '11px', color: '#888780', display: 'block' }}>{crypto.symbol} on {NETWORK_LABELS[crypto.network as CryptoNetwork]}</span>
                      </div>
                    </div>
                    
                    <div style={{ textAlign: 'right' }}>
                      <span style={{ fontSize: '13px', fontWeight: 300, color: '#1A1A2E', fontFamily: 'monospace' }}>{cryptoAmount}</span>
                      <span style={{ fontSize: '10px', color: '#888780', marginLeft: '4px' }}>{crypto.symbol}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '24px', paddingTop: '16px', borderTop: '0.5px solid #E8E6E0' }}>
              <span style={{ fontSize: '11px', color: '#888780', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Time Remaining</span>
              <CountdownTimer expiresAt={invoice.expiresAt} />
            </div>
          </div>
        )}

        {/* Address and details after currency selected */}
        {hasSelectedCrypto && !isConfirmed && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            
            {/* Main Checkout Panel */}
            <div style={{
              backgroundColor: '#FFFFFF',
              border: '0.5px solid #E8E6E0',
              borderRadius: '12px',
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '20px',
            }}>
              
              <div style={{ textAlign: 'center' }}>
                <span style={{ fontSize: '11px', color: '#888780', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'block', marginBottom: '4px' }}>
                  Send exactly
                </span>
                <div style={{ fontSize: '28px', fontWeight: 300, color: '#1A1A2E', letterSpacing: '-0.02em' }}>
                  {displayAmount}
                  <span style={{ fontSize: '14px', color: '#888780', fontWeight: 500, marginLeft: '6px' }}>{displaySymbol}</span>
                </div>
                <span style={{ fontSize: '11px', color: '#888780', marginTop: '4px', display: 'block' }}>
                  ≈ {parseFloat(invoice.amount).toFixed(2)} USDT
                </span>
              </div>

              {/* QR Code Container */}
              <div style={{
                padding: '16px',
                backgroundColor: '#FFFFFF',
                border: '0.5px solid #E8E6E0',
                borderRadius: '8px',
                boxShadow: '0 4px 12px rgba(0,0,0,0.02)',
              }}>
                <QRCodeSVG value={invoice.walletAddress!.address} size={150} level="M" fgColor="#1A1A2E" bgColor="#ffffff" />
              </div>

              {/* Details and Copy Address */}
              <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 500, color: '#888780', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '6px' }}>
                    Deposit Address
                  </label>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#F7F6F3', border: '0.5px solid #E8E6E0', borderRadius: '8px', padding: '8px 12px' }}>
                    <span style={{ fontFamily: 'monospace', fontSize: '12px', color: '#1A1A2E', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
                      {invoice.walletAddress!.address}
                    </span>
                    <button
                      onClick={() => handleCopy(invoice.walletAddress!.address, 'address')}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#888780', padding: '0 0 0 12px' }}
                    >
                      {copied === 'address' ? <FiCheck size={14} color="#5DCAA5" /> : <FiCopy size={14} strokeWidth={1.5} />}
                    </button>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '12px' }}>
                  <button
                    onClick={() => handleCopy(displayAmount, 'amount')}
                    style={{
                      flex: 1,
                      backgroundColor: 'transparent',
                      border: '0.5px solid #E8E6E0',
                      borderRadius: '8px',
                      height: '36px',
                      fontSize: '12px',
                      color: '#1A1A2E',
                      fontWeight: 500,
                      cursor: 'pointer',
                    }}
                  >
                    {copied === 'amount' ? 'Copied amount' : 'Copy amount'}
                  </button>

                  <a
                    href={explorerUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      flex: 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: 'transparent',
                      border: '0.5px solid #E8E6E0',
                      borderRadius: '8px',
                      height: '36px',
                      fontSize: '12px',
                      color: '#1A1A2E',
                      textDecoration: 'none',
                      fontWeight: 500,
                    }}
                  >
                    View on explorer
                  </a>
                </div>
              </div>

            </div>

            {/* Highly prominent Network Warning */}
            <div style={{
              backgroundColor: 'rgba(239, 159, 39, 0.06)',
              border: '1px solid rgba(239, 159, 39, 0.25)',
              borderRadius: '12px',
              padding: '18px',
              display: 'flex',
              gap: '14px',
              alignItems: 'flex-start',
            }}>
              <FiAlertCircle size={22} color="#EF9F27" style={{ marginTop: '2px', flexShrink: 0 }} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%' }}>
                <div>
                  <span style={{ fontSize: '13px', fontWeight: 600, color: '#EF9F27', display: 'block', marginBottom: '4px', textAlign: 'right', direction: 'rtl' }}>
                    شبکه انتقال را حتماً بررسی کنید
                  </span>
                  <span style={{ fontSize: '12px', color: '#4A4A4A', lineHeight: '1.6', display: 'block', textAlign: 'right', direction: 'rtl' }}>
                    توجه: این آدرس فقط برای دریافت دارایی در شبکه <strong>{network ? NETWORK_LABELS[network] : ''}</strong> است. ارسال از شبکه دیگر یا ارسال ارز متفاوت باعث از دست رفتن همیشگی دارایی می‌شود.
                  </span>
                </div>
                <div style={{ borderTop: '0.5px solid rgba(239, 159, 39, 0.15)', paddingTop: '6px' }}>
                  <span style={{ fontSize: '12.5px', fontWeight: 600, color: '#EF9F27', display: 'block', marginBottom: '4px' }}>
                    Check Transfer Network Carefully
                  </span>
                  <span style={{ fontSize: '11.5px', color: '#555555', lineHeight: '1.5', display: 'block' }}>
                    Attention: This address is only for deposits on the <strong>{network ? NETWORK_LABELS[network] : ''}</strong> network. Sending via a different network or sending a different coin will result in permanent loss of funds.
                  </span>
                </div>
                <div style={{ borderTop: '0.5px solid rgba(239, 159, 39, 0.15)', paddingTop: '6px', fontSize: '11px', color: '#888780', display: 'flex', justifyContent: 'space-between', direction: 'rtl' }}>
                  <span>• لطفاً این صفحه را تا زمان تایید کامل تراکنش باز نگه دارید.</span>
                  <span style={{ direction: 'ltr' }}>• Keep this tab open until the transaction reaches full confirmation.</span>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 8px' }}>
              <span style={{ fontSize: '12px', color: '#888780' }}>Time Remaining</span>
              <CountdownTimer expiresAt={invoice.expiresAt} />
            </div>

          </div>
        )}

      </div>

      {/* Powered by */}
      <footer style={{ textAlign: 'center', fontSize: '10px', color: '#888780', marginTop: '40px' }}>
        Secured by Mariucrypt Gateway Solutions
      </footer>

    </div>
  );
}
