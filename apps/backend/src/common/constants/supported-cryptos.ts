export enum CryptoNetwork {
  BITCOIN = "BITCOIN",
  BSC = "BSC",
  SOLANA = "SOLANA",
  TON = "TON",
  TRON = "TRON",
}

export interface SupportedCrypto {
  network: CryptoNetwork;
  symbol: string;
  name: string;
  /** Approximate USD rate for demo conversion (replace with live rates in production) */
  usdRate: number;
  decimals: number;
  color: string;
  explorerUrl: (address: string) => string;
  qrPrefix?: string;
}

export const SUPPORTED_CRYPTOS: SupportedCrypto[] = [
  {
    network: CryptoNetwork.BITCOIN,
    symbol: "BTC",
    name: "Bitcoin",
    usdRate: 65000,
    decimals: 8,
    color: "#F7931A",
    explorerUrl: (addr) => `https://mempool.space/address/${addr}`,
    qrPrefix: "bitcoin:",
  },
  {
    network: CryptoNetwork.BSC,
    symbol: "BNB",
    name: "BNB Smart Chain",
    usdRate: 580,
    decimals: 8,
    color: "#F0B90B",
    explorerUrl: (addr) => `https://bscscan.com/address/${addr}`,
  },
  {
    network: CryptoNetwork.SOLANA,
    symbol: "SOL",
    name: "Solana",
    usdRate: 145,
    decimals: 9,
    color: "#9945FF",
    explorerUrl: (addr) => `https://solscan.io/account/${addr}`,
  },
  {
    network: CryptoNetwork.TON,
    symbol: "TON",
    name: "Toncoin",
    usdRate: 5.2,
    decimals: 9,
    color: "#0098EA",
    explorerUrl: (addr) => `https://tonviewer.com/${addr}`,
  },
  {
    network: CryptoNetwork.TRON,
    symbol: "USDT",
    name: "Tether (TRC20)",
    usdRate: 1,
    decimals: 6,
    color: "#26A17B",
    explorerUrl: (addr) => `https://tronscan.org/#/address/${addr}`,
  },
];

export function getCryptoByNetwork(network: CryptoNetwork): SupportedCrypto {
  const crypto = SUPPORTED_CRYPTOS.find((c) => c.network === network);
  if (!crypto) throw new Error(`Unsupported network: ${network}`);
  return crypto;
}

export function convertUsdtToCrypto(
  usdtAmount: number,
  network: CryptoNetwork,
): string {
  const crypto = getCryptoByNetwork(network);
  const amount = usdtAmount / crypto.usdRate;
  return amount.toFixed(crypto.decimals).replace(/\.?0+$/, "") || "0";
}

export function isValidNetwork(value: string): value is CryptoNetwork {
  return Object.values(CryptoNetwork).includes(value as CryptoNetwork);
}
