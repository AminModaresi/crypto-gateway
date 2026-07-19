'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuthStore } from '../../store/authStore';
import {
  FiGrid,
  FiLink,
  FiCreditCard,
  FiTerminal,
  FiSettings,
  FiLogOut,
  FiUser,
} from 'react-icons/fi';
import Link from 'next/link';

// ── Design tokens (landing page palette) ──────────────────────
const T = {
  bgPage:      '#F8FAFF',
  bgCard:      '#FFFFFF',
  accent:      '#1A56FF',
  accentHover: '#0D3BC4',
  silver:      '#0A0E1A',
  border:      '#E8ECF4',
  muted:       '#64748B',
  textNum:     '#0A0E1A',
};

const navItems = [
  { name: 'Dashboard',   path: '/dashboard',   icon: FiGrid },
  { name: 'Invoices',    path: '/invoices',    icon: FiLink },
  { name: 'Settlements', path: '/settlements', icon: FiCreditCard },
  { name: 'Developers',  path: '/developers',  icon: FiTerminal },
  { name: 'Settings',    path: '/settings',    icon: FiSettings },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router   = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, merchant, logout } = useAuthStore();
  const [hasHydrated, setHasHydrated] = useState(false);

  useEffect(() => { setHasHydrated(true); }, []);

  useEffect(() => {
    if (hasHydrated && !isAuthenticated) router.replace('/login');
  }, [hasHydrated, isAuthenticated, router]);

  if (!hasHydrated || !isAuthenticated) {
    return (
      <div style={{
        minHeight: '100vh',
        backgroundColor: T.bgPage,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'Inter, sans-serif',
        color: T.muted,
        fontSize: '13px',
        letterSpacing: '0.04em',
      }}>
        Authorising session…
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: T.bgPage }}>

      {/* ── Sidebar ───────────────────────────────── */}
      <aside style={{
        width: '220px',
        minWidth: '220px',
        backgroundColor: T.bgCard,
        borderRight: `0.5px solid ${T.border}`,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '28px 0',
        position: 'fixed',
        top: 0,
        left: 0,
        bottom: 0,
        zIndex: 50,
      }}>

        <div>
          {/* Wordmark */}
          <div style={{ padding: '0 24px 28px' }}>
            <span style={{
              display: 'block',
              fontWeight: 600,
              fontSize: '15px',
              letterSpacing: '0.14em',
              color: T.accent,
              textTransform: 'uppercase',
              lineHeight: 1,
            }}>
              mariucrypt
            </span>
            <span style={{
              display: 'block',
              fontSize: '10px',
              color: T.muted,
              letterSpacing: '0.06em',
              marginTop: '5px',
              textTransform: 'uppercase',
              fontWeight: 400,
            }}>
              Payment Gateway
            </span>
          </div>

          {/* Divider */}
          <div style={{ borderTop: `0.5px solid ${T.border}`, marginBottom: '16px' }} />

          {/* Nav items */}
          <nav style={{ padding: '0 12px' }}>
            {navItems.map(({ name, path, icon: Icon }) => {
              const isActive = pathname === path || (path !== '/dashboard' && pathname.startsWith(path));
              return (
                <Link
                  key={name}
                  href={path}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '9px 12px',
                    marginBottom: '2px',
                    borderRadius: '8px',
                    fontSize: '13px',
                    fontWeight: isActive ? 500 : 400,
                    color: isActive ? T.accent : T.muted,
                    backgroundColor: isActive ? 'rgba(26,86,255,0.08)' : 'transparent',
                    textDecoration: 'none',
                    transition: 'all 0.15s ease',
                    borderLeft: isActive ? `2px solid ${T.accent}` : '2px solid transparent',
                    paddingLeft: isActive ? '10px' : '12px',
                  }}
                  onMouseEnter={e => {
                    if (!isActive) {
                      (e.currentTarget as HTMLAnchorElement).style.color = T.silver;
                      (e.currentTarget as HTMLAnchorElement).style.backgroundColor = 'rgba(0,0,0,0.03)';
                    }
                  }}
                  onMouseLeave={e => {
                    if (!isActive) {
                      (e.currentTarget as HTMLAnchorElement).style.color = T.muted;
                      (e.currentTarget as HTMLAnchorElement).style.backgroundColor = 'transparent';
                    }
                  }}
                >
                  <Icon size={16} strokeWidth={1.5} />
                  {name}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Merchant footer */}
        <div style={{ padding: '0 12px' }}>
          <div style={{ borderTop: `0.5px solid ${T.border}`, marginBottom: '16px' }} />

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '0 12px 12px' }}>
            <div style={{
              width: '30px',
              height: '30px',
              borderRadius: '50%',
              border: `0.5px solid ${T.border}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              backgroundColor: 'rgba(26,86,255,0.06)',
            }}>
              <FiUser size={13} color={T.muted} strokeWidth={1.5} />
            </div>
            <div style={{ minWidth: 0 }}>
              <p style={{
                fontSize: '12px',
                fontWeight: 500,
                color: T.silver,
                margin: 0,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}>
                {merchant?.businessName || 'Merchant'}
              </p>
              <p style={{
                fontSize: '10px',
                color: T.muted,
                margin: 0,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}>
                {merchant?.email || ''}
              </p>
            </div>
          </div>

          <button
            onClick={() => logout()}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '9px 12px',
              width: '100%',
              borderRadius: '8px',
              fontSize: '13px',
              fontWeight: 400,
              color: T.muted,
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={e => {
              (e.currentTarget as HTMLButtonElement).style.color = T.silver;
              (e.currentTarget as HTMLButtonElement).style.backgroundColor = 'rgba(0,0,0,0.03)';
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLButtonElement).style.color = T.muted;
              (e.currentTarget as HTMLButtonElement).style.backgroundColor = 'transparent';
            }}
          >
            <FiLogOut size={15} strokeWidth={1.5} />
            Sign out
          </button>
        </div>
      </aside>

      {/* ── Main canvas ───────────────────────────── */}
      <main style={{
        flex: 1,
        marginLeft: '220px',
        minHeight: '100vh',
        backgroundColor: T.bgPage,
        overflowY: 'auto',
      }}>
        {children}
      </main>
    </div>
  );
}
