'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../lib/api';
import {
  FiKey,
  FiLink,
  FiRefreshCw,
  FiPlus,
  FiTrash2,
  FiCopy,
  FiBookOpen,
  FiSliders,
  FiShield,
} from 'react-icons/fi';

interface ApiKey {
  id: string;
  name: string;
  keyPrefix: string;
  isActive: boolean;
  createdAt: string;
  lastUsedAt: string | null;
}

interface WebhookConfig {
  id: string;
  url: string;
  secret: string;
  isActive: boolean;
}

interface WebhookDelivery {
  id: string;
  url: string;
  statusCode: number | null;
  status: 'SUCCESS' | 'FAILED' | 'RETRYING';
  errorMessage: string | null;
  retryCount: number;
  createdAt: string;
  payload: any;
}

export default function DevelopersPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'credentials' | 'docs'>('credentials');
  const [activeDocSection, setActiveDocSection] = useState<'auth' | 'create-invoice' | 'get-invoice' | 'webhooks'>('auth');
  const [codeLanguage, setCodeLanguage] = useState<'curl' | 'js' | 'python'>('curl');
  
  const [keyName, setKeyName] = useState('');
  const [webhookUrl, setWebhookUrl] = useState('');
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const [copiedCodeText, setCopiedCodeText] = useState(false);
  const [generatedRawKey, setGeneratedRawKey] = useState<string | null>(null);
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [activeLogId, setActiveLogId] = useState<string | null>(null);

  // Queries
  const { data: keys = [], isLoading: isKeysLoading } = useQuery<ApiKey[]>({
    queryKey: ['developer-keys'],
    queryFn: async () => {
      const res = await api.get('/api/developer/keys');
      return res.data;
    },
  });

  const { data: webhookConfig, isLoading: isWebhookLoading } = useQuery<WebhookConfig | null>({
    queryKey: ['webhook-config'],
    queryFn: async () => {
      const res = await api.get('/api/developer/webhook-config');
      return res.data || null;
    },
  });

  React.useEffect(() => {
    if (webhookConfig) {
      setWebhookUrl(webhookConfig.url);
    }
  }, [webhookConfig]);

  const { data: deliveries = [], isLoading: isDeliveriesLoading, refetch: refetchDeliveries } = useQuery<WebhookDelivery[]>({
    queryKey: ['webhook-deliveries'],
    queryFn: async () => {
      const res = await api.get('/api/developer/webhook-deliveries');
      return res.data;
    },
  });

  // Mutations
  const generateKeyMutation = useMutation({
    mutationFn: async (name: string) => {
      const res = await api.post('/api/developer/keys', { name });
      return res.data;
    },
    onSuccess: (data) => {
      setGeneratedRawKey(data.rawKey);
      queryClient.invalidateQueries({ queryKey: ['developer-keys'] });
    },
  });

  const revokeKeyMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/api/developer/keys/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['developer-keys'] });
    },
  });

  const saveWebhookMutation = useMutation({
    mutationFn: async (url: string) => {
      const res = await api.post('/api/developer/webhook-config', { url });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['webhook-config'] });
      queryClient.invalidateQueries({ queryKey: ['webhook-deliveries'] });
    },
  });

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(label);
    setTimeout(() => setCopiedText(null), 2000);
  };

  const handleGenerateKey = (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyName.trim()) return;
    generateKeyMutation.mutate(keyName);
  };

  const handleConfigureWebhook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!webhookUrl.trim()) return;
    saveWebhookMutation.mutate(webhookUrl);
  };

  const handleCopyCode = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCodeText(true);
    setTimeout(() => setCopiedCodeText(false), 2000);
  };

  // Code snippets
  const docSnippets = {
    auth: {
      curl: `curl -X GET "https://api.mariucrypt.com/api/v1/invoices/inv_abc123" \\\n  -H "x-api-key: mc_live_your_api_key"`,
      js: `const response = await fetch('https://api.mariucrypt.com/api/v1/invoices/inv_abc123', {\n  headers: {\n    'x-api-key': 'mc_live_your_api_key'\n  }\n});\nconst data = await response.json();\nconsole.log(data);`,
      python: `import requests\n\nheaders = {\n    'x-api-key': 'mc_live_your_api_key'\n}\nresponse = requests.get(\n    'https://api.mariucrypt.com/api/v1/invoices/inv_abc123',\n    headers=headers\n)\nprint(response.json())`,
    },
    'create-invoice': {
      curl: `curl -X POST "https://api.mariucrypt.com/api/v1/invoices" \\\n  -H "x-api-key: mc_live_your_api_key" \\\n  -H "Content-Type: application/json" \\\n  -d '{\n    "amount": 100.00,\n    "currency": "USDT",\n    "expiresInMinutes": 15\n  }'`,
      js: `const response = await fetch('https://api.mariucrypt.com/api/v1/invoices', {\n  method: 'POST',\n  headers: {\n    'x-api-key': 'mc_live_your_api_key',\n    'Content-Type': 'application/json'\n  },\n  body: JSON.stringify({\n    amount: 100.00,\n    currency: 'USDT',\n    expiresInMinutes: 15\n  })\n});\nconsole.log(await response.json());`,
      python: `import requests\n\nheaders = {\n    'x-api-key': 'mc_live_your_api_key',\n    'Content-Type': 'application/json'\n}\npayload = {\n    'amount': 100.00,\n    'currency': 'USDT',\n    'expiresInMinutes': 15\n}\nresponse = requests.post('https://api.mariucrypt.com/api/v1/invoices', json=payload, headers=headers)\nprint(response.json())`,
    },
    'get-invoice': {
      curl: `curl -X GET "https://api.mariucrypt.com/api/v1/invoices/inv_12345" \\\n  -H "x-api-key: mc_live_your_api_key"`,
      js: `const response = await fetch('https://api.mariucrypt.com/api/v1/invoices/inv_12345', {\n  headers: {\n    'x-api-key': 'mc_live_your_api_key'\n  }\n});\nconsole.log(await response.json());`,
      python: `import requests\nresponse = requests.get('https://api.mariucrypt.com/api/v1/invoices/inv_12345', headers={'x-api-key': 'mc_live_your_api_key'})\nprint(response.json())`,
    },
    webhooks: {
      curl: `# Header verification signature example:\n# X-Gateway-Signature = HMAC-SHA256(timestamp + "." + rawBody, WebhookSecret)`,
      js: `const crypto = require('crypto');\n\nfunction verifyWebhook(signature, timestamp, rawBody, secret) {\n  const expected = crypto\n    .createHmac('sha256', secret)\n    .update(\`\${timestamp}.\${rawBody}\`)\n    .digest('hex');\n  return signature === expected;\n}`,
      python: `import hmac\nimport hashlib\n\ndef verify_webhook(signature, timestamp, raw_body, secret):\n    message = f"{timestamp}.{raw_body}".encode('utf-8')\n    expected = hmac.new(secret.encode('utf-8'), message, hashlib.sha256).hexdigest()\n    return hmac.compare_digest(signature, expected)`,
    }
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
      
      {/* Page Title & Navigation Tabs */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '32px',
      }}>
        <div>
          <span style={{ fontSize: '11px', color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 500, display: 'block', marginBottom: '4px' }}>
            Developers
          </span>
          <h1 style={{ fontSize: '22px', fontWeight: 500, color: '#0A0E1A', margin: 0, letterSpacing: '-0.01em' }}>
            Developer Configuration
          </h1>
        </div>

        {/* Tab switch navigation */}
        <div style={{ display: 'flex', backgroundColor: '#E8ECF4', padding: '3px', borderRadius: '8px' }}>
          <button
            onClick={() => setActiveTab('credentials')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              border: 'none',
              padding: '6px 14px',
              fontSize: '12px',
              fontWeight: activeTab === 'credentials' ? 500 : 400,
              backgroundColor: activeTab === 'credentials' ? '#FFFFFF' : 'transparent',
              color: activeTab === 'credentials' ? '#0A0E1A' : '#64748B',
              borderRadius: '6px',
              cursor: 'pointer',
            }}
          >
            <FiSliders size={14} /> Credentials
          </button>
          <button
            onClick={() => setActiveTab('docs')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              border: 'none',
              padding: '6px 14px',
              fontSize: '12px',
              fontWeight: activeTab === 'docs' ? 500 : 400,
              backgroundColor: activeTab === 'docs' ? '#FFFFFF' : 'transparent',
              color: activeTab === 'docs' ? '#0A0E1A' : '#64748B',
              borderRadius: '6px',
              cursor: 'pointer',
            }}
          >
            <FiBookOpen size={14} /> API Reference
          </button>
        </div>
      </div>

      {activeTab === 'credentials' ? (
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '28px' }}>
          {/* Left Column: API Keys and Webhooks */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
            
            {/* API Keys Card */}
            <div style={{
              backgroundColor: '#FFFFFF',
              border: '0.5px solid #E8ECF4',
              borderRadius: '12px',
              padding: '20px',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h2 style={{ fontSize: '14px', fontWeight: 500, color: '#0A0E1A', margin: 0 }}>API Access Credentials</h2>
                <button
                  onClick={() => {
                    setGeneratedRawKey(null);
                    setKeyName('');
                    setShowKeyModal(true);
                  }}
                  style={{
                    backgroundColor: '#1A56FF',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '0 12px',
                    height: '30px',
                    fontSize: '12px',
                    fontWeight: 500,
                    cursor: 'pointer',
                  }}
                >
                  Create Key
                </button>
              </div>

              {isKeysLoading ? (
                <div style={{ padding: '40px 0', textAlign: 'center', color: '#64748B', fontSize: '13px' }}>Loading keys...</div>
              ) : keys.length === 0 ? (
                <div style={{ padding: '40px 0', textAlign: 'center', color: '#64748B', fontSize: '13px' }}>No keys generated.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {keys.map((k) => (
                    <div key={k.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', border: '0.5px solid #E8ECF4', borderRadius: '8px', padding: '12px' }}>
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 500, color: '#0A0E1A' }}>{k.name}</div>
                        <div style={{ fontSize: '11px', color: '#64748B', fontFamily: 'monospace', marginTop: '2px' }}>{k.keyPrefix}************</div>
                      </div>
                      <button
                        onClick={() => revokeKeyMutation.mutate(k.id)}
                        style={{ background: 'none', border: 'none', color: '#D97706', cursor: 'pointer' }}
                        title="Revoke key"
                      >
                        <FiTrash2 size={15} strokeWidth={1.5} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Webhook Configuration Card */}
            <div style={{
              backgroundColor: '#FFFFFF',
              border: '0.5px solid #E8ECF4',
              borderRadius: '12px',
              padding: '20px',
            }}>
              <h2 style={{ fontSize: '14px', fontWeight: 500, color: '#0A0E1A', margin: '0 0 16px' }}>Webhook Subscriptions</h2>
              <form onSubmit={handleConfigureWebhook} style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
                <input
                  type="url"
                  required
                  value={webhookUrl}
                  onChange={e => setWebhookUrl(e.target.value)}
                  placeholder="https://api.yourdomain.com/webhook"
                  style={{
                    flex: 1,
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
                <button
                  type="submit"
                  disabled={saveWebhookMutation.isPending}
                  style={{
                    backgroundColor: '#1A56FF',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '0 16px',
                    height: '38px',
                    fontSize: '13px',
                    fontWeight: 500,
                    cursor: 'pointer',
                  }}
                >
                  Configure
                </button>
              </form>

              {webhookConfig && (
                <div style={{ backgroundColor: '#F8FAFF', border: '0.5px solid #E8ECF4', borderRadius: '8px', padding: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <span style={{ fontSize: '10px', color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'block' }}>
                        Signing Secret (HMAC-SHA256)
                      </span>
                      <span style={{ fontFamily: 'monospace', fontSize: '12px', color: '#0A0E1A', display: 'block', marginTop: '4px' }}>
                        {webhookConfig.secret}
                      </span>
                    </div>
                    <button
                      onClick={() => handleCopy(webhookConfig.secret, 'secret')}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}
                    >
                      {copiedText === 'secret' ? (
                        <span style={{ fontSize: '9px', color: '#16A34A', fontWeight: 500 }}>Copied</span>
                      ) : (
                        <FiCopy size={13} strokeWidth={1.5} />
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>

          </div>

          {/* Right Column: Webhook Dispatches */}
          <div style={{
            backgroundColor: '#FFFFFF',
            border: '0.5px solid #E8ECF4',
            borderRadius: '12px',
            padding: '20px',
            minHeight: '400px',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '14px', fontWeight: 500, color: '#0A0E1A', margin: 0 }}>Webhook Delivery Log</h2>
              <button
                onClick={() => refetchDeliveries()}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}
              >
                <FiRefreshCw size={14} strokeWidth={1.5} />
              </button>
            </div>

            {isDeliveriesLoading ? (
              <div style={{ padding: '40px 0', textAlign: 'center', color: '#64748B', fontSize: '13px' }}>Loading delivery logs...</div>
            ) : deliveries.length === 0 ? (
              <div style={{ padding: '40px 0', textAlign: 'center', color: '#64748B', fontSize: '13px' }}>No dispatches recorded.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {deliveries.map((delivery) => {
                  const isSuccess = delivery.status === 'SUCCESS';
                  return (
                    <div
                      key={delivery.id}
                      style={{ border: '0.5px solid #E8ECF4', borderRadius: '8px', padding: '12px' }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                        <span style={{ fontSize: '12px', fontWeight: 500, color: '#0A0E1A', fontFamily: 'monospace' }}>
                          {delivery.payload?.eventType || 'event.dispatched'}
                        </span>
                        <span style={{
                          fontSize: '10px',
                          fontWeight: 500,
                          color: isSuccess ? '#16A34A' : '#D97706',
                          backgroundColor: isSuccess ? 'rgba(22, 163, 74, 0.08)' : 'rgba(217, 119, 6, 0.08)',
                          border: `0.5px solid ${isSuccess ? 'rgba(22, 163, 74, 0.2)' : 'rgba(217, 119, 6, 0.2)'}`,
                          padding: '1px 6px',
                          borderRadius: '100px',
                        }}>
                          {delivery.statusCode || delivery.status}
                        </span>
                      </div>
                      <div style={{ fontSize: '10px', color: '#64748B', display: 'flex', justifyContent: 'space-between', marginTop: '6px' }}>
                        <span>Retries: {delivery.retryCount}</span>
                        <span>{new Date(delivery.createdAt).toLocaleTimeString()}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Docs API Reference View */
        <div style={{ display: 'grid', gridTemplateColumns: '200px 1fr 1.2fr', gap: '28px' }}>
          {/* Doc sub-navigation */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {['auth', 'create-invoice', 'get-invoice', 'webhooks'].map((sect) => (
              <button
                key={sect}
                onClick={() => setActiveDocSection(sect as any)}
                style={{
                  border: 'none',
                  padding: '8px 12px',
                  fontSize: '12.5px',
                  fontWeight: activeDocSection === sect ? 500 : 400,
                  color: activeDocSection === sect ? '#1A56FF' : '#64748B',
                  backgroundColor: activeDocSection === sect ? 'rgba(26,86,255,0.08)' : 'transparent',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  textAlign: 'left',
                  borderLeft: activeDocSection === sect ? '2px solid #1A56FF' : '2px solid transparent',
                  paddingLeft: activeDocSection === sect ? '10px' : '12px',
                }}
              >
                {sect === 'auth' && 'Authentication'}
                {sect === 'create-invoice' && 'Create Invoice'}
                {sect === 'get-invoice' && 'Get Invoice'}
                {sect === 'webhooks' && 'Webhooks'}
              </button>
            ))}
          </div>

          {/* Doc Description Column */}
          <div style={{
            backgroundColor: '#FFFFFF',
            border: '0.5px solid #E8ECF4',
            borderRadius: '12px',
            padding: '20px',
          }}>
            {activeDocSection === 'auth' && (
              <div>
                <h3 style={{ fontSize: '15px', fontWeight: 500, color: '#0A0E1A', margin: '0 0 10px' }}>Authentication</h3>
                <p style={{ fontSize: '13px', color: '#64748B', lineHeight: 1.5 }}>
                  Supply your secret credentials via the <code>x-api-key</code> HTTP header on each request.
                </p>
              </div>
            )}

            {activeDocSection === 'create-invoice' && (
              <div>
                <h3 style={{ fontSize: '15px', fontWeight: 500, color: '#0A0E1A', margin: '0 0 10px' }}>Create Invoice</h3>
                <p style={{ fontSize: '13px', color: '#64748B', lineHeight: 1.5, marginBottom: '12px' }}>
                  Generate a payment checkout token.
                </p>
                <div style={{ fontSize: '12px', fontFamily: 'monospace', color: '#0A0E1A', backgroundColor: '#F8FAFF', border: '0.5px solid #E8ECF4', padding: '6px 10px', borderRadius: '6px' }}>
                  POST /api/v1/invoices
                </div>
              </div>
            )}

            {activeDocSection === 'get-invoice' && (
              <div>
                <h3 style={{ fontSize: '15px', fontWeight: 500, color: '#0A0E1A', margin: '0 0 10px' }}>Get Invoice</h3>
                <p style={{ fontSize: '13px', color: '#64748B', lineHeight: 1.5, marginBottom: '12px' }}>
                  Inspect the status of a specific invoice.
                </p>
                <div style={{ fontSize: '12px', fontFamily: 'monospace', color: '#0A0E1A', backgroundColor: '#F8FAFF', border: '0.5px solid #E8ECF4', padding: '6px 10px', borderRadius: '6px' }}>
                  GET /api/v1/invoices/:id
                </div>
              </div>
            )}

            {activeDocSection === 'webhooks' && (
              <div>
                <h3 style={{ fontSize: '15px', fontWeight: 500, color: '#0A0E1A', margin: '0 0 10px' }}>Webhook Signatures</h3>
                <p style={{ fontSize: '13px', color: '#64748B', lineHeight: 1.5 }}>
                  Re-verify payload integrity using HMAC-SHA256 signatures with your Webhook Secret.
                </p>
              </div>
            )}
          </div>

          {/* Doc Code Snippet Column */}
          <div style={{
            backgroundColor: '#0A0E1A',
            border: '0.5px solid rgba(255,255,255,0.06)',
            borderRadius: '12px',
            padding: '20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            minHeight: '280px',
          }}>
            <div style={{ display: 'flex', gap: '8px', borderBottom: '0.5px solid rgba(255,255,255,0.08)', paddingBottom: '10px' }}>
              {['curl', 'js', 'python'].map((lang) => (
                <button
                  key={lang}
                  onClick={() => setCodeLanguage(lang as any)}
                  style={{
                    background: 'none',
                    border: 'none',
                    fontSize: '11.5px',
                    fontWeight: codeLanguage === lang ? 500 : 400,
                    color: codeLanguage === lang ? '#1A56FF' : 'rgba(255,255,255,0.4)',
                    cursor: 'pointer',
                  }}
                >
                  {lang.toUpperCase()}
                </button>
              ))}
            </div>

            <pre style={{
              fontFamily: 'monospace',
              fontSize: '11.5px',
              color: 'rgba(255,255,255,0.85)',
              margin: 0,
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-all',
              lineHeight: 1.5,
              flex: 1,
            }}>
              {docSnippets[activeDocSection][codeLanguage]}
            </pre>
          </div>
        </div>
      )}

      {/* API Key Modal */}
      {showKeyModal && (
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
              Create API Key
            </h3>
            
            {generatedRawKey ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ backgroundColor: 'rgba(239, 159, 39, 0.08)', border: '0.5px solid rgba(239, 159, 39, 0.2)', padding: '12px', borderRadius: '8px', fontSize: '12px', color: '#D97706', lineHeight: 1.4 }}>
                  Save this key now. It will not be shown again.
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#F8FAFF', border: '0.5px solid #E8ECF4', borderRadius: '8px', padding: '8px 12px' }}>
                  <span style={{ fontFamily: 'monospace', fontSize: '11.5px', color: '#0A0E1A', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
                    {generatedRawKey}
                  </span>
                  <button onClick={() => handleCopy(generatedRawKey, 'raw-key')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B', padding: '0 0 0 12px' }}>
                    {copiedText === 'raw-key' ? (
                      <span style={{ fontSize: '9px', color: '#16A34A', fontWeight: 500 }}>Copied</span>
                    ) : (
                      <FiCopy size={13} strokeWidth={1.5} />
                    )}
                  </button>
                </div>
                <button
                  onClick={() => {
                    setShowKeyModal(false);
                    setGeneratedRawKey(null);
                  }}
                  style={{
                    backgroundColor: '#1A56FF',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '8px',
                    height: '36px',
                    fontSize: '13px',
                    fontWeight: 500,
                    cursor: 'pointer',
                    marginTop: '8px',
                  }}
                >
                  I have saved this key safely
                </button>
              </div>
            ) : (
              <form onSubmit={handleGenerateKey}>
                <div style={{ marginBottom: '20px' }}>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 500, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '8px' }}>
                    Key Label Description
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Server main core"
                    value={keyName}
                    onChange={e => setKeyName(e.target.value)}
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

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                  <button
                    type="button"
                    onClick={() => setShowKeyModal(false)}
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
                    disabled={generateKeyMutation.isPending}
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
                    Generate
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
