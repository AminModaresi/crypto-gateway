import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import { CryptoNetwork, SUPPORTED_CRYPTOS } from '../../common/constants/supported-cryptos';

@Injectable()
export class PricingService {
  private readonly logger = new Logger(PricingService.name);

  private readonly baseUrl = 'https://api.coingecko.com/api/v3';
  private readonly apiKey = process.env.COINGECKO_API_KEY || '';

  // CoinGecko coin IDs for each symbol
  private readonly geckoIdMap: Record<string, string> = {
    BTC: 'bitcoin',
    BNB: 'binancecoin',
    SOL: 'solana',
    TON: 'the-open-network',
    USDT: 'tether',
  };

  /**
   * Fetches the live USD rate for a given network — called once per invoice at payment time.
   * No caching. No polling. Price is frozen by the caller (invoice service) in the DB.
   */
  async getUsdRate(network: CryptoNetwork): Promise<number> {
    const crypto = SUPPORTED_CRYPTOS.find((c) => c.network === network);
    if (!crypto) throw new Error(`Unsupported network: ${network}`);

    const geckoId = this.geckoIdMap[crypto.symbol];
    if (!geckoId) throw new Error(`No CoinGecko ID mapped for symbol: ${crypto.symbol}`);

    try {
      const response = await axios.get(`${this.baseUrl}/simple/price`, {
        params: {
          ids: geckoId,
          vs_currencies: 'usd',
          x_cg_demo_api_key: this.apiKey,
        },
        timeout: 10_000,
        headers: { Accept: 'application/json' },
      });

      const price = response.data?.[geckoId]?.usd;
      if (!price || price <= 0) {
        throw new Error(`Invalid price response for ${crypto.symbol}`);
      }

      this.logger.log(`Live price fetched: ${crypto.symbol} = $${price}`);
      return price;
    } catch (error) {
      this.logger.error(`Failed to fetch ${crypto.symbol} price from CoinGecko: ${error.message}`);
      // Fall back to hardcoded rate so the invoice can still be created
      this.logger.warn(`Using fallback rate for ${crypto.symbol}: $${crypto.usdRate}`);
      return crypto.usdRate;
    }
  }

  /**
   * Converts a USDT amount to the equivalent crypto amount at the live rate.
   * This is called once when the customer selects a payment network — result is stored in DB.
   */
  async convertUsdtToCrypto(usdtAmount: number, network: CryptoNetwork): Promise<string> {
    const crypto = SUPPORTED_CRYPTOS.find((c) => c.network === network);
    if (!crypto) throw new Error(`Unsupported network: ${network}`);

    const usdRate = await this.getUsdRate(network);
    const amount = usdtAmount / usdRate;
    return amount.toFixed(crypto.decimals).replace(/\.?0+$/, '') || '0';
  }
}
