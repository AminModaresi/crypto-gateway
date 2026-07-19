'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '../../../store/authStore';
import { api } from '../../../lib/api';
import Link from 'next/link';
import { FiMail, FiLock, FiBriefcase, FiAlertCircle, FiCheckCircle, FiShield, FiLoader, FiCopy } from 'react-icons/fi';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function SignupPage() {
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);

  const [businessName, setBusinessName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [apiKeyGenerated, setApiKeyGenerated] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const response = await api.post('/api/auth/register', {
        email,
        password,
        businessName,
      });

      // Backend returns the plain live API Key on creation
      const { apiKey } = response.data;
      setApiKeyGenerated(apiKey);
    } catch (err: any) {
      setError(
        err.response?.data?.message || 'Registration failed. Please check your data and retry.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopyKey = () => {
    if (!apiKeyGenerated) return;
    navigator.clipboard.writeText(apiKeyGenerated);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleProceed = () => {
    router.replace('/login');
  };

  return (
    <div className="min-h-screen bg-[#070708] flex items-center justify-center p-4 relative overflow-hidden font-sans">
      {/* Decorative glows */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl" />

      {/* Card wrapper */}
      <Card className="w-full max-w-md bg-[#111113]/90 border-zinc-800/80 shadow-2xl relative z-10 backdrop-blur-md">
        <CardHeader className="flex flex-col items-center pb-2">
          <div className="p-3 bg-gradient-to-br from-teal-500 to-cyan-500 rounded-xl text-black font-extrabold shadow-lg shadow-teal-500/15 mb-3">
            <FiShield className="w-6 h-6" />
          </div>
          <CardTitle className="text-2xl font-black tracking-tight bg-gradient-to-r from-teal-400 to-cyan-400 bg-clip-text text-transparent">
            Open Gateway Account
          </CardTitle>
          <CardDescription className="text-xs text-zinc-500 mt-1 uppercase font-bold tracking-wider">
            Initialize Ledger Accounts
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-4">
          {error && (
            <div className="flex items-start gap-3 bg-rose-500/10 border border-rose-500/20 p-4 rounded-xl mb-6 text-xs text-rose-400">
              <FiAlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <p className="leading-relaxed">{error}</p>
            </div>
          )}

          {/* If register is successful, show their initial API keys */}
          {apiKeyGenerated ? (
            <div className="space-y-6">
              <div className="flex items-start gap-3 bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-xl text-xs text-emerald-400">
                <FiCheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Registration Successful!</p>
                  <p className="leading-relaxed mt-1">Your ledger accounts were initialized. Your primary secret API key is shown below.</p>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider mb-2">
                  Secret Live API Key (Visible Once)
                </label>
                <div className="flex items-center gap-2 bg-[#17171a] border border-zinc-800 p-3.5 rounded-xl">
                  <span className="font-mono text-xs text-zinc-200 select-all block truncate flex-1">
                    {apiKeyGenerated}
                  </span>
                  <button
                    onClick={handleCopyKey}
                    className="p-1 text-zinc-400 hover:text-zinc-200 transition"
                    title="Copy API Key"
                  >
                    {copiedKey ? (
                      <span className="text-[10px] text-emerald-400 font-bold bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">Copied</span>
                    ) : (
                      <FiCopy className="w-4.5 h-4.5" />
                    )}
                  </button>
                </div>
              </div>

              <Button
                onClick={handleProceed}
                className="w-full h-11 bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-600 hover:to-cyan-600 text-black font-extrabold rounded-xl shadow-lg transition"
              >
                Continue to Login Portal
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Business Name</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-zinc-500 z-10">
                    <FiBriefcase className="w-4 h-4" />
                  </span>
                  <Input
                    type="text"
                    required
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="e.g. Acme SaaS Ltd."
                    className="pl-10 bg-[#161619] border-zinc-800 focus-visible:ring-teal-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Email Address</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-zinc-500 z-10">
                    <FiMail className="w-4 h-4" />
                  </span>
                  <Input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="merchant@yourdomain.com"
                    className="pl-10 bg-[#161619] border-zinc-800 focus-visible:ring-teal-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">Create Password</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-zinc-500 z-10">
                    <FiLock className="w-4 h-4" />
                  </span>
                  <Input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="pl-10 bg-[#161619] border-zinc-800 focus-visible:ring-teal-500"
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="w-full mt-6 bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-600 hover:to-cyan-600 text-black font-extrabold h-11 rounded-xl shadow-lg shadow-teal-500/10 transition"
              >
                {loading ? (
                  <>
                    <FiLoader className="w-4 h-4 animate-spin mr-2" /> Provisioning Accounts...
                  </>
                ) : (
                  'Open Merchant Accounts'
                )}
              </Button>
            </form>
          )}

          {!apiKeyGenerated && (
            <p className="text-center text-xs text-zinc-500 mt-8">
              Already have an account?{' '}
              <Link href="/login" className="text-teal-400 hover:underline font-semibold">
                Sign in securely
              </Link>
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
