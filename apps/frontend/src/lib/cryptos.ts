export type CryptoNetwork = 'BITCOIN' | 'BSC' | 'SOLANA' | 'TON' | 'TRON';

export interface SupportedCrypto {
  network: CryptoNetwork;
  symbol: string;
  name: string;
  usdRate: number;
  decimals: number;
  color: string;
}

export const SUPPORTED_CRYPTOS: SupportedCrypto[] = [
  { network: 'BITCOIN', symbol: 'BTC', name: 'Bitcoin', usdRate: 65000, decimals: 8, color: '#F7931A' },
  { network: 'BSC', symbol: 'BNB', name: 'BNB Smart Chain', usdRate: 580, decimals: 8, color: '#F0B90B' },
  { network: 'SOLANA', symbol: 'SOL', name: 'Solana', usdRate: 145, decimals: 9, color: '#9945FF' },
  { network: 'TON', symbol: 'TON', name: 'Toncoin', usdRate: 5.2, decimals: 9, color: '#0098EA' },
  { network: 'TRON', symbol: 'USDT', name: 'Tether (TRC20)', usdRate: 1, decimals: 6, color: '#26A17B' },
];

export const CRYPTO_ICONS: Record<CryptoNetwork, string> = {
  BITCOIN: '₿',
  BSC: '◆',
  SOLANA: '◎',
  TON: '💎',
  TRON: '₮',
};

export const EXPLORER_URLS: Record<CryptoNetwork, (addr: string) => string> = {
  BITCOIN: (a) => `https://mempool.space/address/${a}`,
  BSC: (a) => `https://bscscan.com/address/${a}`,
  SOLANA: (a) => `https://solscan.io/account/${a}`,
  TON: (a) => `https://tonviewer.com/${a}`,
  TRON: (a) => `https://tronscan.org/#/address/${a}`,
};

export const NETWORK_LABELS: Record<CryptoNetwork, string> = {
  BITCOIN: 'Bitcoin Network',
  BSC: 'BNB Smart Chain',
  SOLANA: 'Solana Network',
  TON: 'TON Network',
  TRON: 'TRON Network (TRC20)',
};

export function convertUsdtToCrypto(usdtAmount: number, network: CryptoNetwork): string {
  const crypto = SUPPORTED_CRYPTOS.find((c) => c.network === network)!;
  const amount = usdtAmount / crypto.usdRate;
  return amount.toFixed(crypto.decimals).replace(/\.?0+$/, '') || '0';
}

export function getCrypto(network: CryptoNetwork) {
  return SUPPORTED_CRYPTOS.find((c) => c.network === network)!;
}
