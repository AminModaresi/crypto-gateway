"use client";

import React, { useState, useEffect } from "react";
import { useAuthStore } from "@/store/authStore";
import {
  FiUser,
  FiCreditCard,
  FiShield,
  FiSave,
  FiLock,
  FiCheck,
  FiMonitor,
} from "react-icons/fi";

type SettingsTab = "profile" | "settlement" | "branding" | "security";

export default function SettingsPage() {
  const { merchant, setAuth } = useAuthStore();
  const [activeSubTab, setActiveSubTab] = useState<SettingsTab>("profile");
  const [loading, setLoading] = useState(false);
  const [showNotification, setShowNotification] = useState<string | null>(null);

  // 1. Business Profile State
  const [businessName, setBusinessName] = useState("");
  const [supportEmail, setSupportEmail] = useState("");

  // 2. Settlement & Auto-Sweep State
  const [settlementAddress, setSettlementAddress] = useState("");
  const [autoSweepEnabled, setAutoSweepEnabled] = useState(false);
  const [sweepThreshold, setSweepThreshold] = useState("100");

  // 3. Branding State
  const [checkoutTitle, setCheckoutTitle] = useState("Gateway Secure Pay");
  const [brandingTheme, setBrandingTheme] = useState<
    "teal" | "rose" | "purple" | "emerald"
  >("teal");
  const [soundEnabled, setSoundEnabled] = useState(true);

  // 4. Security State
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Load configuration from localStorage on hydration
  useEffect(() => {
    if (merchant) {
      setBusinessName(merchant.businessName);
      setSupportEmail(merchant.email);
    }

    const savedAddress =
      localStorage.getItem("gateway_settlement_address") || "";
    const savedSweepEnabled =
      localStorage.getItem("gateway_sweep_enabled") === "true";
    const savedThreshold =
      localStorage.getItem("gateway_sweep_threshold") || "100";
    const savedCheckoutTitle =
      localStorage.getItem("gateway_checkout_title") || "Gateway Secure Pay";
    const savedBrandingTheme =
      (localStorage.getItem("gateway_branding_theme") as any) || "teal";
    const savedSound =
      localStorage.getItem("gateway_sound_enabled") !== "false";

    setSettlementAddress(savedAddress);
    setAutoSweepEnabled(savedSweepEnabled);
    setSweepThreshold(savedThreshold);
    setCheckoutTitle(savedCheckoutTitle);
    setBrandingTheme(savedBrandingTheme);
    setSoundEnabled(savedSound);
  }, [merchant]);

  // TRON address verification
  const isValidTronAddress = (addr: string) => {
    return /^T[a-zA-Z0-9]{33}$/.test(addr);
  };

  const showToast = (message: string) => {
    setShowNotification(message);
    setTimeout(() => setShowNotification(null), 3000);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      if (merchant) {
        setAuth(
          localStorage.getItem("gateway-auth-storage")
            ? JSON.parse(localStorage.getItem("gateway-auth-storage")!).state
                .token
            : "mock",
          localStorage.getItem("gateway-auth-storage")
            ? JSON.parse(localStorage.getItem("gateway-auth-storage")!).state
                .refreshToken
            : "mock",
          {
            ...merchant,
            businessName,
            email: supportEmail,
          },
        );
      }
      showToast("Business profile updated.");
    }, 800);
  };

  const handleSaveSettlement = (e: React.FormEvent) => {
    e.preventDefault();
    if (settlementAddress && !isValidTronAddress(settlementAddress)) {
      showToast("Error: Invalid TRON cold-wallet address.");
      return;
    }
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      localStorage.setItem("gateway_settlement_address", settlementAddress);
      localStorage.setItem("gateway_sweep_enabled", String(autoSweepEnabled));
      localStorage.setItem("gateway_sweep_threshold", sweepThreshold);
      showToast("Settlement preferences saved.");
    }, 800);
  };

  const handleSaveBranding = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      localStorage.setItem("gateway_checkout_title", checkoutTitle);
      localStorage.setItem("gateway_branding_theme", brandingTheme);
      localStorage.setItem("gateway_sound_enabled", String(soundEnabled));
      showToast("Branding preferences saved.");
    }, 800);
  };

  const handleSaveSecurity = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      showToast("Error: Passwords do not match.");
      return;
    }
    if (newPassword.length < 8) {
      showToast("Error: Password must be at least 8 characters.");
      return;
    }
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      showToast("Credentials updated.");
    }, 1000);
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
      {/* Toast Notification */}
      {showNotification && (
        <div style={{
          position: "fixed",
          top: "24px",
          right: "24px",
          zIndex: 100,
          backgroundColor: "#0A0E1A",
          border: "0.5px solid #1A56FF",
          padding: "12px 18px",
          borderRadius: "8px",
          color: "#1A56FF",
          fontSize: "13px",
          fontWeight: 500,
          display: "flex",
          alignItems: "center",
          gap: "8px",
        }}>
          <FiCheck size={16} />
          <span>{showNotification}</span>
        </div>
      )}

      {/* Header */}
      <div style={{ marginBottom: "32px" }}>
        <span style={{ fontSize: '11px', color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 500, display: 'block', marginBottom: '4px' }}>
          Settings
        </span>
        <h1 style={{ fontSize: '22px', fontWeight: 500, color: '#0A0E1A', margin: 0, letterSpacing: '-0.01em' }}>
          Merchant Settings
        </h1>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "200px 1fr", gap: "28px" }}>
        {/* Left Side: Sub Tabs */}
        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
          {[
            { id: "profile", label: "Business Profile", icon: FiUser },
            { id: "settlement", label: "Settlement & Sweep", icon: FiCreditCard },
            { id: "branding", label: "Branding Presets", icon: FiMonitor },
            { id: "security", label: "Security & Keys", icon: FiShield },
          ].map((tab) => {
            const isActive = activeSubTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveSubTab(tab.id as any)}
                style={{
                  border: 'none',
                  padding: '9px 12px',
                  fontSize: '12.5px',
                  fontWeight: isActive ? 500 : 400,
                  color: isActive ? '#1A56FF' : '#64748B',
                  backgroundColor: isActive ? 'rgba(26,86,255,0.08)' : 'transparent',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  textAlign: 'left',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  borderLeft: isActive ? '2px solid #1A56FF' : '2px solid transparent',
                  paddingLeft: isActive ? '10px' : '12px',
                }}
              >
                <Icon size={14} strokeWidth={1.5} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Right Side: Tab Forms */}
        <div style={{
          backgroundColor: "#FFFFFF",
          border: "0.5px solid #E8ECF4",
          borderRadius: "12px",
          padding: "24px",
          minHeight: "400px",
        }}>
          {activeSubTab === "profile" && (
            <form onSubmit={handleSaveProfile} style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
              <h2 style={{ fontSize: "14px", fontWeight: 500, color: "#0A0E1A", margin: "0 0 8px" }}>Business Profile Settings</h2>
              
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 500, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '6px' }}>Registered Business Name</label>
                  <input
                    type="text"
                    required
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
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
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 500, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '6px' }}>Operations Support Email</label>
                  <input
                    type="email"
                    required
                    value={supportEmail}
                    onChange={(e) => setSupportEmail(e.target.value)}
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
              </div>

              <button
                type="submit"
                disabled={loading}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  backgroundColor: '#1A56FF',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '8px',
                  width: 'fit-content',
                  padding: '0 24px',
                  height: '38px',
                  fontSize: '13.5px',
                  fontWeight: 500,
                  cursor: 'pointer',
                  alignSelf: 'flex-end',
                }}
              >
                <FiSave size={14} strokeWidth={1.5} />
                {loading ? "Saving..." : "Save Profile"}
              </button>
            </form>
          )}

          {activeSubTab === "settlement" && (
            <form onSubmit={handleSaveSettlement} style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
              <h2 style={{ fontSize: "14px", fontWeight: 500, color: "#0A0E1A", margin: "0 0 8px" }}>Settlement Destination Settings</h2>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 500, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '6px' }}>Default TRON Settlement Address (USDT-TRC20)</label>
                <input
                  type="text"
                  placeholder="e.g. TL7pG4zBszB...vBw"
                  value={settlementAddress}
                  onChange={(e) => setSettlementAddress(e.target.value)}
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

              <div style={{ backgroundColor: "#F8FAFF", border: "0.5px solid #E8ECF4", borderRadius: "8px", padding: "16px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <span style={{ fontSize: "13px", fontWeight: 500, color: "#0A0E1A", display: "block" }}>Enable Automated Sweep</span>
                    <span style={{ fontSize: "11px", color: "#64748B", display: "block", marginTop: "2px" }}>Withdraw funds programmatically to your cold address when threshold is met.</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={autoSweepEnabled}
                    onChange={(e) => setAutoSweepEnabled(e.target.checked)}
                    style={{ width: "16px", height: "16px", cursor: "pointer" }}
                  />
                </div>

                {autoSweepEnabled && (
                  <div style={{ marginTop: "16px", paddingTop: "16px", borderTop: "0.5px solid #E8ECF4" }}>
                    <label style={{ display: 'block', fontSize: '11px', fontWeight: 500, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '6px' }}>Sweep Threshold (USDT Amount)</label>
                    <select
                      value={sweepThreshold}
                      onChange={(e) => setSweepThreshold(e.target.value)}
                      style={{
                        width: '120px',
                        height: '34px',
                        border: '0.5px solid #E8ECF4',
                        borderRadius: '6px',
                        padding: '0 8px',
                        fontSize: '13px',
                        backgroundColor: '#FFFFFF',
                        color: '#0A0E1A',
                        outline: 'none',
                      }}
                    >
                      <option value="50">50 USDT</option>
                      <option value="100">100 USDT</option>
                      <option value="500">500 USDT</option>
                      <option value="1000">1000 USDT</option>
                    </select>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  backgroundColor: '#1A56FF',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '8px',
                  width: 'fit-content',
                  padding: '0 24px',
                  height: '38px',
                  fontSize: '13.5px',
                  fontWeight: 500,
                  cursor: 'pointer',
                  alignSelf: 'flex-end',
                }}
              >
                <FiSave size={14} strokeWidth={1.5} />
                {loading ? "Saving..." : "Save Settings"}
              </button>
            </form>
          )}

          {activeSubTab === "branding" && (
            <form onSubmit={handleSaveBranding} style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
              <h2 style={{ fontSize: "14px", fontWeight: 500, color: "#0A0E1A", margin: "0 0 8px" }}>Checkout Branding Preferences</h2>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 500, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '6px' }}>Branding Header Display Title</label>
                <input
                  type="text"
                  required
                  value={checkoutTitle}
                  onChange={(e) => setCheckoutTitle(e.target.value)}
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

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 500, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '6px' }}>Sound alert on payment arrival</label>
                <input
                  type="checkbox"
                  checked={soundEnabled}
                  onChange={(e) => setSoundEnabled(e.target.checked)}
                  style={{ width: "16px", height: "16px", cursor: "pointer" }}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  backgroundColor: '#1A56FF',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '8px',
                  width: 'fit-content',
                  padding: '0 24px',
                  height: '38px',
                  fontSize: '13.5px',
                  fontWeight: 500,
                  cursor: 'pointer',
                  alignSelf: 'flex-end',
                }}
              >
                <FiSave size={14} strokeWidth={1.5} />
                {loading ? "Saving..." : "Save Branding"}
              </button>
            </form>
          )}

          {activeSubTab === "security" && (
            <form onSubmit={handleSaveSecurity} style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
              <h2 style={{ fontSize: "14px", fontWeight: 500, color: "#0A0E1A", margin: "0 0 8px" }}>Security Credentials</h2>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 500, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '6px' }}>Current Password</label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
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

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 500, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '6px' }}>New Password</label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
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

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 500, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '6px' }}>Confirm New Password</label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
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

              <button
                type="submit"
                disabled={loading}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  backgroundColor: '#1A56FF',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '8px',
                  width: 'fit-content',
                  padding: '0 24px',
                  height: '38px',
                  fontSize: '13.5px',
                  fontWeight: 500,
                  cursor: 'pointer',
                  alignSelf: 'flex-end',
                }}
              >
                <FiLock size={14} strokeWidth={1.5} />
                {loading ? "Updating..." : "Update Password"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
